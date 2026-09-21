import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { combineDueDateTime, computePriorityScore } from "../services/priorityScoring";
import { planCheckpoints } from "../services/reminderScheduling";

export const tasksRouter = Router();

tasksRouter.use(requireAuth);

const taskInputSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  dueDate: z.coerce.date().optional().nullable(),
  dueTime: z.string().optional().nullable(),
  estimatedDuration: z.number().int().positive().optional().nullable(),
  notes: z.string().optional().nullable(),
  tags: z.array(z.string().max(30)).max(10).optional(),
  isRecurring: z.boolean().optional(),
  recurrenceRule: z.enum(["daily", "weekly", "monthly", "weekdays"]).optional().nullable(),
  recurrenceEnd: z.coerce.date().optional().nullable(),
  // Reminder override (-1 = no reminder, undefined = use global default)
  reminderBeforeMinutes: z.number().int().min(-1).optional(),
  // Reminder type: one_time (default) | daily | none
  reminderType: z.enum(["one_time", "daily", "none"]).optional(),
  // Time for daily reminder, e.g. "07:00"
  dailyReminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

async function createCheckpointsForTask(
  taskId: string,
  dueDate: Date | null,
  dueTime: string | null,
  priority: "low" | "medium" | "high"
) {
  if (!dueDate) return;
  const dueAt = combineDueDateTime(dueDate, dueTime);
  const plans = planCheckpoints(dueAt, priority);
  if (plans.length === 0) return;
  await prisma.reminderCheckpoint.createMany({
    data: plans.map((p) => ({ taskId, offsetLabel: p.offsetLabel, scheduledAt: p.scheduledAt })),
  });
}

/**
 * Creates or updates the auto-generated Reminder record linked to a task.
 * Supports three modes:
 *   - "none" / reminderBeforeMinutes === -1 → delete any existing reminder
 *   - "daily" + dailyReminderTime           → daily recurring reminder at that time
 *   - "one_time" (default)                  → one-shot reminder before due date
 */
async function syncTaskReminder(
  userId: string,
  task: { id: string; title: string; dueDate: Date | null; dueTime: string | null },
  reminderBeforeMinutes?: number,
  reminderType?: "one_time" | "daily" | "none",
  dailyReminderTime?: string
): Promise<void> {
  // ── No reminder requested ─────────────────────────────────────────────────
  if (reminderType === "none" || reminderBeforeMinutes === -1) {
    await prisma.reminder.deleteMany({
      where: { taskId: task.id, status: { in: ["pending", "snoozed"] } },
    });
    return;
  }

  // ── Daily recurring reminder ──────────────────────────────────────────────
  if (reminderType === "daily" && dailyReminderTime) {
    const [h, m] = dailyReminderTime.split(":").map(Number);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
    // If the time has already passed today, start tomorrow
    const nextTrigger = today.getTime() > now.getTime()
      ? today
      : new Date(today.getTime() + 24 * 60 * 60 * 1000);

    const existing = await prisma.reminder.findFirst({
      where: { taskId: task.id, status: { in: ["pending", "snoozed"] } },
    });

    if (existing) {
      await prisma.reminder.update({
        where: { id: existing.id },
        data: {
          title: `Daily: ${task.title}`,
          type: "daily",
          triggerAt: nextTrigger,
          repeatEnabled: false, // daily type self-reschedules; repeatEnabled is for "remind every N min"
        },
      });
    } else {
      await prisma.reminder.create({
        data: {
          userId,
          taskId: task.id,
          title: `Daily: ${task.title}`,
          type: "daily",
          triggerAt: nextTrigger,
          enabled: true,
          repeatEnabled: false,
          maxRetries: 99,
        },
      });
    }
    return;
  }

  // ── One-time reminder (default) ───────────────────────────────────────────
  if (!task.dueDate) {
    await prisma.reminder.deleteMany({
      where: { taskId: task.id, status: { in: ["pending", "snoozed"] } },
    });
    return;
  }

  const defaults = await prisma.taskReminderDefaults.findUnique({ where: { userId } });
  const offsetMinutes = reminderBeforeMinutes ?? defaults?.reminderBeforeMinutes ?? 30;

  const now = Date.now();
  const dueAt = combineDueDateTime(task.dueDate, task.dueTime);

  let triggerAt: Date;
  if (dueAt.getTime() <= now) {
    triggerAt = new Date(now + 60_000); // already past due — fire in 1 min
  } else {
    const rawTrigger = dueAt.getTime() - offsetMinutes * 60 * 1000;
    triggerAt = new Date(Math.max(rawTrigger, now + 60_000));
  }

  const existing = await prisma.reminder.findFirst({
    where: { taskId: task.id, status: { in: ["pending", "snoozed"] } },
  });

  if (existing) {
    await prisma.reminder.update({
      where: { id: existing.id },
      data: {
        title: `Task due: ${task.title}`,
        type: "one_time",
        triggerAt,
        repeatEnabled: defaults?.repeatEnabled ?? existing.repeatEnabled ?? true,
        repeatIntervalMinutes: defaults?.repeatIntervalMinutes ?? existing.repeatIntervalMinutes,
        maxRetries: defaults?.maxRetries ?? 99,
        defaultSnoozeDuration: defaults?.snoozeDuration ?? existing.defaultSnoozeDuration,
      },
    });
  } else {
    await prisma.reminder.create({
      data: {
        userId,
        taskId: task.id,
        title: `Task due: ${task.title}`,
        type: "one_time",
        triggerAt,
        enabled: true,
        repeatEnabled: defaults?.repeatEnabled ?? true,
        repeatIntervalMinutes: defaults?.repeatIntervalMinutes ?? 10,
        maxRetries: defaults?.maxRetries ?? 99,
        defaultSnoozeDuration: defaults?.snoozeDuration ?? 10,
        notificationSound: defaults?.notificationSound ?? "default",
        vibrationEnabled: defaults?.vibrationEnabled ?? true,
      },
    });
  }
}

