import cron from "node-cron";
import { prisma } from "../lib/prisma";
import { CALCULATION_METHODS, fetchPrayerTimes, PRAYER_NAMES } from "./prayerTimes";
import { PushPayload, sendWebPush } from "./webPush";

// Per-day deduplication for prayer notifications (resets at UTC midnight)
const sentPrayerKeys = new Set<string>();
const prayerTimesCache = new Map<string, { timings: Record<string, string>; expiresAt: Date }>();

// ─── Timezone utilities ────────────────────────────────────────────────────────

/**
 * Returns the difference (ms) between UTC and a given IANA timezone at `date`.
 * Negative = timezone is east of UTC (e.g. Asia/Karachi is −18000000 ms = UTC+5).
 * Falls back to 0 (UTC) for invalid timezone strings.
 */
function getTimezoneOffsetMs(timezone: string, date: Date): number {
  try {
    const utcDate = new Date(date.toLocaleString("en-US", { timeZone: "UTC" }));
    const tzDate  = new Date(date.toLocaleString("en-US", { timeZone: timezone }));
    return utcDate.getTime() - tzDate.getTime();
  } catch {
    return 0;
  }
}

/** Returns today's date string (YYYY-MM-DD) in the user's local timezone. */
function getUserLocalDateStr(timezone: string, date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Converts a prayer time ("HH:MM" in the user's local timezone) to a UTC Date.
 *
 * Root-cause fix for Bug #2: the previous code called `prayerTime.setHours(h, m)`
 * which used the server's local timezone (UTC on any cloud host). For a user in
 * Asia/Karachi (UTC+5), "04:32" PKT was being interpreted as 04:32 UTC — nearly
 * 5 hours late. This function correctly derives the UTC equivalent.
 */
function prayerTimeToUTC(h: number, m: number, timezone: string, referenceDate: Date): Date {
  const dateStr = getUserLocalDateStr(timezone, referenceDate);
  const [year, month, day] = dateStr.split("-").map(Number);

  // Build a Date whose numeric fields represent the wall-clock prayer time.
  // Since the server runs UTC, `new Date(Y, M, D, h, m)` gives us h:m UTC — which
  // is temporarily wrong (it's treating the prayer time as UTC instead of local time).
  const wallClock = new Date(year, month - 1, day, h, m, 0, 0);

  // Apply the timezone offset to get actual UTC.
  // offsetMs is negative for east-of-UTC timezones (e.g. −18000000 for UTC+5).
  // Adding a negative offset subtracts hours, converting local time → UTC.
  const offsetMs = getTimezoneOffsetMs(timezone, referenceDate);
  return new Date(wallClock.getTime() + offsetMs);
}

// ─── Recurrence helpers ────────────────────────────────────────────────────────

/** Returns the next fire time for a recurring reminder. */
function getNextTriggerAt(current: Date, type: string): Date {
  if (type === "weekly") {
    return new Date(current.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
  if (type === "monthly") {
    const next = new Date(current);
    next.setMonth(next.getMonth() + 1);
    return next;
  }
  // "daily" (and unknown recurring types)
  return new Date(current.getTime() + 24 * 60 * 60 * 1000);
}

function prayerCacheKey(userId: string, dateStr: string): string {
  return `${userId}:${dateStr}`;
}

function prayerSentKey(userId: string, prayerName: string, dateStr: string): string {
  return `${userId}:${dateStr}:${prayerName}`;
}

// ─── Core scheduler functions ──────────────────────────────────────────────────

async function processTaskReminders(): Promise<void> {
  const now = new Date();

  const due = await prisma.reminder.findMany({
    where: {
      enabled: true,
      status: { in: ["pending", "snoozed"] },
      triggerAt: { lte: now },
    },
    include: {
      user: { include: { pushSubscriptions: true } },
      task: {
        select: {
          id: true, title: true, description: true,
          dueDate: true, dueTime: true, status: true,
        },
      },
    },
  });

  for (const reminder of due) {
    // Auto-complete reminder when linked task is already done/archived
    if (reminder.taskId && reminder.task) {
      if (reminder.task.status === "completed" || reminder.task.status === "archived") {
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: { status: "completed", snoozedUntil: null },
        });
        continue;
      }
    }

    const subs = reminder.user.pushSubscriptions;
    const isTaskReminder = !!reminder.taskId;
    const isRecurring = reminder.type === "daily" || reminder.type === "weekly" || reminder.type === "monthly";

    if (subs.length === 0) {
      if (isTaskReminder) {
        // Keep alive — fire as soon as the user enables push
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: { triggerAt: new Date(now.getTime() + 60_000) },
        });
        continue;
      }
      if (isRecurring) {
        // Advance so it doesn't pile up while there are no subscriptions
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: {
            triggerAt: getNextTriggerAt(reminder.triggerAt, reminder.type),
            status: "pending",
            snoozedUntil: null,
            retryCount: 0,
          },
        });
      }
      continue;
    }

    // Build notification content
    let notifTitle: string;
    let body: string;

    if (reminder.task) {
      notifTitle = reminder.task.title;
      const bodyParts: string[] = [];

      if (reminder.task.dueDate) {
        const dueDate = new Date(reminder.task.dueDate);
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
        const dueDay = new Date(dueDate); dueDay.setHours(0, 0, 0, 0);

        let dayLabel: string;
        if (dueDay.getTime() === today.getTime())       dayLabel = "today";
        else if (dueDay.getTime() === tomorrow.getTime()) dayLabel = "tomorrow";
        else if (dueDay.getTime() < today.getTime())      dayLabel = "— OVERDUE";
        else dayLabel = dueDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

        const timePart = reminder.task.dueTime ? ` at ${reminder.task.dueTime}` : "";
        bodyParts.push(dueDay.getTime() < today.getTime()
          ? `⚠️ Overdue${timePart}`
          : `📅 Due ${dayLabel}${timePart}`);
      } else if (reminder.task.dueTime) {
        bodyParts.push(`📅 Due at ${reminder.task.dueTime}`);
      } else {
        bodyParts.push("⏰ Task reminder");
      }

      if (reminder.task.description) {
        const desc = reminder.task.description.length > 70
          ? reminder.task.description.slice(0, 67) + "…"
          : reminder.task.description;
        bodyParts.push(desc);
      }

      body = bodyParts.join("\n");
    } else {
      notifTitle = reminder.title;
      if (isRecurring) {
        const timeStr = reminder.triggerAt.toLocaleTimeString("en-US", {
          hour: "numeric", minute: "2-digit", hour12: true,
        });
        body = `${reminder.type.charAt(0).toUpperCase() + reminder.type.slice(1)} reminder · ${timeStr}`;
      } else {
        body = reminder.title;
      }
    }

    const payload: PushPayload = {
      title: notifTitle,
      body,
      tag: `reminder-${reminder.id}`,
      reminderId: reminder.id,
      taskId: reminder.taskId ?? undefined,
      userId: reminder.user.firebaseUid,
      isDev: process.env.DEV_AUTH_BYPASS === "true",
      sound: reminder.notificationSound,
      vibration: reminder.vibrationEnabled,
    };

    const deadSubs: string[] = [];
    let pushSent = false;
    for (const sub of subs) {
      try {
        await sendWebPush(sub, payload);
        pushSent = true;
      } catch (err: unknown) {
        if ((err as { expired?: boolean }).expired) {
          deadSubs.push(sub.endpoint);
        } else {
          console.error(`[Scheduler] Push failed for reminder ${reminder.id}:`, err);
        }
      }
    }

    if (deadSubs.length > 0) {
      await prisma.pushSubscription.deleteMany({ where: { endpoint: { in: deadSubs } } });
    }

    if (!pushSent && deadSubs.length === subs.length) {
      // All subscriptions were stale/expired — push never delivered.
      // Re-queue so it fires again once the user re-subscribes.
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { triggerAt: new Date(now.getTime() + 60_000) },
      });
      continue;
    }

    // ── Advance state ────────────────────────────────────────────────────────
    if (isRecurring) {
      // Daily / weekly / monthly reminders auto-reschedule to the next occurrence.
      // The user sees the "Done" action which also calls /complete on the backend,
      // which in turn advances the triggerAt — so no double-advance on quick acks.
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: {
          triggerAt: getNextTriggerAt(reminder.triggerAt, reminder.type),
          status: "pending",
          snoozedUntil: null,
          retryCount: 0,
        },
      });
    } else {
      // one_time / custom: repeat-until-done or complete
      const canRepeat =
        reminder.repeatEnabled &&
        (isTaskReminder || reminder.retryCount < reminder.maxRetries - 1);

      if (canRepeat) {
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: {
            retryCount: reminder.retryCount + 1,
            triggerAt: new Date(now.getTime() + reminder.repeatIntervalMinutes * 60 * 1000),
            status: "pending",
            snoozedUntil: null,
          },
        });
      } else {
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: { status: "completed", snoozedUntil: null },
        });
      }
    }
  }
}

