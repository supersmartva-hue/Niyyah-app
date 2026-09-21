import { Task, TaskPriority } from "@prisma/client";

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  high: 40,
  medium: 20,
  low: 5,
};

/**
 * Smart Priority Score (0-100+, higher = more urgent/important).
 * Combines due-date proximity, declared priority, task age, and the user's
 * completion history for similar-priority tasks — no external AI involved.
 */
export function computePriorityScore(
  task: Pick<Task, "priority" | "dueDate" | "dueTime" | "createdAt" | "status">,
  completionRateForPriority: number // 0..1, share of past tasks of this priority completed on time
): number {
  let score = PRIORITY_WEIGHT[task.priority];

  if (task.dueDate) {
    const due = combineDueDateTime(task.dueDate, task.dueTime);
    const hoursUntilDue = (due.getTime() - Date.now()) / (1000 * 60 * 60);

    if (hoursUntilDue <= 0) score += 50; // overdue
    else if (hoursUntilDue <= 2) score += 35;
    else if (hoursUntilDue <= 24) score += 25;
    else if (hoursUntilDue <= 72) score += 12;
    else score += 3;
  }

  const ageDays = (Date.now() - task.createdAt.getTime()) / (1000 * 60 * 60 * 24);
  score += Math.min(ageDays, 14); // older pending tasks creep up in urgency, capped

  // Users who historically miss this priority tier need an extra nudge
  score += (1 - completionRateForPriority) * 10;

  return Math.round(score);
}

export function combineDueDateTime(dueDate: Date, dueTime: string | null): Date {
  if (!dueTime) return dueDate;
  const [hours, minutes] = dueTime.split(":").map(Number);
  const combined = new Date(dueDate);
  combined.setHours(hours || 0, minutes || 0, 0, 0);
  return combined;
}