async function completeTaskReminders(taskId: string): Promise<void> {
  await prisma.reminder.updateMany({
    where: { taskId, status: { in: ["pending", "snoozed"] } },
    data: { status: "completed", snoozedUntil: null },
  });
}

const taskQuerySchema = z.object({
  category: z.string().uuid().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["pending", "in_progress", "completed", "overdue", "archived"]).optional(),
  dueDate: z.coerce.date().optional(),
  sort: z.string().optional(),
});

async function markOverdueTasks(userId: string) {
  const candidates = await prisma.task.findMany({
    where: { userId, status: { in: ["pending", "in_progress"] }, dueDate: { not: null } },
    select: { id: true, dueDate: true, dueTime: true },
  });
  const overdueIds = candidates
    .filter((t) => combineDueDateTime(t.dueDate!, t.dueTime).getTime() < Date.now())
    .map((t) => t.id);
  if (overdueIds.length === 0) return;
  await prisma.task.updateMany({ where: { id: { in: overdueIds } }, data: { status: "overdue" } });
}

tasksRouter.get("/", async (req: AuthedRequest, res) => {
  const { category, priority, status, dueDate, sort } = taskQuerySchema.parse(req.query);

  await markOverdueTasks(req.user!.id);

  const tasks = await prisma.task.findMany({
    where: {
      userId: req.user!.id,
      ...(category ? { categoryId: category } : {}),
      ...(priority ? { priority } : {}),
      ...(status ? { status } : {}),
      ...(dueDate ? { dueDate } : {}),
    },
    include: {
      category: true,
      _count: { select: { reminders: true } },
      // Include the active reminder so the frontend can show current reminder config in edit mode
      reminders: {
        where: { status: { in: ["pending", "snoozed"] }, enabled: true },
        orderBy: { createdAt: "asc" },
        take: 1,
      },
    },
    orderBy: { dueDate: "asc" },
  });

  if (sort !== "smart") {
    return res.json(tasks.map((task) => ({
      ...task,
      reminderCount: task._count.reminders,
    })));
  }

  const completedByPriority = await prisma.task.groupBy({
    by: ["priority", "status"],
    where: { userId: req.user!.id },
    _count: true,
  });

  const rateFor = (p: string) => {
    const rows = completedByPriority.filter((r) => r.priority === p);
    const total = rows.reduce((sum, r) => sum + r._count, 0);
    const completed = rows.find((r) => r.status === "completed")?._count ?? 0;
    return total > 0 ? completed / total : 0.5;
  };

  const scored = tasks
    .map((task) => ({ task, score: computePriorityScore(task, rateFor(task.priority)) }))
    .sort((a, b) => b.score - a.score)
    .map(({ task, score }) => ({ ...task, reminderCount: task._count.reminders, smartScore: score }));

  res.json(scored);
});

