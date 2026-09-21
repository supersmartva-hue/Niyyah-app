import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Habit, HabitEntry, HabitFrequency, HabitStat } from "@/types";
import {
  CheckCircle2,
  Circle,
  Edit2,
  Flame,
  Loader2,
  Plus,
  Target,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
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

const ICONS = ["🎯", "📖", "🏃", "💧", "🧘", "🌱", "⭐", "🔥", "💪", "😴", "🥗", "🎨", "📝", "🙏", "📿"];
const COLORS = ["#516E30", "#f59e0b", "#0ea5e9", "#8b5cf6", "#ec4899", "#10b981", "#f97316", "#6366f1"];
const FREQ_LABELS: Record<HabitFrequency, string> = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" };

interface HabitForm {
  title: string;
  description: string;
  icon: string;
  color: string;
  frequency: HabitFrequency;
  targetCount: number;
  unit: string;
}

const EMPTY_FORM: HabitForm = {
  title: "", description: "", icon: "🎯", color: "#516E30",
  frequency: "daily", targetCount: 1, unit: "",
};

function StreakDots({ count, target }: { count: number; target: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: Math.min(target, 10) }).map((_, i) => (
        <div
          key={i}
          className={cn("h-1.5 w-1.5 rounded-full", i < count ? "bg-primary" : "bg-secondary")}
        />
      ))}
    </div>
  );
}

