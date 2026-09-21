import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { resolveSnoozeUntil } from "../services/reminderScheduling";

export const remindersRouter = Router();

remindersRouter.use(requireAuth);

const reminderInputSchema = z.object({
  title: z.string().min(1).max(200),
  taskId: z.string().uuid().optional().nullable(),
  type: z.enum(["one_time", "daily", "weekly", "monthly", "custom"]).default("one_time"),
  triggerAt: z.coerce.date(),
  enabled: z.boolean().optional(),
  repeatEnabled: z.boolean().optional(),
  repeatIntervalMinutes: z.number().int().min(1).max(1440).optional(),
  maxRetries: z.number().int().min(0).max(20).optional(),
  defaultSnoozeDuration: z.number().int().min(1).max(120).optional(),
  notificationSound: z.string().max(50).optional(),
  vibrationEnabled: z.boolean().optional(),
});

const reminderQuerySchema = z.object({
  status: z.enum(["pending", "completed", "snoozed", "skipped"]).optional(),
});

remindersRouter.get("/", async (req: AuthedRequest, res) => {
  const { status } = reminderQuerySchema.parse(req.query);
  const reminders = await prisma.reminder.findMany({
    where: { userId: req.user!.id, ...(status ? { status } : {}) },
    include: { task: { select: { id: true, title: true } } },
    orderBy: { triggerAt: "asc" },
  });
  res.json(reminders);
});

remindersRouter.delete("/", async (req: AuthedRequest, res) => {
  const { status } = reminderQuerySchema.parse(req.query);
  const result = await prisma.reminder.deleteMany({
    where: {
      userId: req.user!.id,
      ...(status ? { status } : {}),
    },
  });
  res.json({ deleted: result.count });
});

remindersRouter.post("/", async (req: AuthedRequest, res) => {
  const data = reminderInputSchema.parse(req.body);
  const reminder = await prisma.reminder.create({ data: { ...data, userId: req.user!.id } });
  res.status(201).json(reminder);
});

remindersRouter.patch("/:id", async (req: AuthedRequest, res) => {
  const data = reminderInputSchema.partial().parse(req.body);
  const reminder = await prisma.reminder.update({
    where: { id: req.params.id, userId: req.user!.id },
    data,
  });
  res.json(reminder);
});

remindersRouter.post("/:id/duplicate", async (req: AuthedRequest, res) => {
  const original = await prisma.reminder.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });
  if (!original) return res.status(404).json({ error: "Not found" });

  const { id, createdAt, updatedAt, ...data } = original;
  const duplicate = await prisma.reminder.create({
    data: {
      ...data,
      status: "pending",
      snoozedUntil: null,
      retryCount: 0,
    },
  });
  res.status(201).json(duplicate);
});

const deleteReminderSchema = z.object({ deleteTask: z.boolean().optional().default(false) });

remindersRouter.delete("/:id", async (req: AuthedRequest, res) => {
  const { deleteTask } = deleteReminderSchema.parse(req.body ?? {});
  const reminder = await prisma.reminder.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
    select: { id: true, taskId: true },
  });
  if (!reminder) return res.status(404).json({ error: "Not found" });

  await prisma.$transaction(async (tx) => {
    await tx.reminder.delete({ where: { id: reminder.id } });
    if (deleteTask && reminder.taskId) {
      await tx.task.delete({ where: { id: reminder.taskId, userId: req.user!.id } });
    }
  });
  res.status(204).send();
});

/** Advance a recurring reminder's triggerAt to its next occurrence. */
function nextOccurrence(base: Date, type: string): Date {
  if (type === "weekly") return new Date(base.getTime() + 7 * 24 * 60 * 60 * 1000);
  if (type === "monthly") {
    const next = new Date(base);
    next.setMonth(next.getMonth() + 1);
    return next;
  }
  // daily and any unrecognised recurring type
  return new Date(base.getTime() + 24 * 60 * 60 * 1000);
}

remindersRouter.post("/:id/complete", async (req: AuthedRequest, res) => {
  const existing = await prisma.reminder.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });
  if (!existing) return res.status(404).json({ error: "Not found" });

  // Recurring reminders: "Done" acknowledges this occurrence and arms the next one.
  // This means the reminder stays in the DB as "pending" with an advanced triggerAt.
  // To permanently stop a daily/weekly/monthly reminder the user disables or deletes it.
  if (existing.type === "daily" || existing.type === "weekly" || existing.type === "monthly") {
    const base = existing.snoozedUntil ?? existing.triggerAt;
    const next = nextOccurrence(base, existing.type);
    const reminder = await prisma.reminder.update({
      where: { id: req.params.id },
      data: { status: "pending", triggerAt: next, snoozedUntil: null, retryCount: 0 },
    });
    return res.json(reminder);
  }

  // One-time / custom: permanently mark as completed
  const reminder = await prisma.reminder.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { status: "completed", snoozedUntil: null, retryCount: 0 },
  });
  res.json(reminder);
});

remindersRouter.post("/:id/skip", async (req: AuthedRequest, res) => {
  const existing = await prisma.reminder.findFirst({
    where: { id: req.params.id, userId: req.user!.id },
  });
  if (!existing) return res.status(404).json({ error: "Not found" });

  // Recurring: skip this occurrence, arm the next one
  if (existing.type === "daily" || existing.type === "weekly" || existing.type === "monthly") {
    const base = existing.snoozedUntil ?? existing.triggerAt;
    const next = nextOccurrence(base, existing.type);
    const reminder = await prisma.reminder.update({
      where: { id: req.params.id },
      data: { status: "pending", triggerAt: next, snoozedUntil: null, retryCount: 0 },
    });
    return res.json(reminder);
  }

  const reminder = await prisma.reminder.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { status: "skipped", snoozedUntil: null },
  });
  res.json(reminder);
});

const snoozeSchema = z.object({
  preset: z.enum(["5_minutes", "10_minutes", "15_minutes", "30_minutes", "1_hour", "custom"]),
  customMinutes: z.number().int().positive().max(480).optional(),
});

remindersRouter.post("/:id/snooze", async (req: AuthedRequest, res) => {
  const { preset, customMinutes } = snoozeSchema.parse(req.body);
  const snoozedUntil = resolveSnoozeUntil(preset, customMinutes);
  const reminder = await prisma.reminder.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { status: "snoozed", snoozedUntil, triggerAt: snoozedUntil },
  });
  res.json(reminder);
});

const rescheduleSchema = z.object({ triggerAt: z.coerce.date() });

remindersRouter.post("/:id/reschedule", async (req: AuthedRequest, res) => {
  const { triggerAt } = rescheduleSchema.parse(req.body);
  const reminder = await prisma.reminder.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { status: "pending", triggerAt, snoozedUntil: null, retryCount: 0 },
  });
  res.json(reminder);
});
