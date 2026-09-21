import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Reminder, ReminderType } from "@/types";
import {
  AlarmClock,
  Bell,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronsRight,
  Clock,
  Ellipsis,
  Loader2,
  Plus,
  RefreshCw,
  Repeat,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

const STATUS_FILTERS = [
  { value: "all",       label: "All"       },
  { value: "pending",   label: "Pending"   },
  { value: "snoozed",   label: "Snoozed"   },
  { value: "completed", label: "Completed" },
  { value: "skipped",   label: "Skipped"   },
];

const SNOOZE_PRESETS = [
  { value: "5_minutes",  label: "5 min"  },
  { value: "10_minutes", label: "10 min" },
  { value: "15_minutes", label: "15 min" },
  { value: "30_minutes", label: "30 min" },
  { value: "1_hour",     label: "1 hour" },
];

function statusConfig(status: string) {
  switch (status) {
    case "completed":
      return { stripe: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800", dot: "bg-emerald-500" };
    case "snoozed":
      return { stripe: "bg-amber-400",   badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800",   dot: "bg-amber-400" };
    case "skipped":
      return { stripe: "bg-slate-400",   badge: "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",     dot: "bg-slate-400" };
    default:
      return { stripe: "bg-primary",     badge: "bg-primary/10 text-primary border-primary/20",                                                                  dot: "bg-primary" };
  }
}

/** Format a Date in the browser's local timezone. */
function fmtLocal(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit",
    hour12: true,
  });
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric", minute: "2-digit", hour12: true,
  });
}

