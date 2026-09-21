import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useGeolocation } from "@/hooks/useGeolocation";
import { api } from "@/lib/api";
import { calculateQibla, bearingToCardinal, distanceToMecca } from "@/lib/qibla";
import { cn } from "@/lib/utils";
import { NextPrayerInfo, PrayerLog, PrayerSchedule, PrayerSettings, PrayerStats, PrayerStreak, UserProfile } from "@/types";
import React from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  CloudSun,
  Compass,
  Flame,
  Hash,
  Loader2,
  LocateFixed,
  MapPin,
  Moon,
  MoonStar,
  RotateCw,
  SlidersVertical,
  Sun,
  Sunrise,
  Sunset,
  Trophy,
  TrendingUp,
} from "lucide-react";
import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

const CALCULATION_METHODS = [
  { value: "MWL", label: "Muslim World League" },
  { value: "ISNA", label: "Islamic Society of N. America" },
  { value: "Egyptian", label: "Egyptian General Authority" },
  { value: "UmmAlQura", label: "Umm Al-Qura (Makkah)" },
  { value: "Karachi", label: "University of Islamic Sciences, Karachi" },
  { value: "Tehran", label: "Institute of Geophysics, Tehran" },
  { value: "Jafari", label: "Shia Ithna-Ashari (Jafari)" },
];

