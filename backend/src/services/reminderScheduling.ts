import { TaskPriority } from "@prisma/client";

export interface CheckpointPlan {
  offsetLabel: string;
  scheduledAt: Date;
}

const OFFSETS_BY_PRIORITY: Record<TaskPriority, { label: string; minutesBefore: number }[]> = {
  high: [
    { label: "1_day_before", minutesBefore: 24 * 60 },
    { label: "2_hours_before", minutesBefore: 120 },
    { label: "30_minutes_before", minutesBefore: 30 },
    { label: "at_due_time", minutesBefore: 0 },
  ],
  medium: [
    { label: "2_hours_before", minutesBefore: 120 },
    { label: "at_due_time", minutesBefore: 0 },
  ],
  low: [{ label: "at_due_time", minutesBefore: 0 }],
};

/** Builds the checkpoint schedule for a task's due datetime, scaled by priority. */
export function planCheckpoints(dueAt: Date, priority: TaskPriority): CheckpointPlan[] {
  const offsets = OFFSETS_BY_PRIORITY[priority];
  return offsets
    .map(({ label, minutesBefore }) => ({
      offsetLabel: label,
      scheduledAt: new Date(dueAt.getTime() - minutesBefore * 60 * 1000),
    }))
    .filter((checkpoint) => checkpoint.scheduledAt.getTime() > Date.now());
}

export const SNOOZE_PRESETS_MINUTES: Record<string, number> = {
  "5_minutes": 5,
  "10_minutes": 10,
  "15_minutes": 15,
  "30_minutes": 30,
  "1_hour": 60,
};

export function resolveSnoozeUntil(preset: string, customMinutes?: number): Date {
  const minutes = preset === "custom" ? customMinutes ?? 0 : SNOOZE_PRESETS_MINUTES[preset];
  if (!minutes || minutes <= 0) {
    throw new Error("Invalid snooze duration");
  }
  return new Date(Date.now() + minutes * 60 * 1000);
}
