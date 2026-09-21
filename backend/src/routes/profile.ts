import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const profileRouter = Router();

profileRouter.use(requireAuth);

profileRouter.get("/", async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: { prayerSettings: true },
  });
  res.json(user);
});

const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  timezone: z.string().optional(),
  country: z.string().max(100).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  language: z.string().optional(),
  theme: z.enum(["light", "dark"]).optional(),
  prayerEnabled: z.boolean().optional(),
  notificationPrefs: z.record(z.any()).optional(),
  productivityPrefs: z.record(z.any()).optional(),
});

profileRouter.patch("/", async (req: AuthedRequest, res) => {
  const data = updateProfileSchema.parse(req.body);
  const user = await prisma.user.update({ where: { id: req.user!.id }, data });
  res.json(user);
});

// Task reminder defaults
profileRouter.get("/task-reminder-defaults", async (req: AuthedRequest, res) => {
  const defaults = await prisma.taskReminderDefaults.upsert({
    where: { userId: req.user!.id },
    update: {},
    create: { userId: req.user!.id },
  });
  res.json(defaults);
});

const taskReminderDefaultsSchema = z.object({
  reminderBeforeMinutes: z.number().int().min(0).max(1440).optional(),
  repeatEnabled: z.boolean().optional(),
  repeatIntervalMinutes: z.number().int().min(1).max(1440).optional(),
  maxRetries: z.number().int().min(0).max(20).optional(),
  snoozeDuration: z.number().int().min(1).max(120).optional(),
  notificationSound: z.string().max(50).optional(),
  vibrationEnabled: z.boolean().optional(),
});

profileRouter.patch("/task-reminder-defaults", async (req: AuthedRequest, res) => {
  const data = taskReminderDefaultsSchema.parse(req.body);
  const defaults = await prisma.taskReminderDefaults.upsert({
    where: { userId: req.user!.id },
    update: data,
    create: { userId: req.user!.id, ...data },
  });
  res.json(defaults);
});
