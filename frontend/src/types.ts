export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "pending" | "in_progress" | "completed" | "overdue" | "archived";
export type ReminderType = "one_time" | "daily" | "weekly" | "monthly" | "custom";
export type ReminderStatus = "pending" | "completed" | "snoozed" | "skipped";
export type HabitFrequency = "daily" | "weekly" | "monthly";
export type GoalStatus = "active" | "completed" | "paused" | "cancelled";
export type GoalCategory = "islamic" | "productivity" | "health" | "education" | "personal" | "other";

export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string | null;
  isDefault: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  categoryId?: string | null;
  category?: Category | null;
  priority: TaskPriority;
  dueDate?: string | null;
  dueTime?: string | null;
  estimatedDuration?: number | null;
  notes?: string | null;
  tags?: string[];
  status: TaskStatus;
  isRecurring?: boolean;
  recurrenceRule?: string | null;
  recurrenceEnd?: string | null;
  parentTaskId?: string | null;
  smartScore?: number;
  reminderBeforeMinutes?: number | null;
  /** Active pending/snoozed reminder for this task (max 1, from GET /api/tasks) */
  reminders?: Reminder[];
  reminderCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  taskId?: string | null;
  type: ReminderType;
  triggerAt: string;
  status: ReminderStatus;
  enabled: boolean;
  snoozedUntil?: string | null;
  repeatEnabled: boolean;
  repeatIntervalMinutes: number;
  maxRetries: number;
  retryCount: number;
  defaultSnoozeDuration: number;
  notificationSound: string;
  vibrationEnabled: boolean;
  task?: { id: string; title: string } | null;
}

export interface PrayerSettings {
  id: string;
  enabled: boolean;
  calculationMethod: string;
  notificationType: "silent" | "sound";
  reminderOffsetMinutes: number;
  timeFormat: "12h" | "24h";
  repeatEnabled: boolean;
  repeatIntervalMinutes: number;
  maxRetries: number;
  snoozeDuration: number;
  vibrationEnabled: boolean;
  autoUpdateEnabled: boolean;
  azanEnabled: boolean;
  azanVoice: string;
}

export interface TaskReminderDefaults {
  id: string;
  reminderBeforeMinutes: number;
  repeatEnabled: boolean;
  repeatIntervalMinutes: number;
  maxRetries: number;
  snoozeDuration: number;
  notificationSound: string;
  vibrationEnabled: boolean;
}

export interface PrayerSchedule {
  date: string;
  timings: Record<"Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha", string>;
}

export interface NextPrayerInfo {
  name: "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
  time: string;
  at: string;
  countdownSeconds: number;
}

export interface UserProfile {
  id: string;
  name?: string | null;
  email: string;
  avatarUrl?: string | null;
  timezone: string;
  country?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  language: string;
  theme: "light" | "dark";
  prayerEnabled: boolean;
  isPremium?: boolean;
  prayerSettings?: PrayerSettings | null;
}

export interface TaskStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  dueToday: number;
}

// ── Prayer Log ──────────────────────────────────────────────────────────────────

export interface PrayerLog {
  id: string;
  prayerName: string;
  date: string;
  prayedAt: string;
  isOnTime: boolean;
  notes?: string | null;
}

export interface PrayerStreak {
  currentStreak: number;
  longestStreak: number;
  todayCount: number;
  totalPrayers: number;
}

export interface PrayerStats {
  period: number;
  completionRate: number;
  fullDays: number;
  totalDays: number;
  prayerBreakdown: { name: string; total: number; onTime: number; rate: number }[];
  last7: { date: string; count: number; label: string }[];
}

// ── Habits ─────────────────────────────────────────────────────────────────────

export interface Habit {
  id: string;
  title: string;
  description?: string | null;
  icon: string;
  color: string;
  frequency: HabitFrequency;
  targetCount: number;
  unit?: string | null;
  isActive: boolean;
  order: number;
  entries?: HabitEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface HabitEntry {
  id: string;
  habitId: string;
  date: string;
  count: number;
  note?: string | null;
}

export interface HabitStat {
  id: string;
  title: string;
  icon: string;
  color: string;
  completedDays: number;
  targetDays: number;
  rate: number;
  streak: number;
}

// ── Quran Log ──────────────────────────────────────────────────────────────────

export interface QuranLog {
  id: string;
  date: string;
  pages: number;
  juz?: number | null;
  surah?: number | null;
  ayah?: number | null;
  notes?: string | null;
}

// ── Dhikr ──────────────────────────────────────────────────────────────────────

export interface DhikrSession {
  id: string;
  dhikrType: string;
  customText?: string | null;
  count: number;
  target: number;
  date: string;
  createdAt: string;
}

// ── Goals ──────────────────────────────────────────────────────────────────────

export interface Goal {
  id: string;
  title: string;
  description?: string | null;
  category: GoalCategory;
  targetDate?: string | null;
  targetValue?: number | null;
  currentValue: number;
  unit?: string | null;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

// ── Dashboard ──────────────────────────────────────────────────────────────────

export interface DashboardStats {
  tasks: {
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    overdue: number;
  };
  prayers: {
    today: number;
    streak: number;
    percentage: number;
  };
  habits: {
    completed: number;
    total: number;
    percentage: number;
  };
  quran: { pagesReadToday: number };
  dhikr: { sessionsToday: number; countToday: number };
  productivityScore: number;
  chart: { label: string; date: string; tasks: number; prayers: number; habits: number }[];
}
