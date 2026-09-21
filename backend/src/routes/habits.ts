import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const habitsRouter = Router();
habitsRouter.use(requireAuth);

const habitSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(300).optional(),
  icon: z.string().max(10).default("⭐"),
  color: z.string().default("#516E30"),
  frequency: z.enum(["daily", "weekly", "monthly"]).default("daily"),
  targetCount: z.number().int().min(1).max(100).default(1),
  unit: z.string().max(30).optional(),
  order: z.number().int().optional(),
});

// GET /api/habits  →  list user's habits with today's entry
habitsRouter.get("/", async (req: AuthedRequest, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const habits = await prisma.habit.findMany({
    where: { userId: req.user!.id, isActive: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: {
      entries: { where: { date: today } },
    },
  });
  res.json(habits);
});

// POST /api/habits
habitsRouter.post("/", async (req: AuthedRequest, res) => {
  const data = habitSchema.parse(req.body);
  // Auto-assign order
  const maxOrder = await prisma.habit.count({ where: { userId: req.user!.id } });
  const habit = await prisma.habit.create({
    data: { ...data, userId: req.user!.id, order: data.order ?? maxOrder },
  });
  res.status(201).json(habit);
});

// PATCH /api/habits/:id
habitsRouter.patch("/:id", async (req: AuthedRequest, res) => {
  const data = habitSchema.partial().parse(req.body);
  const habit = await prisma.habit.update({
    where: { id: req.params.id, userId: req.user!.id },
    data,
  });
  res.json(habit);
});

// DELETE /api/habits/:id
habitsRouter.delete("/:id", async (req: AuthedRequest, res) => {
  await prisma.habit.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { isActive: false },
  });
  res.status(204).send();
});

// ── Habit Entries ──────────────────────────────────────────────────────────────

// GET /api/habits/:id/entries?from=&to=
habitsRouter.get("/:id/entries", async (req: AuthedRequest, res) => {
  const { from, to } = req.query as Record<string, string>;
  const where: Record<string, unknown> = {
    habitId: req.params.id,
    userId: req.user!.id,
  };
  if (from) where.date = { gte: from };
  if (to) (where.date as Record<string, string>).lte = to;

  const entries = await prisma.habitEntry.findMany({
    where,
    orderBy: { date: "asc" },
  });
  res.json(entries);
});

// POST /api/habits/:id/entries  →  log or toggle an entry
const entrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  count: z.number().int().min(0).default(1),
  note: z.string().max(300).optional(),
  toggle: z.boolean().default(false),
});

habitsRouter.post("/:id/entries", async (req: AuthedRequest, res) => {
  const { date, count, note, toggle } = entrySchema.parse(req.body);
  const habitId = req.params.id;

  // Verify habit belongs to user
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId: req.user!.id },
  });
  if (!habit) return res.status(404).json({ error: "Habit not found" });

  if (toggle) {
    const existing = await prisma.habitEntry.findUnique({
      where: { habitId_date: { habitId, date } },
    });
    if (existing) {
      await prisma.habitEntry.delete({ where: { id: existing.id } });
      return res.json({ action: "removed" });
    }
  }

  const entry = await prisma.habitEntry.upsert({
    where: { habitId_date: { habitId, date } },
    update: { count, note },
    create: { habitId, userId: req.user!.id, date, count, note },
  });
  res.status(201).json({ action: "logged", entry });
});

// GET /api/habits/stats?days=30  →  overall habit stats
habitsRouter.get("/stats/overview", async (req: AuthedRequest, res) => {
  const days = Math.min(Number(req.query.days ?? 30), 90);
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days + 1);
  const fromStr = fromDate.toISOString().slice(0, 10);
  const toStr = new Date().toISOString().slice(0, 10);

  const habits = await prisma.habit.findMany({
    where: { userId: req.user!.id, isActive: true },
    include: {
      entries: {
        where: { date: { gte: fromStr, lte: toStr } },
        orderBy: { date: "asc" },
      },
    },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });

  const result = habits.map((habit) => {
    const streak = computeHabitStreak(habit.entries.map((e) => e.date));
    return {
      id: habit.id,
      title: habit.title,
      icon: habit.icon,
      color: habit.color,
      completedDays: habit.entries.length,
      targetDays: days,
      rate: Math.round((habit.entries.length / days) * 100),
      streak,
    };
  });

  res.json(result);
});

function computeHabitStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const sorted = [...dates].sort().reverse();
  const today = new Date().toISOString().slice(0, 10);
  let streak = 0;
  let current = new Date(today);

  for (const d of sorted) {
    const ds = current.toISOString().slice(0, 10);
    if (d === ds) {
      streak++;
      current.setDate(current.getDate() - 1);
    } else if (streak === 0 && d < ds) {
      // Missed today — streak might still be valid from yesterday
      current.setDate(current.getDate() - 1);
      if (d === current.toISOString().slice(0, 10)) {
        streak++;
        current.setDate(current.getDate() - 1);
      } else {
        break;
      }
    } else {
      break;
    }
  }
  return streak;
}