async function processPrayerReminders(): Promise<void> {
  const now = new Date();

  const users = await prisma.user.findMany({
    where: { prayerEnabled: true, city: { not: null }, country: { not: null } },
    include: { prayerSettings: true, pushSubscriptions: true },
  });

  for (const user of users) {
    const settings = user.prayerSettings;
    if (!settings?.enabled || !user.city || !user.country) continue;
    if (user.pushSubscriptions.length === 0) continue;

    try {
      const userTz = user.timezone || "UTC";
      const userDateStr = getUserLocalDateStr(userTz, now);
      const cacheKey = prayerCacheKey(user.id, userDateStr);
      let cached = prayerTimesCache.get(cacheKey);

      if (!cached || cached.expiresAt <= now) {
        const methodId = settings.calculationMethod
          ? (CALCULATION_METHODS[settings.calculationMethod] ?? 3)
          : 3;
        const schedule = await fetchPrayerTimes(user.city, user.country, methodId);
        // Cache expires at next UTC midnight (conservative — avoids stale times)
        const nextMidnightUTC = new Date(now);
        nextMidnightUTC.setUTCHours(24, 0, 0, 0);
        cached = { timings: schedule.timings, expiresAt: nextMidnightUTC };
        prayerTimesCache.set(cacheKey, cached);
      }

      const offset = settings.reminderOffsetMinutes;

      for (const prayerName of PRAYER_NAMES) {
        const sentKey = prayerSentKey(user.id, prayerName, userDateStr);
        if (sentPrayerKeys.has(sentKey)) continue;

        const timeStr = cached.timings[prayerName];
        if (!timeStr) continue;

        const [h, m] = timeStr.split(":").map(Number);

        // Bug fix: convert prayer time from user's timezone to UTC before comparing
        const prayerTimeUTC = prayerTimeToUTC(h, m, userTz, now);
        const notifyAt = new Date(prayerTimeUTC.getTime() - offset * 60 * 1000);
        const diff = now.getTime() - notifyAt.getTime();

        if (diff >= 0 && diff < 60 * 1000) {
          sentPrayerKeys.add(sentKey);

          // Display the prayer time in the user's local timezone
          const localTimeStr = prayerTimeUTC.toLocaleTimeString("en-US", {
            timeZone: userTz,
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          });

          const payload: PushPayload = {
            title: `🕌 ${prayerName} Prayer`,
            body: offset > 0
              ? `${prayerName} is in ${offset} minute${offset === 1 ? "" : "s"} — at ${localTimeStr}`
              : `It's time for ${prayerName} prayer`,
            tag: sentKey,
            isPrayer: true,
            prayerName,
            userId: user.firebaseUid,
            isDev: process.env.DEV_AUTH_BYPASS === "true",
          };

          const deadSubs: string[] = [];
          for (const sub of user.pushSubscriptions) {
            try {
              await sendWebPush(sub, payload);
            } catch (err: unknown) {
              if ((err as { expired?: boolean }).expired) deadSubs.push(sub.endpoint);
            }
          }
          if (deadSubs.length > 0) {
            await prisma.pushSubscription.deleteMany({ where: { endpoint: { in: deadSubs } } });
          }
        }
      }
    } catch (err) {
      console.error(`Prayer reminder error for user ${user.id}:`, err);
    }
  }
}

async function fixLegacyTaskReminders(): Promise<void> {
  // One-time patch: task reminders created before repeatEnabled defaulted to true
  const fixed = await prisma.reminder.updateMany({
    where: {
      taskId: { not: null },
      type: "one_time",
      status: { in: ["pending", "snoozed"] },
      repeatEnabled: false,
    },
    data: { repeatEnabled: true, maxRetries: 99 },
  });
  if (fixed.count > 0) {
    console.log(`[Scheduler] Patched ${fixed.count} task reminder(s) → repeatEnabled=true`);
  }
}

export function startScheduler(): void {
  fixLegacyTaskReminders().catch((err) =>
    console.error("[Scheduler] Legacy reminder patch failed:", err)
  );

  cron.schedule("* * * * *", async () => {
    try {
      await Promise.all([processTaskReminders(), processPrayerReminders()]);
    } catch (err) {
      console.error("Scheduler tick error:", err);
    }
  });

  // Reset prayer dedup + cache at UTC midnight
  cron.schedule("0 0 * * *", () => {
    sentPrayerKeys.clear();
    prayerTimesCache.clear();
    console.log("[Scheduler] Cleared prayer dedup + cache");
  });

  console.log("⏰ Niyyah reminder scheduler started");
}
