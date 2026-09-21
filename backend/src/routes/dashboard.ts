import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

// GET /api/dashboard/stats  →  comprehensive stats for the dashboard
dashboardRouter.get("/stats", async (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const today = new Date().toISOString().slice(0, 10);

  // Date ranges
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  const weekAgoStr = weekAgo.toISOString().slice(0, 10);

  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 29);
  const monthAgoStr = monthAgo.toISOString().slice(0, 10);

  const [
    taskStats,
    prayerToday,
    prayerStreak,
    habitStats,
    quranToday,
    dhikrToday,
    weeklyTasks,
    weeklyPrayers,
  ] = await Promise.all([
    // Task counts
    prisma.task.groupBy({
      by: ["status"],
      where: { userId, status: { not: "archived" } },
      _count: true,
    }),

    // Today's prayers
    prisma.prayerLog.count({ where: { userId, date: today } }),

    // Prayer streak (simplified — last 30 days)
    prisma.prayerLog.findMany({
      where: { userId, date: { gte: monthAgoStr } },
      select: { date: true },
      distinct: ["date"],
      orderBy: { date: "desc" },
    }),

    // Active habits
    prisma.habit.findMany({
      where: { userId, isActive: true },
      include: {
        entries: { where: { date: today } },
      },
    }),

    // Quran today
    prisma.quranLog.findUnique({ where: { userId_date: { userId, date: today } } }),

    // Dhikr today
    prisma.dhikrSession.findMany({ where: { userId, date: today } }),

    // Weekly tasks for chart (last 7 days)
    prisma.task.findMany({
      where: {
        userId,
        completedAt: { gte: weekAgo },
        status: "completed",
      },
      select: { completedAt: true },
    }),

    // Weekly prayers for chart (last 7 days)
    prisma.prayerLog.findMany({
      where: { userId, date: { gte: weekAgoStr } },
      select: { date: true, prayerName: true },
    }),
  ]);

  // Task summary
  const taskSummary = {
    total: taskStats.reduce((s, g) => s + g._count, 0),
    pending: taskStats.find((g) => g.status === "pending")?._count ?? 0,
    inProgress: taskStats.find((g) => g.status === "in_progress")?._count ?? 0,
    completed: taskStats.find((g) => g.status === "completed")?._count ?? 0,
    overdue: taskStats.find((g) => g.status === "overdue")?._count ?? 0,
  };

  // Prayer streak
  let streak = 0;
  const prayerDates = new Set(prayerStreak.map((p) => p.date));
  const checkD = new Date();
  while (streak < 30) {
    const ds = checkD.toISOString().slice(0, 10);
    const count = [...weeklyPrayers, ...prayerStreak].filter((p) => "date" in p && p.date === ds).length;
    // Use all prayer logs for streak
    const dayCount = (await prisma.prayerLog.count({ where: { userId, date: ds } }));
    if (dayCount >= 5 || (ds === today && dayCount > 0)) {
      streak++;
      checkD.setDate(checkD.getDate() - 1);
    } else {
      break;
    }
  }

  // Habit summary
  const habitsCompleted = habitStats.filter((h) => h.entries.length > 0).length;
  const habitsTotal = habitStats.length;

  // Last 7 days chart
  const last7: {
    label: string;
    date: string;
    tasks: number;
    prayers: number;
    habits: number;
  }[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });

    const tasksOnDay = weeklyTasks.filter((t) => {
      if (!t.completedAt) return false;
      return t.completedAt.toISOString().slice(0, 10) === ds;
    }).length;

    const prayersOnDay = weeklyPrayers.filter((p) => p.date === ds).length;

    const habitsOnDay = await prisma.habitEntry.count({
      where: { userId, date: ds },
    });

    last7.push({ label, date: ds, tasks: tasksOnDay, prayers: prayersOnDay, habits: habitsOnDay });
  }

  // Productivity score (0-100)
  const prayerScore = (prayerToday / 5) * 40;
  const taskScore = Math.min(taskSummary.completed, 5) * 4;
  const habitScore = habitsTotal > 0 ? (habitsCompleted / habitsTotal) * 20 : 0;
  const quranScore = quranToday && quranToday.pages > 0 ? 10 : 0;
  const dhikrScore = dhikrToday.length > 0 ? 10 : 0;
  const productivityScore = Math.round(Math.min(prayerScore + taskScore + habitScore + quranScore + dhikrScore, 100));

  res.json({
    tasks: taskSummary,
    prayers: {
      today: prayerToday,
      streak,
      percentage: Math.round((prayerToday / 5) * 100),
    },
    habits: {
      completed: habitsCompleted,
      total: habitsTotal,
      percentage: habitsTotal > 0 ? Math.round((habitsCompleted / habitsTotal) * 100) : 0,
    },
    quran: {
      pagesReadToday: quranToday?.pages ?? 0,
    },
    dhikr: {
      sessionsToday: dhikrToday.length,
      countToday: dhikrToday.reduce((s, d) => s + d.count, 0),
    },
    productivityScore,
    chart: last7,
  });
});