function typeLabel(type: string) {
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function TypeIcon({ type }: { type: string }) {
  if (type === "daily")   return <Repeat className="h-3 w-3" />;
  if (type === "weekly")  return <Repeat className="h-3 w-3" />;
  if (type === "monthly") return <CalendarClock className="h-3 w-3" />;
  return <AlarmClock className="h-3 w-3" />;
}

function ReminderTimeline({ reminder }: { reminder: Reminder }) {
  const isRecurring = reminder.type === "daily" || reminder.type === "weekly" || reminder.type === "monthly";
  const isSnoozed   = reminder.status === "snoozed";
  const isPast      = new Date(reminder.triggerAt) < new Date() && reminder.status === "pending";

  if (isSnoozed && reminder.snoozedUntil) {
    return (
      <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
        <Clock className="h-3 w-3" />
        Snoozed until {fmtLocal(reminder.snoozedUntil)}
      </span>
    );
  }

  if (isRecurring) {
    return (
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        <Repeat className="h-3 w-3 text-primary" />
        {typeLabel(reminder.type)} at {fmtTime(reminder.triggerAt)}
        {isPast && <span className="ml-1 font-semibold text-amber-600 dark:text-amber-400">(firing soon…)</span>}
      </span>
    );
  }

  return (
    <span className={cn("flex items-center gap-1 text-xs", isPast ? "text-red-600 dark:text-red-400 font-medium" : "text-muted-foreground")}>
      <Clock className="h-3 w-3" />
      {fmtLocal(reminder.triggerAt)}
      {isPast && <span className="ml-1">(overdue — fires on next scheduler tick)</span>}
    </span>
  );
}

export function Reminders() {
  const [reminders, setReminders]     = useState<Reminder[]>([]);
  const [dialogOpen, setDialogOpen]   = useState(false);
  const [editingId, setEditingId]     = useState<string | null>(null);
  const [loading, setLoading]         = useState(true);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Reminder | null>(null);

  async function load() {
    setLoading(true);
    try {
      const params = statusFilter !== "all" ? `?status=${statusFilter}` : "";
      const data   = await api.get<Reminder[]>(`/api/reminders${params}`);
      setReminders(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load reminders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [statusFilter]);

  async function complete(id: string) {
    try {
      await api.post(`/api/reminders/${id}/complete`);
      load();
      toast.success("Done! Next occurrence scheduled.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }

  async function skip(id: string) {
    try {
      await api.post(`/api/reminders/${id}/skip`);
      load();
      toast.success("Skipped");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }

  async function snooze(id: string, preset: string) {
    try {
      await api.post(`/api/reminders/${id}/snooze`, { preset });
      load();
      toast.success("Snoozed");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }

  async function deleteReminder(reminder: Reminder, deleteTask = false) {
    try {
      await api.delete(`/api/reminders/${reminder.id}`, { deleteTask });
      setDeleteTarget(null);
      await load();
      toast.success("Deleted");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }

  async function duplicateReminder(id: string) {
    try {
      await api.post(`/api/reminders/${id}/duplicate`);
      await load();
      toast.success("Reminder duplicated");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to duplicate reminder"); }
  }

  async function deleteAllReminders() {
    try {
      const query = statusFilter === "all" ? "" : `?status=${statusFilter}`;
      const result = await api.delete<{ deleted: number }>(`/api/reminders${query}`);
      setDeleteAllOpen(false);
      await load();
      toast.success(`${result.deleted} reminder${result.deleted === 1 ? "" : "s"} deleted`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete reminders");
    }
  }

  async function toggleEnabled(id: string, enabled: boolean) {
    try {
      await api.patch(`/api/reminders/${id}`, { enabled });
      setReminders((rs) => rs.map((r) => (r.id === id ? { ...r, enabled } : r)));
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }

  const editingReminder = reminders.find((r) => r.id === editingId);
  const pendingCount    = reminders.filter((r) => r.status === "pending").length;
  const overdueCount    = reminders.filter(
    (r) => r.status === "pending" && new Date(r.triggerAt) < new Date()
  ).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Reminders</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            One-time alerts and daily recurring reminders
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-9 w-9" onClick={load} title="Refresh">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-1.5 shadow-primary-glow">
                <Plus className="h-4 w-4" />
                New Reminder
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Reminder</DialogTitle>
              </DialogHeader>
              <ReminderForm onSaved={() => { setDialogOpen(false); load(); }} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Overdue banner */}
      {overdueCount > 0 && statusFilter === "pending" && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800 dark:bg-amber-950/30">
          <TriangleAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-sm text-amber-700 dark:text-amber-300">
            <span className="font-semibold">{overdueCount} reminder{overdueCount > 1 ? "s" : ""}</span> missed their scheduled time and will fire on the next scheduler tick (within 1 minute).
          </p>
        </div>
      )}

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setStatusFilter(value)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-150",
              statusFilter === value
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
            )}
          >
            {label}
            {value === "pending" && pendingCount > 0 && statusFilter !== "pending" && (
              <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/20 px-1 text-[10px] font-bold text-primary">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {reminders.length > 0 && (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/70 dark:hover:text-red-300"
            onClick={() => setDeleteAllOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete All {statusFilter === "all" ? "" : typeLabel(statusFilter)}
          </Button>
        </div>
      )}

      <Dialog open={deleteAllOpen} onOpenChange={setDeleteAllOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Delete all {statusFilter === "all" ? "reminders" : `${statusFilter} reminders`}?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently delete all reminders in this section. Your tasks will not be deleted.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeleteAllOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={deleteAllReminders}>
              <Trash2 className="mr-1.5 h-4 w-4" />
              Delete All
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.title}?</DialogTitle>
          </DialogHeader>
          {deleteTarget?.task ? (
            <>
              <p className="text-sm text-muted-foreground">
                This reminder is associated with the task “{deleteTarget.task.title}”.
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <Button variant="destructive" onClick={() => deleteTarget && deleteReminder(deleteTarget, false)}>
                  Delete reminder only
                </Button>
                <Button variant="outline" className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/50" onClick={() => deleteTarget && deleteReminder(deleteTarget, true)}>
                  Delete reminder + associated task
                </Button>
                <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              </div>
            </>
          ) : (
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => deleteTarget && deleteReminder(deleteTarget)}>Delete reminder</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      {editingReminder && (
        <Dialog open={!!editingId} onOpenChange={(open) => !open && setEditingId(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Reminder</DialogTitle>
            </DialogHeader>
            <ReminderForm
              existing={editingReminder}
              onSaved={() => { setEditingId(null); load(); }}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-secondary/50 skeleton" />
          ))}
        </div>
      ) : reminders.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
            <Bell className="h-7 w-7 text-muted-foreground/40" />
          </div>
          <div>
            <p className="font-medium text-muted-foreground">
              No {statusFilter !== "all" ? statusFilter : ""} reminders
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground/60">
              {statusFilter === "pending"
                ? "Create a one-time or daily reminder to get notified."
                : "Switch to a different filter to see other reminders."}
            </p>
          </div>
          {statusFilter === "pending" && (
            <Button onClick={() => setDialogOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Create reminder
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {reminders.map((reminder) => {
            const isSnoozed   = reminder.status === "snoozed";
            const isCompleted = reminder.status === "completed";
            const isSkipped   = reminder.status === "skipped";
            const isPending   = reminder.status === "pending";
            const isOverdue   = isPending && new Date(reminder.triggerAt) < new Date();
            const isRecurring = reminder.type === "daily" || reminder.type === "weekly" || reminder.type === "monthly";
            const config      = statusConfig(reminder.status);

            return (
              <div
                key={reminder.id}
                className={cn(
                  "group relative flex overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all duration-200 hover:shadow-card-hover",
                  !reminder.enabled && isPending && "opacity-60",
                  isOverdue && "border-amber-200 dark:border-amber-800"
                )}
              >
                {/* Left status stripe */}
                <div className={cn("w-1 shrink-0", isOverdue ? "bg-amber-400" : config.stripe)} />

                <div className="flex flex-1 flex-wrap items-center justify-between gap-3 p-4">
                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className={cn("text-sm font-semibold", (isCompleted || isSkipped) && "line-through opacity-50")}>
                        {reminder.title}
                      </span>

                      {/* Type badge */}
                      <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        <TypeIcon type={reminder.type} />
                        {typeLabel(reminder.type)}
                      </span>

                      {/* Overdue indicator */}
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                          <TriangleAlert className="h-2.5 w-2.5" />
                          Missed — firing soon
                        </span>
                      )}

                      {/* Non-pending status (or "Active" label for recurring pending reminders) */}
                      {(reminder.status !== "pending" || isRecurring) && (
                        <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize", config.badge)}>
                          {isRecurring && reminder.status === "pending" ? "Active" : reminder.status}
                        </span>
                      )}

                      {/* Repeat-until-done badge (for one_time reminders with repeatEnabled) */}
                      {reminder.repeatEnabled && isPending && !isRecurring && (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                          repeats every {reminder.repeatIntervalMinutes}m
                        </span>
                      )}

                      {reminder.retryCount > 0 && isPending && !isRecurring && (
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                          attempt {reminder.retryCount}/{reminder.maxRetries}
                        </span>
                      )}
                    </div>

                    <ReminderTimeline reminder={reminder} />
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {isPending && (
                      <Switch
                        checked={reminder.enabled}
                        onCheckedChange={(v) => toggleEnabled(reminder.id, v)}
                        title={reminder.enabled ? "Disable" : "Enable"}
                      />
                    )}

                    {isPending && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/70"
                        onClick={() => complete(reminder.id)}
                        title={isRecurring ? "Mark done (schedules next occurrence)" : "Mark done"}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {isRecurring ? "Done (today)" : "Done"}
                      </Button>
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100">
                          <Ellipsis className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => setEditingId(reminder.id)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => duplicateReminder(reminder.id)}>Duplicate</DropdownMenuItem>
                        {(isPending || isSnoozed) && (
                          <>
                            <DropdownMenuSeparator />
                            {SNOOZE_PRESETS.map((p) => (
                              <DropdownMenuItem
                                key={p.value}
                                onClick={() => snooze(reminder.id, p.value)}
                                className="text-amber-600 dark:text-amber-400"
                              >
                                Snooze {p.label}
                              </DropdownMenuItem>
                            ))}
                            <DropdownMenuSeparator />
                            {!isRecurring && (
                              <DropdownMenuItem onClick={() => skip(reminder.id)} className="text-muted-foreground">
                                <ChevronsRight className="mr-2 h-3.5 w-3.5" />
                                Skip
                              </DropdownMenuItem>
                            )}
                            {isRecurring && (
                              <DropdownMenuItem onClick={() => skip(reminder.id)} className="text-muted-foreground">
                                <ChevronsRight className="mr-2 h-3.5 w-3.5" />
                                Skip this occurrence
                              </DropdownMenuItem>
                            )}
                            {isSnoozed && (
                              <DropdownMenuItem onClick={() => complete(reminder.id)}>
                                <Check className="mr-2 h-3.5 w-3.5" />
                                Mark done
                              </DropdownMenuItem>
                            )}
                          </>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setDeleteTarget(reminder)} className="text-destructive focus:text-destructive">
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── ReminderForm ──────────────────────────────────────────────────────────────

interface ReminderFormProps {
  existing?: Reminder;
  onSaved: () => void;
}

/** Build a local-time value for <input type="date"> from an ISO string. */
function toLocalDateStr(isoStr: string): string {
  const d = new Date(isoStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/** Build a local-time value for <input type="time"> from an ISO string. */
function toLocalTimeStr(isoStr: string): string {
  const d = new Date(isoStr);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Compute the next occurrence of a given HH:MM time (today if future, tomorrow if past). */
function nextDailyOccurrence(timeStr: string): Date {
  const [h, m] = timeStr.split(":").map(Number);
  const now = new Date();
  const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  if (candidate.getTime() > now.getTime()) return candidate;
  candidate.setDate(candidate.getDate() + 1);
  return candidate;
}

function ReminderForm({ existing, onSaved }: ReminderFormProps) {
  const isRecurring = existing && (
    existing.type === "daily" || existing.type === "weekly" || existing.type === "monthly"
  );

  const [title, setTitle] = useState(existing?.title ?? "");
  const [type, setType]   = useState<ReminderType>(existing?.type ?? "one_time");

  // For one_time: separate date + time inputs
  const [triggerDate, setTriggerDate] = useState(
    existing ? toLocalDateStr(existing.triggerAt) : ""
  );
  // For all types: time input (HH:MM)
  const [triggerTime, setTriggerTime] = useState(
    existing ? toLocalTimeStr(existing.triggerAt) : ""
  );

  const [enabled, setEnabled]         = useState(existing?.enabled ?? true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [repeatEnabled, setRepeatEnabled]         = useState(existing?.repeatEnabled ?? false);
  const [repeatIntervalMinutes, setRepeatIntervalMinutes] = useState(existing?.repeatIntervalMinutes ?? 10);
  const [maxRetries, setMaxRetries]               = useState(existing?.maxRetries ?? 5);
  const [defaultSnoozeDuration, setDefaultSnoozeDuration] = useState(existing?.defaultSnoozeDuration ?? 10);
  const [notificationSound, setNotificationSound] = useState(existing?.notificationSound ?? "default");
  const [vibrationEnabled, setVibrationEnabled]   = useState(existing?.vibrationEnabled ?? true);
  const [submitting, setSubmitting]               = useState(false);

  const isRecurringType = type === "daily" || type === "weekly" || type === "monthly";
  // For weekly/monthly keep the date picker so user can choose starting date
  const showDatePicker  = type === "one_time" || type === "weekly" || type === "monthly" || type === "custom";
  const showTimePicker  = true; // always show time

  function buildTriggerAt(): Date {
    if (type === "daily") {
      if (!triggerTime) throw new Error("Please set a time for the daily reminder.");
      return nextDailyOccurrence(triggerTime);
    }
    if (!triggerDate || !triggerTime) {
      throw new Error("Please set both a date and a time.");
    }
    // Parse in local time (browsers treat "YYYY-MM-DDTHH:MM" as local time)
    return new Date(`${triggerDate}T${triggerTime}:00`);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const triggerAt = buildTriggerAt();
      if (triggerAt.getTime() <= Date.now() && type !== "daily") {
        toast.warning("The selected date and time are in the past — saving anyway.");
      }

      const payload = {
        title,
        type,
        triggerAt: triggerAt.toISOString(),
        enabled,
        repeatEnabled,
        repeatIntervalMinutes,
        maxRetries,
        defaultSnoozeDuration,
        notificationSound,
        vibrationEnabled,
      };

      if (existing) {
        await api.patch(`/api/reminders/${existing.id}`, payload);
        toast.success("Reminder updated");
      } else {
        await api.post("/api/reminders", payload);
        toast.success(
          type === "daily"
            ? `Daily reminder set for ${new Date(triggerAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: true })}`
            : "Reminder created"
        );
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save reminder");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="r-title" className="text-sm font-medium">Title</Label>
        <Input
          id="r-title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={type === "daily" ? "e.g. Read Quran" : "e.g. Doctor appointment"}
          className="h-10"
          autoFocus
        />
      </div>

      {/* Type selector */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="r-type" className="text-sm font-medium">Reminder type</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(["one_time", "daily", "weekly", "monthly"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border py-3 px-2 text-center transition-all duration-150",
                type === t
                  ? "border-primary bg-primary/8 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {t === "one_time" && <AlarmClock className="h-4 w-4" />}
              {t === "daily"    && <Repeat className="h-4 w-4" />}
              {t === "weekly"   && <Repeat className="h-4 w-4" />}
              {t === "monthly"  && <CalendarClock className="h-4 w-4" />}
              <span className="text-[11px] font-semibold leading-tight capitalize">
                {t === "one_time" ? "One-Time" : t.charAt(0).toUpperCase() + t.slice(1)}
              </span>
            </button>
          ))}
        </div>

        {/* Contextual hint */}
        <p className="text-[11px] text-muted-foreground">
          {type === "one_time" && "Fires once at the specified date and time."}
          {type === "daily"    && "Fires every day at the same time. Tap 'Done' to acknowledge each occurrence."}
          {type === "weekly"   && "Fires every week on the same day and time."}
          {type === "monthly"  && "Fires every month on the same date and time."}
        </p>
      </div>

      {/* Date / Time pickers — change based on type */}
      <div className={cn("grid gap-3", showDatePicker ? "grid-cols-2" : "grid-cols-1")}>
        {showDatePicker && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="r-date" className="text-sm font-medium">
              {type === "weekly" ? "Starting on" : type === "monthly" ? "Starting date" : "Date"}
            </Label>
            <Input
              id="r-date"
              type="date"
              required
              value={triggerDate}
              onChange={(e) => setTriggerDate(e.target.value)}
              className="h-10"
            />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-time" className="text-sm font-medium">
            {type === "daily" ? "Daily time" : type === "weekly" ? "Time each week" : "Time"}
          </Label>
          <Input
            id="r-time"
            type="time"
            required
            value={triggerTime}
            onChange={(e) => setTriggerTime(e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      {/* Active toggle */}
      <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/30 px-4 py-3">
        <div>
          <p className="text-sm font-medium">Active</p>
          <p className="text-xs text-muted-foreground">Disable to pause without deleting</p>
        </div>
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </div>

      {/* Advanced toggle */}
      <button
        type="button"
        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        onClick={() => setShowAdvanced((v) => !v)}
      >
        {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        Advanced options
      </button>

      {showAdvanced && (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-secondary/20 p-4">
          {/* "Repeat until completed" only makes sense for one_time/custom */}
          {!isRecurringType && (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Repeat until completed</p>
                <p className="text-xs text-muted-foreground">Keep reminding until you mark it done</p>
              </div>
              <Switch checked={repeatEnabled} onCheckedChange={setRepeatEnabled} />
            </div>
          )}

          {repeatEnabled && !isRecurringType && (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-interval" className="text-xs">Repeat interval</Label>
                <Select value={String(repeatIntervalMinutes)} onValueChange={(v) => setRepeatIntervalMinutes(Number(v))}>
                  <SelectTrigger id="r-interval" className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[5, 10, 15, 20, 30, 60].map((n) => (
                      <SelectItem key={n} value={String(n)}>{n} min</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-retries" className="text-xs">Max attempts</Label>
                <Select value={String(maxRetries)} onValueChange={(v) => setMaxRetries(Number(v))}>
                  <SelectTrigger id="r-retries" className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 5, 10, 20].map((n) => (
                      <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="r-snooze" className="text-xs">Default snooze</Label>
              <Select value={String(defaultSnoozeDuration)} onValueChange={(v) => setDefaultSnoozeDuration(Number(v))}>
                <SelectTrigger id="r-snooze" className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[5, 10, 15, 20, 30, 60].map((n) => (
                    <SelectItem key={n} value={String(n)}>{n} min</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="r-sound" className="text-xs">Notification sound</Label>
              <Select value={notificationSound} onValueChange={setNotificationSound}>
                <SelectTrigger id="r-sound" className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="none">Silent</SelectItem>
                  <SelectItem value="chime">Chime</SelectItem>
                  <SelectItem value="ding">Ding</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Vibration</p>
            <Switch checked={vibrationEnabled} onCheckedChange={setVibrationEnabled} />
          </div>
        </div>
      )}

      <Button type="submit" disabled={submitting} className="mt-1 h-10 font-semibold">
        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {existing ? "Save changes" : type === "daily" ? "Set daily reminder" : "Create reminder"}
      </Button>
    </form>
  );
}
