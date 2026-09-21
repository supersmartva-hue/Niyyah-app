import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const goalsRouter = Router();
goalsRouter.use(requireAuth);

const goalSchema = z.object({
  title: z.string().min(1).max(150),
  description: z.string().max(500).optional(),
  category: z.enum(["islamic", "productivity", "health", "education", "personal", "other"]).default("personal"),
  targetDate: z.coerce.date().optional().nullable(),
  targetValue: z.number().int().min(1).optional().nullable(),
  currentValue: z.number().int().min(0).default(0),
  unit: z.string().max(30).optional(),
  status: z.enum(["active", "completed", "paused", "cancelled"]).default("active"),
});

// GET /api/goals
goalsRouter.get("/", async (req: AuthedRequest, res) => {
  const { status } = req.query as Record<string, string>;
  const goals = await prisma.goal.findMany({
    where: {
      userId: req.user!.id,
      ...(status ? { status: status as "active" | "completed" | "paused" | "cancelled" } : {}),
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
  res.json(goals);
});

// POST /api/goals
goalsRouter.post("/", async (req: AuthedRequest, res) => {
  const data = goalSchema.parse(req.body);
  const goal = await prisma.goal.create({ data: { ...data, userId: req.user!.id } });
  res.status(201).json(goal);
});

// PATCH /api/goals/:id
goalsRouter.patch("/:id", async (req: AuthedRequest, res) => {
  const data = goalSchema.partial().parse(req.body);
  const goal = await prisma.goal.update({
    where: { id: req.params.id, userId: req.user!.id },
    data,
  });
  res.json(goal);
});

// PATCH /api/goals/:id/progress  →  increment current value
goalsRouter.patch("/:id/progress", async (req: AuthedRequest, res) => {
  const { increment } = z.object({ increment: z.number().int() }).parse(req.body);
  const goal = await prisma.goal.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });
  if (!goal) return res.status(404).json({ error: "Goal not found" });

  const newValue = Math.max(0, goal.currentValue + increment);
  const status = goal.targetValue && newValue >= goal.targetValue ? "completed" : goal.status;

  const updated = await prisma.goal.update({
    where: { id: req.params.id },
    data: { currentValue: newValue, status },
  });
  res.json(updated);
});

// DELETE /api/goals/:id
goalsRouter.delete("/:id", async (req: AuthedRequest, res) => {
  await prisma.goal.delete({ where: { id: req.params.id, userId: req.user!.id } });
  res.status(204).send();
});