export function Habits() {
  const [habits, setHabits] = useState<(Habit & { entries?: HabitEntry[] })[]>([]);
  const [stats, setStats] = useState<HabitStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<HabitForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"today" | "stats">("today");
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [h, s] = await Promise.all([
        api.get<(Habit & { entries?: HabitEntry[] })[]>("/api/habits"),
        api.get<HabitStat[]>("/api/habits/stats/overview?days=30"),
      ]);
      setHabits(h);
      setStats(s);
    } catch (e) {
      toast.error("Failed to load habits");
    } finally {
      setLoading(false);
    }
  }

  async function toggleHabit(habitId: string, currentCount: number, target: number) {
    setToggling(habitId);
    try {
      await api.post(`/api/habits/${habitId}/entries`, {
        date: today,
        count: currentCount >= target ? 0 : currentCount + 1,
        toggle: currentCount >= target,
      });
      await loadData();
    } catch {
      toast.error("Failed to update habit");
    } finally {
      setToggling(null);
    }
  }

  async function handleSubmit() {
    if (!form.title.trim()) return toast.error("Title is required");
    setSubmitting(true);
    try {
      if (editId) {
        await api.patch(`/api/habits/${editId}`, form);
        toast.success("Habit updated");
      } else {
        await api.post("/api/habits", form);
        toast.success("Habit created!");
      }
      setShowForm(false);
      setEditId(null);
      setForm(EMPTY_FORM);
      loadData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save habit");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteHabit(id: string) {
    try {
      await api.delete(`/api/habits/${id}`);
      setHabits((prev) => prev.filter((h) => h.id !== id));
      toast.success("Habit removed");
    } catch {
      toast.error("Failed to delete habit");
    }
  }

  function openEdit(h: Habit) {
    setForm({
      title: h.title,
      description: h.description ?? "",
      icon: h.icon,
      color: h.color,
      frequency: h.frequency,
      targetCount: h.targetCount,
      unit: h.unit ?? "",
    });
    setEditId(h.id);
    setShowForm(true);
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Loading habits…</p>
        </div>
      </div>
    );
  }

  const completedToday = habits.filter((h) => {
    const todayEntry = h.entries?.find((e) => e.date.slice(0, 10) === today);
    return todayEntry && todayEntry.count >= h.targetCount;
  }).length;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Habits</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Build consistent daily routines · {completedToday}/{habits.length} done today
          </p>
        </div>
        <Button
          size="sm"
          className="gap-1.5"
          onClick={() => { setShowForm(true); setEditId(null); setForm(EMPTY_FORM); }}
        >
          <Plus className="h-3.5 w-3.5" />
          New Habit
        </Button>
      </div>

      {/* Quick progress */}
      {habits.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Today", value: `${completedToday}/${habits.length}`, icon: CheckCircle2, iconColor: "text-green-500" },
            {
              label: "Best streak",
              value: stats.length ? `${Math.max(...stats.map((s) => s.streak))} days` : "—",
              icon: Flame, iconColor: "text-amber-500",
            },
            {
              label: "Avg completion",
              value: stats.length ? `${Math.round(stats.reduce((a, s) => a + s.rate, 0) / stats.length)}%` : "—",
              icon: TrendingUp, iconColor: "text-primary",
            },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-card p-3.5 text-center shadow-card">
              <s.icon className={cn("h-5 w-5", s.iconColor)} />
              <p className="text-xl font-extrabold">{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      {habits.length > 0 && (
        <div className="flex gap-1 rounded-xl border border-border bg-secondary p-1">
          {(["today", "stats"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold capitalize transition-all",
                activeTab === tab ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab === "today" ? "Today" : "Statistics"}
            </button>
          ))}
        </div>
      )}

      {/* Today view */}
      {activeTab === "today" && (
        <div className="flex flex-col gap-3">
          {habits.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border bg-secondary/30 py-14 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <Target className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold">No habits yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Create your first habit to start building consistency.</p>
              </div>
              <Button size="sm" onClick={() => setShowForm(true)} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" /> Create habit
              </Button>
            </div>
          ) : (
            habits.map((h) => {
              const todayEntry = h.entries?.find((e) => e.date.slice(0, 10) === today);
              const count = todayEntry?.count ?? 0;
              const done = count >= h.targetCount;
              const stat = stats.find((s) => s.id === h.id);
              const isToggling = toggling === h.id;
              return (
                <div
                  key={h.id}
                  className={cn(
                    "group flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-card transition-all duration-200",
                    done ? "border-primary/30 bg-primary/4" : "border-border hover:border-primary/20"
                  )}
                >
                  {/* Icon */}
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl"
                    style={{ backgroundColor: h.color + "20" }}
                  >
                    {h.icon}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={cn("text-sm font-bold", done && "line-through text-muted-foreground")}>{h.title}</p>
                      {stat && stat.streak > 0 && (
                        <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                          <Flame className="h-3 w-3" /> {stat.streak}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {FREQ_LABELS[h.frequency]} · {count}/{h.targetCount}{h.unit ? ` ${h.unit}` : ""}
                    </p>
                    <div className="mt-1.5">
                      <StreakDots count={count} target={h.targetCount} />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEdit(h)}
                      className="invisible flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition-all hover:bg-secondary group-hover:visible group-hover:opacity-100"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteHabit(h.id)}
                      className="invisible flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition-all hover:bg-red-100 hover:text-red-600 group-hover:visible group-hover:opacity-100 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => toggleHabit(h.id, count, h.targetCount)}
                      disabled={isToggling}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200",
                        done
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 hover:bg-primary/80"
                          : "border border-border bg-secondary hover:border-primary/40 hover:bg-primary/8"
                      )}
                    >
                      {isToggling ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : done ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Stats view */}
      {activeTab === "stats" && stats.length > 0 && (
        <div className="flex flex-col gap-4">
          {/* Bar chart */}
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            <div className="border-b border-border px-5 py-3.5">
              <p className="text-sm font-bold">30-Day Completion Rate</p>
            </div>
            <div className="p-4">
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={stats} barSize={20}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="title" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [`${val}%`, "Completion"]}
                    contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px", fontSize: "12px" }}
                  />
                  <Bar dataKey="rate" name="Completion %" radius={[4, 4, 0, 0]}>
                    {stats.map((s, i) => <Cell key={i} fill={s.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Habit detail rows */}
          {stats.map((s) => (
            <div key={s.id} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-card">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl" style={{ backgroundColor: s.color + "20" }}>
                {s.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{s.title}</p>
                  <span className="text-sm font-extrabold text-primary">{Math.round(s.rate)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${s.rate}%`, backgroundColor: s.color }} />
                </div>
                <div className="mt-1 flex items-center gap-3 text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-0.5"><Flame className="h-3 w-3 text-amber-500" /> {s.streak} day streak</span>
                  <span className="flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3 text-green-500" /> {s.completedDays}/{s.targetDays} days</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-md rounded-t-3xl border border-border bg-card p-6 shadow-2xl sm:rounded-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-bold">{editId ? "Edit habit" : "New habit"}</h3>
              <button onClick={() => { setShowForm(false); setEditId(null); }} className="rounded-lg p-1 hover:bg-secondary">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Title *</Label>
                <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Read Quran" className="h-9" />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Description</Label>
                <Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Optional description" className="h-9" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Frequency</Label>
                  <Select value={form.frequency} onValueChange={(v) => setForm((f) => ({ ...f, frequency: v as HabitFrequency }))}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Target count</Label>
                  <Input
                    type="number" min={1} max={100}
                    value={form.targetCount}
                    onChange={(e) => setForm((f) => ({ ...f, targetCount: Number(e.target.value) }))}
                    className="h-9"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Unit (optional)</Label>
                <Input value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} placeholder="e.g. pages, minutes, times" className="h-9" />
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-xs">Icon</Label>
                <div className="flex flex-wrap gap-1.5">
                  {ICONS.map((icon) => (
                    <button
                      key={icon}
                      onClick={() => setForm((f) => ({ ...f, icon }))}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-lg text-lg transition-all",
                        form.icon === icon ? "bg-primary/20 ring-2 ring-primary" : "bg-secondary hover:bg-secondary/80"
                      )}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-xs">Color</Label>
                <div className="flex gap-2">
                  {COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => setForm((f) => ({ ...f, color }))}
                      className={cn("h-7 w-7 rounded-full transition-all", form.color === color && "ring-2 ring-offset-2 ring-foreground")}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <Button onClick={handleSubmit} disabled={submitting} className="mt-1">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editId ? "Save changes" : "Create habit"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
