import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const dhikrRouter = Router();
dhikrRouter.use(requireAuth);

const DHIKR_TYPES = ["SubhanAllah", "Alhamdulillah", "AllahuAkbar", "Istighfar", "Salawat", "Custom"] as const;

const sessionSchema = z.object({
  dhikrType: z.string().min(1).max(50),
  customText: z.string().max(200).optional(),
  count: z.number().int().min(0).max(10000),
  target: z.number().int().min(1).max(10000).default(33),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

// GET /api/dhikr?date=YYYY-MM-DD
dhikrRouter.get("/", async (req: AuthedRequest, res) => {
  const date = (req.query.date as string) ?? new Date().toISOString().slice(0, 10);
  const sessions = await prisma.dhikrSession.findMany({
    where: { userId: req.user!.id, date },
    orderBy: { createdAt: "desc" },
  });
  res.json(sessions);
});

// POST /api/dhikr  →  save a session
dhikrRouter.post("/", async (req: AuthedRequest, res) => {
  const data = sessionSchema.parse(req.body);
  const date = data.date ?? new Date().toISOString().slice(0, 10);
  const session = await prisma.dhikrSession.create({
    data: { ...data, date, userId: req.user!.id },
  });
  res.status(201).json(session);
});

// PATCH /api/dhikr/:id  →  update count
dhikrRouter.patch("/:id", async (req: AuthedRequest, res) => {
  const { count } = z.object({ count: z.number().int().min(0).max(10000) }).parse(req.body);
  const session = await prisma.dhikrSession.updateMany({
    where: { id: req.params.id, userId: req.user!.id },
    data: { count },
  });
  if (session.count === 0) return res.status(404).json({ error: "Not found" });
  res.json({ updated: true });
});

// DELETE /api/dhikr/:id
dhikrRouter.delete("/:id", async (req: AuthedRequest, res) => {
  await prisma.dhikrSession.deleteMany({
    where: { id: req.params.id, userId: req.user!.id },
  });
  res.status(204).send();
});

// GET /api/dhikr/stats?days=7
dhikrRouter.get("/stats", async (req: AuthedRequest, res) => {
  const days = Math.min(Number(req.query.days ?? 7), 30);
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days + 1);
  const fromStr = fromDate.toISOString().slice(0, 10);

  const sessions = await prisma.dhikrSession.findMany({
    where: { userId: req.user!.id, date: { gte: fromStr } },
  });

  const totalCount = sessions.reduce((s, d) => s + d.count, 0);
  const byType: Record<string, number> = {};
  for (const s of sessions) {
    byType[s.dhikrType] = (byType[s.dhikrType] ?? 0) + s.count;
  }

  res.json({ totalCount, byType, sessions: sessions.length });
});