tasksRouter.delete("/", async (req: AuthedRequest, res) => {
  const { status } = taskQuerySchema.parse(req.query);
  const result = await prisma.task.deleteMany({
    where: {
      userId: req.user!.id,
      ...(status ? { status } : {}),
    },
  });
  res.json({ deleted: result.count });
});

tasksRouter.post("/", async (req: AuthedRequest, res) => {
  const { reminderBeforeMinutes, reminderType, dailyReminderTime, ...data } = taskInputSchema.parse(req.body);
  const task = await prisma.task.create({ data: { ...data, userId: req.user!.id } });
  await createCheckpointsForTask(task.id, task.dueDate, task.dueTime, task.priority);
  await syncTaskReminder(req.user!.id, task, reminderBeforeMinutes, reminderType, dailyReminderTime);
  res.status(201).json(task);
});

tasksRouter.patch("/:id", async (req: AuthedRequest, res) => {
  const { reminderBeforeMinutes, reminderType, dailyReminderTime, ...data } = taskInputSchema.partial().parse(req.body);
  const task = await prisma.task.update({
    where: { id: req.params.id, userId: req.user!.id },
    data,
  });

  if (data.dueDate !== undefined || data.dueTime !== undefined || data.priority !== undefined) {
    await prisma.reminderCheckpoint.deleteMany({ where: { taskId: task.id, fired: false } });
    await createCheckpointsForTask(task.id, task.dueDate, task.dueTime, task.priority);
  }

  // Only update the reminder when the caller explicitly passed reminder fields
  if (reminderType !== undefined || reminderBeforeMinutes !== undefined || dailyReminderTime !== undefined) {
    await syncTaskReminder(req.user!.id, task, reminderBeforeMinutes, reminderType, dailyReminderTime);
  } else if (data.dueDate !== undefined || data.dueTime !== undefined) {
    // Due date changed → re-sync the one-time reminder offset
    await syncTaskReminder(req.user!.id, task, reminderBeforeMinutes);
  }

  res.json(task);
});

tasksRouter.delete("/:id", async (req: AuthedRequest, res) => {
  const deleteReminders = z.object({ deleteReminders: z.boolean().optional().default(true) }).parse(req.body ?? {});
  await prisma.$transaction(async (tx) => {
    if (!deleteReminders.deleteReminders) {
      await tx.reminder.updateMany({
        where: { taskId: req.params.id, userId: req.user!.id },
        data: { taskId: null },
      });
    }
    await tx.task.delete({ where: { id: req.params.id, userId: req.user!.id } });
  });
  res.status(204).send();
});

tasksRouter.post("/:id/duplicate", async (req: AuthedRequest, res) => {
  const original = await prisma.task.findUniqueOrThrow({
    where: { id: req.params.id, userId: req.user!.id },
  });
  const { id, createdAt, updatedAt, archivedAt, completedAt, ...rest } = original;
  const copy = await prisma.task.create({
    data: { ...rest, title: rest.title, status: "pending" },
  });
  await createCheckpointsForTask(copy.id, copy.dueDate, copy.dueTime, copy.priority);
  await syncTaskReminder(req.user!.id, copy);
  res.status(201).json(copy);
});

tasksRouter.post("/:id/complete", async (req: AuthedRequest, res) => {
  const task = await prisma.task.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { status: "completed", completedAt: new Date() },
  });
  await completeTaskReminders(task.id);
  res.json(task);
});

tasksRouter.post("/:id/archive", async (req: AuthedRequest, res) => {
  const task = await prisma.task.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { status: "archived", archivedAt: new Date() },
  });
  await completeTaskReminders(task.id);
  res.json(task);
});

tasksRouter.post("/:id/restore", async (req: AuthedRequest, res) => {
  const task = await prisma.task.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { status: "pending", archivedAt: null, completedAt: null },
  });
  await syncTaskReminder(req.user!.id, task);
  res.json(task);
});
