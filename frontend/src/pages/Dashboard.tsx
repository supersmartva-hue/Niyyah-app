import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmailVerificationBanner } from "@/hooks/useEmailVerificationBanner";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { api } from "@/lib/api";
import { toHijriDate, getRamadanInfo } from "@/lib/hijri";
import { cn } from "@/lib/utils";
import {
  DashboardStats,
  NextPrayerInfo,
  PrayerLog,
  PrayerSchedule,
  Reminder,
  Task,
  UserProfile,
} from "@/types";
import {
  AlarmClock,
  AlertOctagon,
  BadgeCheck,
  Bell,
  BellOff,
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  Clock,
  CloudSun,
  Download,
  Flame,
  Hourglass,
  Loader2,
  MapPin,
  Moon,
  MoonStar,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const PRAYER_ICONS: Record<string, React.ElementType> = {
  Fajr: Sunrise, Dhuhr: Sun, Asr: CloudSun, Maghrib: Sunset, Isha: Moon,
};

const PRIORITY_COLORS: Record<string, string> = {
  high: "border-l-red-500",
  medium: "border-l-amber-400",
  low: "border-l-stone-300 dark:border-l-stone-600",
};

function isToday(dateStr: string) {
  return new Date(dateStr).toDateString() === new Date().toDateString();
}

function formatCountdown(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatTime12(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

function getGreeting(name?: string | null) {
  const h = new Date().getHours();
  const first = name ? `, ${name.split(" ")[0]}` : "";
  // Fajr window — Islamic greeting
  if (h >= 4 && h < 7) return { text: `Assalamu Alaikum${first}`, sub: "May your Fajr be blessed 🌅" };
  if (h < 12) return { text: `Good morning${first}`, sub: "Start your day with intention ✨" };
  if (h < 14) return { text: `Assalamu Alaikum${first}`, sub: "Don't forget Dhuhr prayer ☀️" };
  if (h < 17) return { text: `Good afternoon${first}`, sub: "Keep the momentum going 💪" };
  if (h < 20) return { text: `Good evening${first}`, sub: "Maghrib time approaches 🌇" };
  return { text: `Good evening${first}`, sub: "End your day with gratitude 🌙" };
}

// ── Score Ring ────────────────────────────────────────────────────────────────
function ScoreRing({ score }: { score: number }) {
  const color = score >= 80 ? "#4ade80" : score >= 60 ? "#f59e0b" : score >= 40 ? "#516E30" : "#ef4444";
  const data = [{ name: "Score", value: score, fill: color }];
  return (
    <div className="relative flex h-28 w-28 items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart cx="50%" cy="50%" innerRadius="65%" outerRadius="90%" data={data} startAngle={90} endAngle={-270}>
          <RadialBar dataKey="value" cornerRadius={4} background={{ fill: "hsl(var(--secondary))" }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-extrabold" style={{ color }}>{score}</span>
        <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Score</span>
      </div>
    </div>
  );
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, variant = "default", to }: {
  title: string; value: number | string; icon: React.ElementType;
  variant?: "default" | "success" | "warning" | "danger"; to?: string;
}) {
  const configs = {
    default: { iconBg: "bg-primary/12 text-primary", glow: "bg-primary/10" },
    success: { iconBg: "bg-green-100 text-green-700 dark:bg-green-950/80 dark:text-green-400", glow: "bg-green-100/60 dark:bg-green-950/40" },
    warning: { iconBg: "bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-400", glow: "bg-amber-100/60 dark:bg-amber-950/40" },
    danger: { iconBg: "bg-red-100 text-red-700 dark:bg-red-950/80 dark:text-red-400", glow: "bg-red-100/60 dark:bg-red-950/40" },
  };
  const { iconBg, glow } = configs[variant];
  const card = (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-300 hover:shadow-card-hover hover:-translate-y-0.5">
      <div className={cn("absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl opacity-60", glow)} />
      <div className="relative">
        <div className={cn("mb-3 flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105", iconBg)}>
          <Icon className="h-5 w-5" />
        </div>
        <p className="text-2xl font-extrabold tracking-tight">{value}</p>
        <p className="mt-1 text-xs font-medium text-muted-foreground">{title}</p>
      </div>
    </div>
  );
  return to ? <Link to={to} className="block">{card}</Link> : card;
}

// ── Section Header ────────────────────────────────────────────────────────────
function SectionHeader({ icon: Icon, title, badge, href, accent = "default" }: {
  icon: React.ElementType; title: string; badge?: number; href?: string;
  accent?: "default" | "amber" | "blue" | "green" | "purple";
}) {
  const iconColors = {
    default: "bg-primary/12 text-primary",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400",
    blue: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400",
    green: "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400",
    purple: "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400",
  };
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5">
      <div className="flex items-center gap-2.5">
        <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg", iconColors[accent])}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <p className="text-sm font-bold">{title}</p>
        {badge != null && badge > 0 && (
          <span className="inline-flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
            {badge}
          </span>
        )}
      </div>
      {href && (
        <Link to={href}>
          <Button variant="ghost" size="sm" className="h-7 px-2.5 text-xs text-muted-foreground">View all</Button>
        </Link>
      )}
    </div>
  );
}

// ── Progress Bar ──────────────────────────────────────────────────────────────
function ProgressBar({ value, max, color = "bg-primary" }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
      <div className={cn("h-full rounded-full transition-all duration-500", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export function Dashboard() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [schedule, setSchedule] = useState<PrayerSchedule | null>(null);
  const [nextPrayer, setNextPrayer] = useState<NextPrayerInfo | null>(null);
  const [prayerLogs, setPrayerLogs] = useState<PrayerLog[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { status: pushStatus, subscribing, subscribe } = usePushNotifications();
  const { canInstall, install } = usePwaInstall();

  const hijri = toHijriDate();
  const ramadan = getRamadanInfo();

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    Promise.all([
      api.get<UserProfile>("/api/profile"),
      api.get<Task[]>("/api/tasks?sort=smart"),
      api.get<Reminder[]>("/api/reminders?status=pending"),
      api.get<DashboardStats>("/api/dashboard/stats"),
      api.get<PrayerLog[]>(`/api/prayer/log?date=${today}`),
    ])
      .then(([p, t, r, s, pl]) => {
        setProfile(p);
        setTasks(t);
        setReminders(r);
        setStats(s);
        setPrayerLogs(pl);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!profile?.prayerEnabled || !profile?.city || !profile?.country) return;
    const params = new URLSearchParams({ city: profile.city, country: profile.country });
    api.get<{ schedule: PrayerSchedule; nextPrayer: NextPrayerInfo | null }>(`/api/prayer/times?${params}`)
      .then(({ schedule, nextPrayer }) => {
        setSchedule(schedule);
        setNextPrayer(nextPrayer);
        if (nextPrayer) setCountdown(nextPrayer.countdownSeconds);
      })
      .catch(() => {});
  }, [profile?.prayerEnabled, profile?.city, profile?.country]);

  useEffect(() => {
    if (!nextPrayer) return;
    intervalRef.current = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [nextPrayer]);

  async function markPrayer(prayerName: string) {
    const today = new Date().toISOString().slice(0, 10);
    const alreadyLogged = prayerLogs.some((l) => l.prayerName === prayerName);
    try {
      const res = await api.post<{ action: string; log?: PrayerLog }>("/api/prayer/log", {
        prayerName, date: today, toggle: true,
      });
      if (res.action === "removed") {
        setPrayerLogs((prev) => prev.filter((l) => l.prayerName !== prayerName));
      } else if (res.log) {
        setPrayerLogs((prev) => [...prev.filter((l) => l.prayerName !== prayerName), res.log!]);
      }
    } catch (e) {
      toast.error("Failed to update prayer log");
    }
  }

  const activeTasks = tasks.filter((t) => t.status !== "archived");
  const todayTasks = tasks.filter(
    (t) => t.status !== "completed" && t.status !== "archived" && t.dueDate && isToday(t.dueDate)
  );
  const upcomingDeadlines = tasks
    .filter((t) => t.status !== "completed" && t.status !== "archived" && t.dueDate && !isToday(t.dueDate))
    .slice(0, 5);
  const pendingReminders = reminders.slice(0, 5);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  const prayedToday = prayerLogs.length;

  return (
    <div className="flex flex-col gap-6">
      <EmailVerificationBanner />

      {/* Ramadan Banner */}
      {ramadan.isRamadan && (
        <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3.5 text-white shadow-lg">
          <MoonStar className="h-6 w-6 shrink-0" />
          <div>
            <p className="text-sm font-bold">Ramadan Mubarak!</p>
            <p className="text-xs text-white/85">Day {ramadan.dayOfRamadan} of Ramadan • {ramadan.daysRemaining} days remaining</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
              {new Date().toLocaleDateString("en-US", { weekday: "long" })}
            </span>
            <span className="text-muted-foreground/40 text-[10px]">·</span>
            <span className="text-[10px] font-medium text-primary/70">{hijri.formatted}</span>
          </div>
          <h2 className="text-[1.6rem] font-extrabold tracking-tight leading-tight">
            {getGreeting(profile?.name).text}
          </h2>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            {getGreeting(profile?.name).sub}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canInstall && (
            <Button size="sm" variant="outline" onClick={install} className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              Install App
            </Button>
          )}
          {pushStatus === "default" && (
            <Button size="sm" variant="outline" onClick={subscribe} disabled={subscribing} className="gap-1.5">
              {subscribing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bell className="h-3.5 w-3.5" />}
              Enable notifications
            </Button>
          )}
          {pushStatus === "denied" && (
            <div className="flex items-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-1.5 text-xs font-semibold text-destructive">
              <BellOff className="h-3.5 w-3.5" />
              Notifications blocked
            </div>
          )}
          {pushStatus === "granted" && (
            <div className="flex items-center gap-1.5 rounded-xl border border-primary/25 bg-primary/8 px-3 py-1.5 text-xs font-semibold text-primary">
              <Bell className="h-3.5 w-3.5" />
              Active
            </div>
          )}
        </div>
      </div>

      {/* Productivity Score + Quick Stats */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[auto_1fr]">
        {/* Score card */}
        {stats && (
          <div className="flex items-center gap-5 rounded-2xl border border-border bg-card px-6 py-5 shadow-card">
            <ScoreRing score={stats.productivityScore} />
            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-bold">Today's Score</p>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-6 text-xs">
                  <span className="text-muted-foreground">Prayers</span>
                  <span className="font-semibold">{prayedToday}/5</span>
                </div>
                <ProgressBar value={prayedToday} max={5} color="bg-primary" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-6 text-xs">
                  <span className="text-muted-foreground">Habits</span>
                  <span className="font-semibold">{stats.habits.completed}/{stats.habits.total}</span>
                </div>
                <ProgressBar value={stats.habits.completed} max={stats.habits.total || 1} color="bg-amber-400" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-6 text-xs">
                  <span className="text-muted-foreground">Quran</span>
                  <span className="font-semibold">{stats.quran.pagesReadToday} pg</span>
                </div>
                <ProgressBar value={stats.quran.pagesReadToday} max={20} color="bg-green-500" />
              </div>
            </div>
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard title="All Tasks" value={activeTasks.length} icon={ClipboardList} to="/app/tasks" />
          <StatCard title="Pending" value={tasks.filter((t) => t.status === "pending").length} icon={Hourglass} to="/app/tasks" />
          <StatCard
            title="Overdue" value={tasks.filter((t) => t.status === "overdue").length}
            icon={AlertOctagon}
            variant={tasks.filter((t) => t.status === "overdue").length > 0 ? "danger" : "default"}
            to="/app/tasks"
          />
          <StatCard title="Completed" value={tasks.filter((t) => t.status === "completed").length} icon={BadgeCheck} variant="success" to="/app/tasks" />
        </div>
      </div>

      {/* Prayer Tracking */}
      {profile?.prayerEnabled && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-gradient-to-r from-primary/6 to-transparent px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/12">
                <MoonStar className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold">
                  {nextPrayer ? `Next: ${nextPrayer.name}` : "Today's Prayers"} · {prayedToday}/5 Prayed
                </p>
                {stats && stats.prayers.streak > 0 && (
                  <p className="flex items-center gap-1 text-[11px] text-primary font-semibold">
                    <Flame className="h-3 w-3 text-amber-500" /> {stats.prayers.streak} day streak
                  </p>
                )}
              </div>
            </div>
            {nextPrayer && countdown > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/8 px-3 py-1.5">
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span className="font-mono text-sm font-bold text-primary">
                  {formatCountdown(countdown)}
                </span>
              </div>
            )}
          </div>
          <div className="p-4">
            {!profile.city || !profile.country ? (
              <p className="text-sm text-muted-foreground">
                <Link to="/app/prayer" className="font-semibold text-primary hover:underline underline-offset-2">
                  Set your location
                </Link>{" "}
                to see prayer times.
              </p>
            ) : schedule ? (
              <div className="grid grid-cols-5 gap-2">
                {PRAYER_NAMES.map((name) => {
                  const time = schedule.timings[name];
                  const [h, m] = time.split(":").map(Number);
                  const pt = new Date();
                  pt.setHours(h, m, 0, 0);
                  const isPast = pt < new Date();
                  const isNext = nextPrayer?.name === name;
                  const isLogged = prayerLogs.some((l) => l.prayerName === name);
                  return (
                    <button
                      key={name}
                      onClick={() => markPrayer(name)}
                      className={cn(
                        "group flex flex-col items-center rounded-2xl p-3 text-center transition-all duration-200 ring-0 hover:ring-2 hover:ring-primary/30",
                        isLogged
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                          : isNext
                          ? "bg-primary/15 text-primary border border-primary/20"
                          : isPast
                          ? "bg-secondary/50 text-muted-foreground"
                          : "bg-secondary/70 hover:bg-secondary"
                      )}
                      title={isLogged ? `${name} — Prayed ✓ (click to undo)` : `Mark ${name} as prayed`}
                    >
                      {(() => { const PIcon = PRAYER_ICONS[name]; return <PIcon className="mb-1 h-5 w-5" />; })()}
                      <p className="text-[11px] font-bold">{name}</p>
                      <p className="mt-0.5 text-[10px] opacity-75">{formatTime12(time)}</p>
                      {isLogged && <span className="mt-1 text-[9px] font-bold opacity-90">✓ Done</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading prayer times…
              </div>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-border px-5 py-2.5">
            <p className="text-[11px] text-muted-foreground">Tap a prayer to mark it ✓ as completed</p>
            <Link to="/app/prayer">
              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs">Full view →</Button>
            </Link>
          </div>
        </div>
      )}

      {/* Weekly Activity Chart */}
      {stats && stats.chart.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <SectionHeader icon={TrendingUp} title="7-Day Activity" accent="blue" />
          <div className="p-4 pt-3">
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={stats.chart} barGap={2} barSize={10}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={false}
                  contentStyle={{
                    backgroundColor: "hsl(var(--background))",
                    color: "hsl(var(--foreground))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="tasks" name="Tasks" fill="#516E30" radius={[3, 3, 0, 0]} />
                <Bar dataKey="prayers" name="Prayers" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar dataKey="habits" name="Habits" fill="#0ea5e9" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-2 flex items-center gap-4 justify-center">
              {[
                { color: "#516E30", label: "Tasks" },
                { color: "#f59e0b", label: "Prayers" },
                { color: "#0ea5e9", label: "Habits" },
              ].map(({ color, label }) => (
                <div key={label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <div className="h-2 w-3 rounded-sm" style={{ backgroundColor: color }} />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Content grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Due Today */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <SectionHeader icon={CalendarDays} title="Due Today" badge={todayTasks.length} href="/tasks" />
          <div className="flex flex-col gap-2 p-4">
            {todayTasks.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-7 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-100 dark:bg-green-950/60">
                  <CheckCircle2 className="h-6 w-6 text-green-500 dark:text-green-400" />
                </div>
                <p className="text-sm font-semibold text-muted-foreground">Nothing due today!</p>
              </div>
            ) : (
              todayTasks.map((t) => (
                <div key={t.id} className={cn(
                  "flex items-center gap-3 rounded-xl border-l-2 bg-secondary/40 px-3 py-2.5 transition-colors hover:bg-secondary/70",
                  PRIORITY_COLORS[t.priority], t.status === "overdue" && "bg-red-50/60 dark:bg-red-950/20"
                )}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold leading-tight">{t.title}</p>
                    {t.dueTime && <p className="text-[11px] text-muted-foreground mt-0.5">{t.dueTime}</p>}
                  </div>
                  {t.status === "overdue" ? (
                    <Badge variant="destructive" className="shrink-0 text-[10px]">overdue</Badge>
                  ) : (
                    <Badge variant="secondary" className="shrink-0 capitalize text-[10px]">{t.priority}</Badge>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending Reminders */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <SectionHeader icon={AlarmClock} title="Pending Reminders" badge={pendingReminders.length} href="/app/reminders" accent="amber" />
          <div className="flex flex-col gap-2 p-4">
            {pendingReminders.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-7 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
                  <Bell className="h-6 w-6 text-muted-foreground/30" />
                </div>
                <p className="text-sm font-semibold text-muted-foreground">No pending reminders</p>
              </div>
            ) : (
              pendingReminders.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-secondary/40 px-3 py-2.5 transition-colors hover:bg-secondary/70">
                  <p className="truncate text-sm font-semibold">{r.title}</p>
                  <span className="shrink-0 text-[11px] font-medium text-muted-foreground whitespace-nowrap">
                    {new Date(r.triggerAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Islamic Links */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { to: "/prayer", icon: MoonStar, label: "Prayer Times", sub: `${prayedToday}/5 today`, color: "text-primary bg-primary/10" },
          { to: "/app/habits", icon: Target, label: "Habits", sub: stats ? `${stats.habits.completed}/${stats.habits.total} done` : "Track daily", color: "text-amber-600 bg-amber-100 dark:bg-amber-950/40" },
          { to: "/app/dhikr", icon: Star, label: "Dhikr", sub: stats ? `${stats.dhikr.countToday} today` : "Daily tasbih", color: "text-purple-600 bg-purple-100 dark:bg-purple-950/40" },
          { to: "/app/quran", icon: BookOpen, label: "Quran", sub: stats ? `${stats.quran.pagesReadToday} pages today` : "Track reading", color: "text-green-600 bg-green-100 dark:bg-green-950/40" },
        ].map(({ to, icon: Icon, label, sub, color }) => (
          <Link
            key={to}
            to={to}
            className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
          >
            <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", color)}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold">{label}</p>
              <p className="text-[10px] text-muted-foreground">{sub}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Upcoming Deadlines */}
      {upcomingDeadlines.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <SectionHeader icon={CalendarRange} title="Upcoming Deadlines" accent="blue" />
          <div className="flex flex-col gap-2 p-4">
            {upcomingDeadlines.map((t) => (
              <div key={t.id} className={cn(
                "flex items-center justify-between gap-3 rounded-xl border-l-2 bg-secondary/40 px-3 py-2.5 transition-colors hover:bg-secondary/70",
                PRIORITY_COLORS[t.priority]
              )}>
                <div className="flex min-w-0 items-center gap-2">
                  <p className="truncate text-sm font-semibold">{t.title}</p>
                  {t.category && (
                    <Badge variant="secondary" className="shrink-0 text-[10px]">{t.category.name}</Badge>
                  )}
                </div>
                <span className="shrink-0 text-[11px] font-medium text-muted-foreground whitespace-nowrap">
                  {new Date(t.dueDate!).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  {t.dueTime ? ` · ${t.dueTime}` : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