const PRAYER_META: Record<string, { icon: React.ElementType; color: string; bg: string; ring: string }> = {
  Fajr:    { icon: Sunrise,  color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-950/60",  ring: "ring-violet-400" },
  Dhuhr:   { icon: Sun,      color: "text-amber-600 dark:text-amber-400",   bg: "bg-amber-50 dark:bg-amber-950/60",    ring: "ring-amber-400" },
  Asr:     { icon: CloudSun, color: "text-sky-600 dark:text-sky-400",       bg: "bg-sky-50 dark:bg-sky-950/60",        ring: "ring-sky-400" },
  Maghrib: { icon: Sunset,   color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-950/60",  ring: "ring-orange-400" },
  Isha:    { icon: Moon,     color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-950/60",  ring: "ring-indigo-400" },
};
const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

function formatCountdown(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatTime(hhmm: string, use12h: boolean) {
  const [h, m] = hhmm.split(":").map(Number);
  if (use12h) {
    const ampm = h >= 12 ? "PM" : "AM";
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function SettingRow({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

// ── Qibla Compass ─────────────────────────────────────────────────────────────
function QiblaCompass({ bearing, distance }: { bearing: number; distance: number }) {
  const [deviceBearing, setDeviceBearing] = useState<number | null>(null);
  const [permErr, setPermErr] = useState(false);

  useEffect(() => {
    function handleOrientation(e: DeviceOrientationEvent) {
      const alpha = (e as any).webkitCompassHeading ?? (e.alpha != null ? 360 - e.alpha : null);
      if (alpha != null) setDeviceBearing(alpha);
    }
    if ("DeviceOrientationEvent" in window) {
      window.addEventListener("deviceorientation", handleOrientation, true);
      return () => window.removeEventListener("deviceorientation", handleOrientation, true);
    } else {
      setPermErr(true);
    }
  }, []);

  async function requestOrientationPermission() {
    // iOS 13+ requires explicit permission
    const DOE = DeviceOrientationEvent as any;
    if (typeof DOE.requestPermission === "function") {
      const result = await DOE.requestPermission();
      if (result !== "granted") setPermErr(true);
    }
  }

  const needleAngle = deviceBearing != null ? bearing - deviceBearing : bearing;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex h-40 w-40 items-center justify-center">
        {/* Compass ring */}
        <div className="absolute inset-0 rounded-full border-4 border-border bg-card shadow-lg">
          {["N", "E", "S", "W"].map((dir, i) => {
            const angle = i * 90;
            const rad = (angle - 90) * (Math.PI / 180);
            const r = 56;
            const x = 80 + r * Math.cos(rad);
            const y = 80 + r * Math.sin(rad);
            return (
              <span
                key={dir}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-[10px] font-black text-muted-foreground"
                style={{ left: `${(x / 160) * 100}%`, top: `${(y / 160) * 100}%` }}
              >
                {dir}
              </span>
            );
          })}
        </div>

        {/* Kaaba needle */}
        <div
          className="absolute flex h-32 w-32 items-start justify-center transition-transform duration-300"
          style={{ transform: `rotate(${needleAngle}deg)` }}
        >
          <div className="flex flex-col items-center">
            <div className="h-14 w-1 rounded-full bg-gradient-to-b from-primary to-primary/30" />
            <span className="text-base">🕋</span>
          </div>
        </div>

        {/* Center dot */}
        <div className="z-10 h-3 w-3 rounded-full bg-primary shadow" />
      </div>

      <div className="text-center">
        <p className="text-lg font-extrabold text-primary">{bearing}°</p>
        <p className="text-xs text-muted-foreground">
          {bearingToCardinal(bearing)} · {distance.toLocaleString()} km to Makkah
        </p>
        {deviceBearing != null ? (
          <p className="mt-1 text-[10px] text-green-600 dark:text-green-400 font-semibold">
            ✓ Compass active
          </p>
        ) : (
          <button
            onClick={requestOrientationPermission}
            className="mt-1 text-[10px] text-primary underline underline-offset-2"
          >
            Enable compass
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export function Prayer() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [schedule, setSchedule] = useState<PrayerSchedule | null>(null);
  const [nextPrayer, setNextPrayer] = useState<NextPrayerInfo | null>(null);
  const [settings, setSettings] = useState<PrayerSettings | null>(null);
  const [prayerLogs, setPrayerLogs] = useState<PrayerLog[]>([]);
  const [streak, setStreak] = useState<PrayerStreak | null>(null);
  const [stats, setStats] = useState<PrayerStats | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [loadingLog, setLoadingLog] = useState<string | null>(null);
  const [manualCity, setManualCity] = useState("");
  const [manualCountry, setManualCountry] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<"today" | "stats" | "qibla">("today");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { detectLocation, loading: detecting, error: geoError } = useGeolocation();

  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    Promise.all([
      api.get<UserProfile>("/api/profile"),
      api.get<PrayerSettings>("/api/prayer/settings"),
      api.get<PrayerLog[]>(`/api/prayer/log?date=${today}`),
      api.get<PrayerStreak>("/api/prayer/streak"),
      api.get<PrayerStats>("/api/prayer/stats?days=30"),
    ])
      .then(([p, s, logs, str, st]) => {
        setProfile(p);
        setSettings(s);
        setPrayerLogs(logs);
        setStreak(str);
        setStats(st);
        setManualCity(p.city ?? "");
        setManualCountry(p.country ?? "");
      })
      .catch((e) => toast.error(e.message));
  }, []);

  useEffect(() => {
    if (!profile?.city || !profile?.country) return;
    loadPrayerTimes(profile.city, profile.country);
  }, [profile?.city, profile?.country]);

  useEffect(() => {
    if (!nextPrayer) return;
    intervalRef.current = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [nextPrayer]);

  useEffect(() => {
    if (geoError) toast.error(geoError);
  }, [geoError]);

  async function loadPrayerTimes(city: string, country: string) {
    setLoadingTimes(true);
    try {
      const params = new URLSearchParams({ city, country });
      if (settings?.calculationMethod) params.set("method", settings.calculationMethod);
      const { schedule: s, nextPrayer: np } = await api.get<{ schedule: PrayerSchedule; nextPrayer: NextPrayerInfo | null }>(`/api/prayer/times?${params}`);
      setSchedule(s);
      setNextPrayer(np);
      if (np) setCountdown(np.countdownSeconds);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load prayer times");
    } finally {
      setLoadingTimes(false);
    }
  }

  async function handleAutoDetect() {
    const loc = await detectLocation();
    if (loc) {
      setProfile((p) => p ? { ...p, city: loc.city, country: loc.country } : p);
      toast.success(`Location set: ${loc.city}, ${loc.country}`);
    }
  }

  async function handleManualSet(e: FormEvent) {
    e.preventDefault();
    if (!manualCity.trim() || !manualCountry.trim()) return;
    try {
      await api.patch("/api/profile", { city: manualCity.trim(), country: manualCountry.trim() });
      setProfile((p) => p ? { ...p, city: manualCity.trim(), country: manualCountry.trim() } : p);
      setShowManual(false);
      toast.success("Location saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    }
  }

  async function saveSettings(patch: Partial<PrayerSettings>) {
    try {
      const updated = await api.patch<PrayerSettings>("/api/prayer/settings", patch);
      setSettings(updated);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    }
  }

  async function togglePrayer(prayerName: string) {
    setLoadingLog(prayerName);
    try {
      const res = await api.post<{ action: string; log?: PrayerLog }>("/api/prayer/log", {
        prayerName, date: today, toggle: true,
      });
      if (res.action === "removed") {
        setPrayerLogs((prev) => prev.filter((l) => l.prayerName !== prayerName));
      } else if (res.log) {
        setPrayerLogs((prev) => [...prev.filter((l) => l.prayerName !== prayerName), res.log!]);
        toast.success(`${prayerName} marked as prayed ✓`);
      }
      // Refresh streak
      api.get<PrayerStreak>("/api/prayer/streak").then(setStreak).catch(() => {});
    } catch {
      toast.error("Failed to update prayer log");
    } finally {
      setLoadingLog(null);
    }
  }

  if (!profile) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const use12h = settings?.timeFormat !== "24h";
  const prayedCount = prayerLogs.length;
  const qiblaReady = profile.latitude != null && profile.longitude != null;
  const qiblaBearing = qiblaReady ? calculateQibla(profile.latitude!, profile.longitude!) : null;
  const qiblaDistance = qiblaReady ? distanceToMecca(profile.latitude!, profile.longitude!) : null;
  const progressPct = nextPrayer && nextPrayer.countdownSeconds > 0
    ? Math.max(0, 100 - (countdown / nextPrayer.countdownSeconds) * 100)
    : 0;

  const tabs = [
    { id: "today" as const, label: "Today", icon: MoonStar },
    { id: "stats" as const, label: "Statistics", icon: TrendingUp },
    { id: "qibla" as const, label: "Qibla", icon: Compass },
  ];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Prayer Times</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Track prayers, view stats, find Qibla direction</p>
        </div>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowSettings((v) => !v)}>
          <SlidersVertical className="h-3.5 w-3.5" />
          {showSettings ? "Hide settings" : "Settings"}
        </Button>
      </div>

      {/* Streak banner */}
      {streak && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Current streak", value: `${streak.currentStreak} days`, icon: Flame, iconColor: "text-amber-500" },
            { label: "Longest streak", value: `${streak.longestStreak} days`, icon: Trophy, iconColor: "text-yellow-500" },
            { label: "Today", value: `${streak.todayCount}/5 prayers`, icon: Hash, iconColor: "text-primary" },
            { label: "Total prayers", value: streak.totalPrayers, icon: MoonStar, iconColor: "text-primary" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-card p-3.5 text-center shadow-card">
              <s.icon className={cn("h-5 w-5", s.iconColor)} />
              <p className="text-lg font-extrabold leading-tight">{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Prayer not enabled */}
      {!profile.prayerEnabled && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/50">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Prayer reminders are disabled</p>
            <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">
              <button
                className="font-semibold underline"
                onClick={() => api.patch("/api/profile", { prayerEnabled: true }).then(() => setProfile((p) => p ? { ...p, prayerEnabled: true } : p))}
              >
                Enable prayer reminders
              </button>{" "}
              to receive notifications.
            </p>
          </div>
        </div>
      )}

      {/* Location bar */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <MapPin className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">
                {profile.city && profile.country ? `${profile.city}, ${profile.country}` : "No location set"}
              </p>
              <p className="text-xs text-muted-foreground">
                {schedule ? `Schedule: ${schedule.date}` : "Set your location to load prayer times"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={handleAutoDetect} disabled={detecting} className="gap-1.5">
              {detecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
              Auto-detect
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowManual((v) => !v)}>Set manually</Button>
            {profile.city && profile.country && (
              <Button size="sm" variant="outline" onClick={() => loadPrayerTimes(profile.city!, profile.country!)} disabled={loadingTimes} className="gap-1.5">
                <RotateCw className={cn("h-3.5 w-3.5", loadingTimes && "animate-spin")} />
                Refresh
              </Button>
            )}
          </div>
        </div>
        {showManual && (
          <div className="mt-4 border-t border-border pt-4">
            <form onSubmit={handleManualSet} className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="city" className="text-xs">City</Label>
                <Input id="city" className="h-9 w-36" value={manualCity} onChange={(e) => setManualCity(e.target.value)} placeholder="e.g. Karachi" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="country" className="text-xs">Country</Label>
                <Input id="country" className="h-9 w-36" value={manualCountry} onChange={(e) => setManualCountry(e.target.value)} placeholder="e.g. Pakistan" />
              </div>
              <Button type="submit" size="sm">Save location</Button>
            </form>
          </div>
        )}
      </div>

      {/* Next prayer hero */}
      {nextPrayer && (
        <div className="overflow-hidden rounded-2xl bg-brand-gradient shadow-2xl">
          <div className="px-6 py-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/70">Next Prayer</p>
            <div className="mt-3 flex items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  {(() => { const PIcon = PRAYER_META[nextPrayer.name]?.icon; return PIcon ? <PIcon className="h-8 w-8" /> : null; })()}
                  <p className="text-4xl font-extrabold tracking-tight">{nextPrayer.name}</p>
                </div>
                <p className="mt-1 text-sm text-white/80">at {formatTime(nextPrayer.time, use12h)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-white/70">Time remaining</p>
                <p className="font-mono text-3xl font-black tabular-nums">{formatCountdown(countdown)}</p>
              </div>
            </div>
          </div>
          <div className="h-1 bg-white/20">
            <div className="h-full bg-white/70 transition-all duration-1000" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      {/* Tab navigation */}
      <div className="flex gap-1 rounded-xl border border-border bg-secondary p-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all",
              activeTab === id ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Today tab */}
      {activeTab === "today" && (
        <div className="flex flex-col gap-4">
          {schedule ? (
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              <div className="border-b border-border px-5 py-3.5">
                <p className="text-sm font-bold">Today's Prayers · {prayedCount}/5 completed</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${(prayedCount / 5) * 100}%` }} />
                </div>
              </div>
              <div className="p-4">
                <div className="grid grid-cols-5 gap-2.5">
                  {PRAYER_NAMES.map((name) => {
                    const time = schedule.timings[name];
                    const [h, m] = time.split(":").map(Number);
                    const pt = new Date();
                    pt.setHours(h, m, 0, 0);
                    const isPast = pt < new Date();
                    const isNext = nextPrayer?.name === name;
                    const isLogged = prayerLogs.some((l) => l.prayerName === name);
                    const isLoading = loadingLog === name;
                    const meta = PRAYER_META[name];
                    return (
                      <button
                        key={name}
                        onClick={() => togglePrayer(name)}
                        disabled={isLoading}
                        className={cn(
                          "group flex flex-col items-center rounded-2xl px-2 py-3.5 text-center transition-all duration-200 ring-0 hover:ring-2",
                          isLogged ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 hover:ring-primary/40" :
                          isNext ? cn("border border-primary/20 bg-primary/12 text-primary hover:ring-primary/30") :
                          isPast ? "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:ring-border" :
                          cn(meta.bg, "hover:ring-border")
                        )}
                      >
                        {isLoading ? (
                          <Loader2 className="mb-1 h-5 w-5 animate-spin" />
                        ) : isLogged ? (
                          <CheckCircle2 className="mb-1 h-5 w-5" />
                        ) : (() => { const PIcon = meta.icon; return <PIcon className={cn("mb-1 h-5 w-5", meta.color)} />; })()
                        }
                        <p className="text-[11px] font-bold">{name}</p>
                        <p className="mt-0.5 text-[10px] opacity-75">{formatTime(time, use12h)}</p>
                        <span className={cn(
                          "mt-1.5 text-[9px] font-bold uppercase tracking-wide",
                          isLogged ? "opacity-90" : isNext ? "text-primary" : "opacity-0"
                        )}>
                          {isLogged ? "✓ Prayed" : isNext ? "Next" : "·"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="border-t border-border px-5 py-2.5 text-[11px] text-muted-foreground">
                Tap a prayer to mark ✓ as completed. Tap again to undo.
              </p>
            </div>
          ) : profile.city && profile.country ? (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-card p-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              <p className="text-sm">Loading prayer times…</p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-secondary/30 p-8 text-center text-sm text-muted-foreground">
              Set your location above to load today's prayer schedule.
            </div>
          )}
        </div>
      )}

      {/* Stats tab */}
      {activeTab === "stats" && stats && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Completion rate", value: `${Math.round(stats.completionRate)}%`, icon: BarChart3, iconColor: "text-primary" },
              { label: "Full days", value: stats.fullDays, icon: CheckCircle2, iconColor: "text-green-500" },
              { label: "Days tracked", value: stats.totalDays, icon: CalendarDays, iconColor: "text-primary" },
            ].map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-card p-3.5 text-center shadow-card">
                <s.icon className={cn("h-5 w-5", s.iconColor)} />
                <p className="text-xl font-extrabold">{s.value}</p>
                <p className="text-[10px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Per-prayer breakdown */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            <div className="border-b border-border px-5 py-3.5">
              <p className="text-sm font-bold">30-Day Prayer Breakdown</p>
            </div>
            <div className="p-4">
              <div className="flex flex-col gap-2.5">
                {stats.prayerBreakdown.map((p) => (
                  <div key={p.name} className="flex items-center gap-3">
                    <span className="flex w-20 items-center gap-1 text-xs font-semibold">
                      {(() => { const PIcon = PRAYER_META[p.name]?.icon; return PIcon ? <PIcon className="h-3.5 w-3.5 shrink-0" /> : null; })()}
                      {p.name}
                    </span>
                    <div className="flex-1">
                      <div className="h-2 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{ width: `${p.rate}%` }}
                        />
                      </div>
                    </div>
                    <span className="w-10 text-right text-xs font-bold text-muted-foreground">{Math.round(p.rate)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Last 7 days chart */}
          {stats.last7.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              <div className="border-b border-border px-5 py-3.5">
                <p className="text-sm font-bold">Last 7 Days</p>
              </div>
              <div className="p-4">
                <ResponsiveContainer width="100%" height={140}>
                  <BarChart data={stats.last7} barSize={18}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px", fontSize: "12px" }}
                    />
                    <Bar dataKey="count" name="Prayers" radius={[4, 4, 0, 0]}>
                      {stats.last7.map((entry, i) => (
                        <Cell key={i} fill={entry.count === 5 ? "#516E30" : entry.count >= 3 ? "#f59e0b" : "#e5e7eb"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Qibla tab */}
      {activeTab === "qibla" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-3.5">
            <p className="text-sm font-bold">Qibla Direction</p>
            <p className="text-xs text-muted-foreground mt-0.5">Direction towards the Kaaba in Makkah</p>
          </div>
          <div className="flex flex-col items-center p-8 gap-2">
            {qiblaReady && qiblaBearing != null && qiblaDistance != null ? (
              <QiblaCompass bearing={qiblaBearing} distance={qiblaDistance} />
            ) : (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary">
                  <Compass className="h-7 w-7 text-muted-foreground/40" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Location required</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Use <strong>Auto-detect</strong> above to get your precise GPS coordinates for accurate Qibla direction.
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={handleAutoDetect} disabled={detecting} className="gap-1.5">
                  {detecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
                  Detect my location
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settings panel */}
      {settings && showSettings && (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-4">
            <p className="text-sm font-semibold">Prayer Reminder Settings</p>
          </div>
          <div className="divide-y divide-border px-5">
            <SettingRow label="Enable prayer reminders" hint="Receive notifications before each prayer">
              <Switch checked={settings.enabled} onCheckedChange={(v) => saveSettings({ enabled: v })} />
            </SettingRow>
            <div className="py-3">
              <Label className="mb-1.5 block text-sm font-medium">Calculation method</Label>
              <Select value={settings.calculationMethod} onValueChange={(v) => saveSettings({ calculationMethod: v })}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CALCULATION_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="py-3">
              <Label className="mb-1.5 block text-sm font-medium">Time format</Label>
              <Select value={settings.timeFormat} onValueChange={(v) => saveSettings({ timeFormat: v as "12h" | "24h" })}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="12h">12-hour (AM/PM)</SelectItem>
                  <SelectItem value="24h">24-hour</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="py-3">
              <Label className="mb-1.5 block text-sm font-medium">Remind before prayer (minutes)</Label>
              <Select value={String(settings.reminderOffsetMinutes)} onValueChange={(v) => saveSettings({ reminderOffsetMinutes: Number(v) })}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[0, 5, 10, 15, 20, 30].map((n) => (
                    <SelectItem key={n} value={String(n)}>{n === 0 ? "At prayer time" : `${n} minutes before`}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="py-3">
              <Label className="mb-1.5 block text-sm font-medium">Notification type</Label>
              <Select value={settings.notificationType} onValueChange={(v) => saveSettings({ notificationType: v as "silent" | "sound" })}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sound">Sound</SelectItem>
                  <SelectItem value="silent">Silent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <SettingRow label="Repeat reminder" hint="Keep reminding until marked done">
              <Switch checked={settings.repeatEnabled} onCheckedChange={(v) => saveSettings({ repeatEnabled: v })} />
            </SettingRow>
            {settings.repeatEnabled && (
              <>
                <div className="py-3">
                  <Label className="mb-1.5 block text-sm font-medium">Repeat interval</Label>
                  <Select value={String(settings.repeatIntervalMinutes)} onValueChange={(v) => saveSettings({ repeatIntervalMinutes: Number(v) })}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[5, 10, 15, 20, 30].map((n) => <SelectItem key={n} value={String(n)}>{n} minutes</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="py-3">
                  <Label className="mb-1.5 block text-sm font-medium">Max reminder attempts</Label>
                  <Select value={String(settings.maxRetries)} onValueChange={(v) => saveSettings({ maxRetries: Number(v) })}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 5, 10].map((n) => <SelectItem key={n} value={String(n)}>{n} time{n > 1 ? "s" : ""}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            <div className="py-3">
              <Label className="mb-1.5 block text-sm font-medium">Default snooze duration</Label>
              <Select value={String(settings.snoozeDuration)} onValueChange={(v) => saveSettings({ snoozeDuration: Number(v) })}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[5, 10, 15, 20, 30].map((n) => <SelectItem key={n} value={String(n)}>{n} minutes</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <SettingRow label="Vibration" hint="Vibrate on supported devices">
              <Switch checked={settings.vibrationEnabled} onCheckedChange={(v) => saveSettings({ vibrationEnabled: v })} />
            </SettingRow>
            <SettingRow label="Auto-update prayer times" hint="Refresh times daily automatically">
              <Switch checked={settings.autoUpdateEnabled} onCheckedChange={(v) => saveSettings({ autoUpdateEnabled: v })} />
            </SettingRow>
          </div>
        </div>
      )}
    </div>
  );
}
