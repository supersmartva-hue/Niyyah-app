import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const prayerLogRouter = Router();
prayerLogRouter.use(requireAuth);

const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

// GET /api/prayer/log?date=YYYY-MM-DD  →  today's prayer status
prayerLogRouter.get("/log", async (req: AuthedRequest, res) => {
  const date = (req.query.date as string) ?? new Date().toISOString().slice(0, 10);
  const logs = await prisma.prayerLog.findMany({
    where: { userId: req.user!.id, date },
    orderBy: { createdAt: "asc" },
  });
  res.json(logs);
});

// GET /api/prayer/log/range?from=YYYY-MM-DD&to=YYYY-MM-DD
prayerLogRouter.get("/log/range", async (req: AuthedRequest, res) => {
  const { from, to } = req.query as Record<string, string>;
  if (!from || !to) return res.status(400).json({ error: "from and to are required" });
  const logs = await prisma.prayerLog.findMany({
    where: { userId: req.user!.id, date: { gte: from, lte: to } },
    orderBy: [{ date: "asc" }, { prayerName: "asc" }],
  });
  res.json(logs);
});

// POST /api/prayer/log  →  mark a prayer as prayed or un-pray
const logSchema = z.object({
  prayerName: z.enum(["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isOnTime: z.boolean().default(true),
  notes: z.string().max(500).optional(),
  toggle: z.boolean().default(false), // if true, delete if already logged
});

prayerLogRouter.post("/log", async (req: AuthedRequest, res) => {
  const { prayerName, date, isOnTime, notes, toggle } = logSchema.parse(req.body);

  // If toggle mode: check if already logged today
  if (toggle) {
    const existing = await prisma.prayerLog.findUnique({
      where: { userId_prayerName_date: { userId: req.user!.id, prayerName, date } },
    });
    if (existing) {
      await prisma.prayerLog.delete({ where: { id: existing.id } });
      return res.json({ action: "removed", prayerName, date });
    }
  }

  const log = await prisma.prayerLog.upsert({
    where: { userId_prayerName_date: { userId: req.user!.id, prayerName, date } },
    update: { isOnTime, notes, prayedAt: new Date() },
    create: { userId: req.user!.id, prayerName, date, isOnTime, notes },
  });
  res.status(201).json({ action: "logged", log });
});

// DELETE /api/prayer/log/:id
prayerLogRouter.delete("/log/:id", async (req: AuthedRequest, res) => {
  await prisma.prayerLog.deleteMany({
    where: { id: req.params.id, userId: req.user!.id },
  });
  res.status(204).send();
});

// GET /api/prayer/streak  →  current streak + longest streak
prayerLogRouter.get("/streak", async (req: AuthedRequest, res) => {
  const todayStr = new Date().toISOString().slice(0, 10);

  // Get last 90 days of logs to calculate streaks
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const fromStr = ninetyDaysAgo.toISOString().slice(0, 10);

  const logs = await prisma.prayerLog.findMany({
    where: { userId: req.user!.id, date: { gte: fromStr, lte: todayStr } },
    orderBy: { date: "desc" },
  });

  // Group by date → count prayers per day
  const byDate = new Map<string, number>();
  for (const log of logs) {
    byDate.set(log.date, (byDate.get(log.date) ?? 0) + 1);
  }

  // Calculate current streak (5 prayers = full day)
  let currentStreak = 0;
  const today = new Date();
  let checkDate = new Date(today);

  while (true) {
    const ds = checkDate.toISOString().slice(0, 10);
    const count = byDate.get(ds) ?? 0;
    if (count >= 5) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else if (ds === todayStr && count > 0) {
      // Today is in progress
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
    if (currentStreak > 90) break;
  }

  // Longest streak in past 90 days
  let longestStreak = 0;
  let tempStreak = 0;
  const sortedDates = Array.from(byDate.entries())
    .filter(([, count]) => count >= 5)
    .map(([d]) => d)
    .sort();

  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = new Date(sortedDates[i - 1]);
      const curr = new Date(sortedDates[i]);
      const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
      if (diff === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);
  }

  // Today's count
  const todayCount = byDate.get(todayStr) ?? 0;

  res.json({ currentStreak, longestStreak, todayCount, totalPrayers: logs.length });
});

// GET /api/prayer/stats?days=30  →  completion stats
prayerLogRouter.get("/stats", async (req: AuthedRequest, res) => {
  const days = Math.min(Number(req.query.days ?? 30), 365);
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days + 1);
  const fromStr = fromDate.toISOString().slice(0, 10);
  const toStr = new Date().toISOString().slice(0, 10);

  const logs = await prisma.prayerLog.findMany({
    where: { userId: req.user!.id, date: { gte: fromStr, lte: toStr } },
    orderBy: { date: "asc" },
  });

  // Per-prayer completion rate
  const prayerCounts: Record<string, { total: number; onTime: number }> = {};
  for (const p of PRAYER_NAMES) {
    prayerCounts[p] = { total: 0, onTime: 0 };
  }

  // Daily completion for chart (last 7 days)
  const daily: Record<string, Record<string, boolean>> = {};
  for (const log of logs) {
    prayerCounts[log.prayerName].total++;
    if (log.isOnTime) prayerCounts[log.prayerName].onTime++;
    if (!daily[log.date]) daily[log.date] = {};
    daily[log.date][log.prayerName] = true;
  }

  // Last 7 days for chart
  const last7: { date: string; count: number; label: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    last7.push({ date: ds, count: Object.keys(daily[ds] ?? {}).length, label });
  }

  const totalDays = days;
  const fullDays = Object.values(daily).filter((d) => Object.keys(d).length === 5).length;
  const completionRate = totalDays > 0 ? Math.round((fullDays / totalDays) * 100) : 0;

  res.json({
    period: days,
    completionRate,
    fullDays,
    totalDays,
    prayerBreakdown: Object.entries(prayerCounts).map(([name, data]) => ({
      name,
      total: data.total,
      onTime: data.onTime,
      rate: days > 0 ? Math.round((data.total / days) * 100) : 0,
    })),
    last7,
  });
});
