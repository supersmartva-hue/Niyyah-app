import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const quranLogRouter = Router();
quranLogRouter.use(requireAuth);

const logSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  pages: z.number().int().min(0).max(604),
  juz: z.number().int().min(1).max(30).optional().nullable(),
  surah: z.number().int().min(1).max(114).optional().nullable(),
  ayah: z.number().int().min(1).optional().nullable(),
  notes: z.string().max(500).optional(),
});

// GET /api/quran-log?date=YYYY-MM-DD
quranLogRouter.get("/", async (req: AuthedRequest, res) => {
  const date = (req.query.date as string) ?? new Date().toISOString().slice(0, 10);
  const log = await prisma.quranLog.findUnique({
    where: { userId_date: { userId: req.user!.id, date } },
  });
  res.json(log ?? null);
});

// GET /api/quran-log/range?from=&to=
quranLogRouter.get("/range", async (req: AuthedRequest, res) => {
  const { from, to } = req.query as Record<string, string>;
  const logs = await prisma.quranLog.findMany({
    where: { userId: req.user!.id, date: { gte: from, lte: to } },
    orderBy: { date: "asc" },
  });
  res.json(logs);
});

// POST /api/quran-log  →  upsert today's log
quranLogRouter.post("/", async (req: AuthedRequest, res) => {
  const data = logSchema.parse(req.body);
  const date = data.date ?? new Date().toISOString().slice(0, 10);
  const { date: _d, ...rest } = data;
  const log = await prisma.quranLog.upsert({
    where: { userId_date: { userId: req.user!.id, date } },
    update: rest,
    create: { userId: req.user!.id, date, ...rest },
  });
  res.status(201).json(log);
});

// GET /api/quran-log/stats?days=30
quranLogRouter.get("/stats", async (req: AuthedRequest, res) => {
  const days = Math.min(Number(req.query.days ?? 30), 365);
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days + 1);
  const fromStr = fromDate.toISOString().slice(0, 10);

  const logs = await prisma.quranLog.findMany({
    where: { userId: req.user!.id, date: { gte: fromStr } },
    orderBy: { date: "asc" },
  });

  const totalPages = logs.reduce((s, l) => s + l.pages, 0);
  const avgPages = logs.length > 0 ? Math.round(totalPages / logs.length) : 0;
  const daysRead = logs.filter((l) => l.pages > 0).length;

  // Last 7 for chart
  const last7: { date: string; pages: number; label: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    const log = logs.find((l) => l.date === ds);
    last7.push({
      date: ds,
      pages: log?.pages ?? 0,
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
    });
  }

  res.json({ totalPages, avgPages, daysRead, period: days, last7 });
});
