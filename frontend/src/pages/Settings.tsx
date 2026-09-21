import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/context/ThemeContext";
import { useGeolocation } from "@/hooks/useGeolocation";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { TaskReminderDefaults, UserProfile } from "@/types";
import {
  Bell,
  BellDot,
  BellOff,
  CircleUser,
  Globe2,
  Loader2,
  LocateFixed,
  Moon,
  Paintbrush,
  Sun,
  Timer,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type Tab = "profile" | "appearance" | "task-reminders" | "notifications";

const TABS: { id: Tab; label: string; icon: typeof CircleUser }[] = [
  { id: "profile", label: "Profile", icon: CircleUser },
  { id: "appearance", label: "Appearance", icon: Paintbrush },
  { id: "task-reminders", label: "Task Reminders", icon: Timer },
  { id: "notifications", label: "Notifications", icon: BellDot },
];

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/60 mb-3">
      {children}
    </p>
  );
}

function SettingRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SettingsDivider() {
  return <div className="h-px bg-border" />;
}

export function Settings() {
  const [tab, setTab] = useState<Tab>("profile");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [taskDefaults, setTaskDefaults] = useState<TaskReminderDefaults | null>(null);
  const [saving, setSaving] = useState(false);
  // true = subscription confirmed in DB; false = missing from DB; null = not checked yet
  const [subInDb, setSubInDb] = useState<boolean | null>(null);
  const { theme, setTheme } = useTheme();
  const { detectLocation, loading: detecting, error: geoError } = useGeolocation();
  const { status: pushStatus, subscribing, subscribe, unsubscribe } = usePushNotifications();

  useEffect(() => {
    api.get<UserProfile>("/api/profile").then(setProfile).catch((e) => toast.error(e.message));
    api
      .get<TaskReminderDefaults>("/api/profile/task-reminder-defaults")
      .then(setTaskDefaults)
      .catch(() => {});
  }, []);

  // When the user has browser permission, verify the subscription is actually in the DB.
  useEffect(() => {
    if (pushStatus !== "granted") { setSubInDb(null); return; }
    api
      .get<{ subscribed: boolean }>("/api/notifications/status")
      .then((r) => setSubInDb(r.subscribed))
      .catch(() => setSubInDb(null));
  }, [pushStatus]);

  async function saveProfile(patch: Partial<UserProfile>) {
    setSaving(true);
    try {
      const updated = await api.patch<UserProfile>("/api/profile", patch);
      setProfile(updated);
      toast.success("Saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function reRegisterSubscription() {
    try {
      const { subscribeToPush } = await import("@/lib/notifications");
      const sub = await subscribeToPush();
      if (sub) {
        setSubInDb(true);
        toast.success("Push subscription re-registered. Notifications should work now.");
      } else {
        toast.error("Re-registration failed. Check that notifications are allowed in your browser.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Re-registration failed");
    }
  }

  async function saveTaskDefaults(patch: Partial<TaskReminderDefaults>) {
    setSaving(true);
    try {
      const updated = await api.patch<TaskReminderDefaults>(
        "/api/profile/task-reminder-defaults",
        patch
      );
      setTaskDefaults(updated);
      toast.success("Saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (geoError) toast.error(geoError);
  }, [geoError]);

  async function handleAutoDetect() {
    const loc = await detectLocation();
    if (loc) {
      setProfile((p) => (p ? { ...p, city: loc.city, country: loc.country } : p));
      toast.success(`Location set to ${loc.city}, ${loc.country}`);
    }
  }

  if (!profile) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
      </div>
    );
  }

  const initials = (profile.name ?? profile.email ?? "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Manage your account, preferences, and notification settings
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex overflow-x-auto rounded-xl border border-border bg-secondary/40 p-1 gap-1 no-scrollbar">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-all duration-150",
              tab === id
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            {label}
          </button>
        ))}
      </div>

      {/* ──────────────── Profile ──────────────── */}
      {tab === "profile" && (
        <div className="flex flex-col gap-4">
          {/* Avatar / header */}
          <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-lg font-bold text-primary">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-semibold">{profile.name ?? "Your Name"}</p>
              <p className="text-sm text-muted-foreground">{profile.email}</p>
            </div>
            {saving && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
          </div>

          {/* Identity */}
          <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
            <SectionTitle>Identity</SectionTitle>
            <div className="flex flex-col gap-4">
              <ProfileField
                id="name"
                label="Display name"
                defaultValue={profile.name ?? ""}
                onBlur={(v) => saveProfile({ name: v })}
                placeholder="Your full name"
              />
              <ProfileField
                id="email"
                label="Email address"
                defaultValue={profile.email}
                disabled
                hint="Email cannot be changed here"
              />
            </div>
          </div>

          {/* Location */}
          <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
            <SectionTitle>Location</SectionTitle>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <ProfileField
                id="country"
                label="Country"
                defaultValue={profile.country ?? ""}
                onBlur={(v) => saveProfile({ country: v })}
                placeholder="e.g. Pakistan"
              />
              <ProfileField
                id="city"
                label="City"
                defaultValue={profile.city ?? ""}
                onBlur={(v) => saveProfile({ city: v })}
                placeholder="e.g. Karachi"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAutoDetect}
              disabled={detecting}
              className="gap-1.5"
            >
              {detecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LocateFixed className="h-3.5 w-3.5" />
              )}
              Auto-detect my location
            </Button>
          </div>

          {/* Locale */}
          <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
            <SectionTitle>Locale</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <ProfileField
                id="timezone"
                label="Timezone"
                defaultValue={profile.timezone}
                onBlur={(v) => saveProfile({ timezone: v })}
                placeholder="e.g. Asia/Karachi"
              />
              <ProfileField
                id="language"
                label="Language"
                defaultValue={profile.language}
                onBlur={(v) => saveProfile({ language: v })}
                placeholder="e.g. en"
              />
            </div>
          </div>
        </div>
      )}

      {/* ──────────────── Appearance ──────────────── */}
      {tab === "appearance" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
            <SectionTitle>Theme</SectionTitle>
            <div className="flex gap-3">
              {[
                { value: "light", label: "Light", icon: Sun },
                { value: "dark", label: "Dark", icon: Moon },
              ].map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setTheme(value as "light" | "dark")}
                  className={cn(
                    "flex flex-1 flex-col items-center gap-2 rounded-xl border-2 py-4 text-sm font-medium transition-all duration-150",
                    theme === value
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border bg-secondary/30 text-muted-foreground hover:border-border/70 hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {label}
                  {theme === value && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                      Active
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
            <SectionTitle>Features</SectionTitle>
            <SettingRow
              label="Prayer reminders"
              hint="Show prayer times and receive Salaat notifications"
            >
              <Switch
                checked={profile.prayerEnabled}
                onCheckedChange={(v) => saveProfile({ prayerEnabled: v })}
              />
            </SettingRow>
          </div>
        </div>
      )}

      {/* ──────────────── Task Reminders ──────────────── */}
      {tab === "task-reminders" && taskDefaults && (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
            <SectionTitle>Default Timing</SectionTitle>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="trd-before" className="text-sm font-medium">
                Remind before task due
              </Label>
              <Select
                value={String(taskDefaults.reminderBeforeMinutes)}
                onValueChange={(v) => saveTaskDefaults({ reminderBeforeMinutes: Number(v) })}
              >
                <SelectTrigger id="trd-before" className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 10, 15, 30, 60, 120].map((n) => (
                    <SelectItem key={n} value={String(n)}>{n} minutes before</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Applied when you don't set a per-task reminder.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
            <SectionTitle>Repeat &amp; Retry</SectionTitle>
            <div className="divide-y divide-border">
              <SettingRow
                label="Repeat until completed"
                hint="Default for newly created task reminders"
              >
                <Switch
                  checked={taskDefaults.repeatEnabled}
                  onCheckedChange={(v) => saveTaskDefaults({ repeatEnabled: v })}
                />
              </SettingRow>

              {taskDefaults.repeatEnabled && (
                <>
                  <div className="py-3.5">
                    <Label htmlFor="trd-interval" className="text-sm font-medium block mb-1.5">
                      Default repeat interval
                    </Label>
                    <Select
                      value={String(taskDefaults.repeatIntervalMinutes)}
                      onValueChange={(v) => saveTaskDefaults({ repeatIntervalMinutes: Number(v) })}
                    >
                      <SelectTrigger id="trd-interval" className="h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[5, 10, 15, 20, 30, 60].map((n) => (
                          <SelectItem key={n} value={String(n)}>{n} minutes</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="py-3.5">
                    <Label htmlFor="trd-retries" className="text-sm font-medium block mb-1.5">
                      Max reminder attempts
                    </Label>
                    <Select
                      value={String(taskDefaults.maxRetries)}
                      onValueChange={(v) => saveTaskDefaults({ maxRetries: Number(v) })}
                    >
                      <SelectTrigger id="trd-retries" className="h-10">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 5, 10].map((n) => (
                          <SelectItem key={n} value={String(n)}>{n} time{n > 1 ? "s" : ""}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
            <SectionTitle>Notification Style</SectionTitle>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="trd-snooze" className="text-sm font-medium">Default snooze duration</Label>
                <Select
                  value={String(taskDefaults.snoozeDuration)}
                  onValueChange={(v) => saveTaskDefaults({ snoozeDuration: Number(v) })}
                >
                  <SelectTrigger id="trd-snooze" className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[5, 10, 15, 20, 30].map((n) => (
                      <SelectItem key={n} value={String(n)}>{n} minutes</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <SettingsDivider />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="trd-sound" className="text-sm font-medium">Notification sound</Label>
                <Select
                  value={taskDefaults.notificationSound}
                  onValueChange={(v) => saveTaskDefaults({ notificationSound: v })}
                >
                  <SelectTrigger id="trd-sound" className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="none">None (silent)</SelectItem>
                    <SelectItem value="chime">Chime</SelectItem>
                    <SelectItem value="ding">Ding</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <SettingsDivider />

              <SettingRow label="Vibration" hint="On supported devices">
                <Switch
                  checked={taskDefaults.vibrationEnabled}
                  onCheckedChange={(v) => saveTaskDefaults({ vibrationEnabled: v })}
                />
              </SettingRow>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────── Notifications ──────────────── */}
      {tab === "notifications" && (
        <div className="flex flex-col gap-4">
          {pushStatus === "unsupported" ? (
            <div className="rounded-xl border border-border bg-card p-6 text-center">
              <BellOff className="mx-auto mb-3 h-10 w-10 text-muted-foreground/30" />
              <p className="font-medium text-muted-foreground">Not supported</p>
              <p className="mt-1 text-sm text-muted-foreground/70">
                Push notifications are not supported in this browser.
              </p>
            </div>
          ) : (
            <>
              {/* Status card */}
              <div
                className={cn(
                  "flex items-start gap-4 rounded-2xl border p-5",
                  pushStatus === "granted"
                    ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
                    : pushStatus === "denied"
                    ? "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/40"
                    : "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40"
                )}
              >
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                    pushStatus === "granted"
                      ? "bg-emerald-100 dark:bg-emerald-900/60"
                      : pushStatus === "denied"
                      ? "bg-red-100 dark:bg-red-900/60"
                      : "bg-amber-100 dark:bg-amber-900/60"
                  )}
                >
                  {pushStatus === "granted" ? (
                    <Bell
                      className={cn(
                        "h-5 w-5",
                        "text-emerald-600 dark:text-emerald-400"
                      )}
                    />
                  ) : (
                    <BellOff
                      className={cn(
                        "h-5 w-5",
                        pushStatus === "denied"
                          ? "text-red-500 dark:text-red-400"
                          : "text-amber-500 dark:text-amber-400"
                      )}
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className={cn(
                      "font-semibold",
                      pushStatus === "granted"
                        ? "text-emerald-800 dark:text-emerald-300"
                        : pushStatus === "denied"
                        ? "text-red-800 dark:text-red-300"
                        : "text-amber-800 dark:text-amber-300"
                    )}
                  >
                    {pushStatus === "granted"
                      ? "Notifications are active"
                      : pushStatus === "denied"
                      ? "Notifications are blocked"
                      : "Notifications are off"}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 text-sm",
                      pushStatus === "granted"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : pushStatus === "denied"
                        ? "text-red-700 dark:text-red-400"
                        : "text-amber-700 dark:text-amber-400"
                    )}
                  >
                    {pushStatus === "granted"
                      ? "You'll receive reminders and prayer time alerts."
                      : pushStatus === "denied"
                      ? "Allow notifications in browser settings to enable them."
                      : "Enable notifications to receive reminder and prayer alerts."}
                  </p>
                  {pushStatus === "denied" && (
                    <p className="mt-2 text-xs text-red-600/70 dark:text-red-400/70">
                      Click the lock icon in your address bar → Notifications → Allow → refresh.
                    </p>
                  )}
                </div>
                {pushStatus === "default" && (
                  <Button
                    onClick={subscribe}
                    disabled={subscribing}
                    size="sm"
                    className="shrink-0"
                  >
                    {subscribing && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />}
                    Enable
                  </Button>
                )}
                {pushStatus === "granted" && (
                  <Button
                    onClick={unsubscribe}
                    variant="outline"
                    size="sm"
                    className="shrink-0 border-emerald-200 text-emerald-700 hover:border-red-200 hover:bg-red-50 hover:text-destructive dark:border-emerald-800 dark:text-emerald-400"
                  >
                    Disable
                  </Button>
                )}
              </div>

              {/* Test button + active features */}
              {pushStatus === "granted" && (
                <>
                  {/* ── Subscription-in-DB warning ── */}
                  {subInDb === false && (
                    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/30">
                      <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                          Push subscription not found in database
                        </p>
                        <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">
                          Your browser has permission, but the backend has no record of your subscription.
                          This is the most common reason reminders never appear — the scheduler has
                          nowhere to send the push. Click Re-register to fix it.
                        </p>
                        <Button
                          size="sm"
                          className="mt-2 gap-1.5"
                          onClick={reRegisterSubscription}
                        >
                          <Bell className="h-3.5 w-3.5" />
                          Re-register subscription
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Active features list */}
                  <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
                    <SectionTitle>Active Notifications</SectionTitle>
                    <div className="flex flex-col gap-3">
                      {[
                        "Task reminder notifications",
                        "Prayer time notifications",
                        "Snooze (10m, 30m, 1h) and Done actions",
                        "Repeat reminders until task is completed",
                        "Open Task directly from notification",
                      ].map((label) => (
                        <div key={label} className="flex items-center gap-3 text-sm">
                          <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15">
                            <svg className="h-2.5 w-2.5 text-primary" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                          </div>
                          <span className="text-muted-foreground">{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Browser info */}
              <div className="rounded-xl border border-border bg-card px-5 py-4 shadow-card">
                <SectionTitle>About Push Notifications</SectionTitle>
                <div className="flex items-start gap-3 text-sm text-muted-foreground">
                  <Globe2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Push notifications are delivered via your browser's notification system.
                    They work even when Niyyah is not open — as long as the browser is running
                    in the background.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {saving && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground shadow-sm">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
          Saving changes…
        </div>
      )}
    </div>
  );
}

interface ProfileFieldProps {
  id: string;
  label: string;
  defaultValue: string;
  onBlur?: (value: string) => void;
  disabled?: boolean;
  hint?: string;
  placeholder?: string;
}

function ProfileField({
  id,
  label,
  defaultValue,
  onBlur,
  disabled,
  hint,
  placeholder,
}: ProfileFieldProps) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.value = defaultValue;
  }, [defaultValue]);

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <Input
        ref={ref}
        id={id}
        defaultValue={defaultValue}
        disabled={disabled}
        placeholder={placeholder}
        className={cn("h-10", disabled && "bg-secondary/40 cursor-not-allowed")}
        onBlur={(e) => {
          if (!disabled && onBlur && e.target.value !== defaultValue) {
            onBlur(e.target.value);
          }
        }}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
