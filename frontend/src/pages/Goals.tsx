import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Goal, GoalCategory, GoalStatus } from "@/types";
import React from "react";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ChevronUp,
  ClipboardList,
  Leaf,
  Loader2,
  MoonStar,
  Pause,
  Plus,
  Target,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const CATEGORY_META: Record<GoalCategory, { label: string; icon: React.ElementType; color: string }> = {
  islamic:      { label: "Islamic",      icon: MoonStar,     color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400" },
  productivity: { label: "Productivity", icon: Zap,          color: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400" },
  health:       { label: "Health",       icon: Activity,     color: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400" },
  education:    { label: "Education",    icon: BookOpen,     color: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400" },
  personal:     { label: "Personal",     icon: Leaf,         color: "bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-400" },
  other:        { label: "Other",        icon: Target,       color: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300" },
};

const STATUS_COLORS: Record<GoalStatus, string> = {
  active: "text-green-600 bg-green-100 dark:bg-green-950/60",
  completed: "text-primary bg-primary/12",
  paused: "text-amber-600 bg-amber-100 dark:bg-amber-950/60",
  cancelled: "text-muted-foreground bg-secondary",
};

interface GoalForm {
  title: string;
  description: string;
  category: GoalCategory;
  targetDate: string;
  targetValue: string;
  currentValue: string;
  unit: string;
}
const EMPTY_FORM: GoalForm = {
  title: "", description: "", category: "personal",
  targetDate: "", targetValue: "", currentValue: "0", unit: "",
};

export function Goals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<GoalStatus | "all">("all");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<GoalForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [incrementing, setIncrementing] = useState<string | null>(null);

  useEffect(() => { loadGoals(); }, []);

  async function loadGoals() {
    setLoading(true);
    try {
      const data = await api.get<Goal[]>("/api/goals");
      setGoals(data);
    } catch {
      toast.error("Failed to load goals");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!form.title.trim()) return toast.error("Title is required");
    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || null,
        category: form.category,
        targetDate: form.targetDate || null,
        targetValue: form.targetValue ? Number(form.targetValue) : null,
        currentValue: Number(form.currentValue) || 0,
        unit: form.unit || null,
      };
      if (editId) {
        const updated = await api.patch<Goal>(`/api/goals/${editId}`, payload);
        setGoals((prev) => prev.map((g) => g.id === editId ? updated : g));
        toast.success("Goal updated");
      } else {
        const created = await api.post<Goal>("/api/goals", payload);
        setGoals((prev) => [created, ...prev]);
        toast.success("Goal created!");
      }
      setShowForm(false);
      setEditId(null);
      setForm(EMPTY_FORM);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  }

  async function incrementProgress(goalId: string) {
    setIncrementing(goalId);
    try {
      const updated = await api.patch<Goal>(`/api/goals/${goalId}/progress`, { amount: 1 });
      setGoals((prev) => prev.map((g) => g.id === goalId ? updated : g));
      if (updated.status === "completed") toast.success("Goal completed! 🎉");
    } catch {
      toast.error("Failed to update progress");
    } finally {
      setIncrementing(null);
    }
  }

  async function changeStatus(goalId: string, status: GoalStatus) {
    try {
      const updated = await api.patch<Goal>(`/api/goals/${goalId}`, { status });
      setGoals((prev) => prev.map((g) => g.id === goalId ? updated : g));
    } catch {
      toast.error("Failed to update status");
    }
  }

  async function deleteGoal(id: string) {
    try {
      await api.delete(`/api/goals/${id}`);
      setGoals((prev) => prev.filter((g) => g.id !== id));
      toast.success("Goal deleted");
    } catch {
      toast.error("Failed to delete goal");
    }
  }

  function openEdit(g: Goal) {
    setForm({
      title: g.title,
      description: g.description ?? "",
      category: g.category,
      targetDate: g.targetDate ? g.targetDate.slice(0, 10) : "",
      targetValue: g.targetValue != null ? String(g.targetValue) : "",
      currentValue: String(g.currentValue),
      unit: g.unit ?? "",
    });
    setEditId(g.id);
    setShowForm(true);
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const filtered = goals.filter((g) => filter === "all" || g.status === filter);
  const summaryStats = {
    active: goals.filter((g) => g.status === "active").length,
    completed: goals.filter((g) => g.status === "completed").length,
    total: goals.length,
  };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Goals</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {summaryStats.active} active · {summaryStats.completed} completed
          </p>
        </div>
        <Button size="sm" className="gap-1.5" onClick={() => { setShowForm(true); setEditId(null); setForm(EMPTY_FORM); }}>
          <Plus className="h-3.5 w-3.5" /> New Goal
        </Button>
      </div>

      {/* Summary */}
      {goals.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Active",    value: summaryStats.active,    icon: Target,        iconColor: "text-primary" },
            { label: "Completed", value: summaryStats.completed, icon: CheckCircle2,  iconColor: "text-green-500" },
            { label: "Total",     value: summaryStats.total,     icon: ClipboardList, iconColor: "text-primary" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-card p-3.5 text-center shadow-card">
              <s.icon className={cn("h-5 w-5", s.iconColor)} />
              <p className="text-xl font-extrabold">{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      {goals.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto">
          {(["all", "active", "completed", "paused"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition-all",
                filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {/* Goals list */}
      <div className="flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border bg-secondary/30 py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <Target className="h-8 w-8 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold">No goals {filter !== "all" ? `with status "${filter}"` : "yet"}</p>
              <p className="mt-1 text-xs text-muted-foreground">Goals help you make consistent, meaningful progress.</p>
            </div>
            {filter === "all" && (
              <Button size="sm" onClick={() => setShowForm(true)} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" /> Create your first goal
              </Button>
            )}
          </div>
        ) : (
          filtered.map((g) => {
            const cat = CATEGORY_META[g.category];
            const hasProgress = g.targetValue != null && g.targetValue > 0;
            const pct = hasProgress ? Math.min((g.currentValue / g.targetValue!) * 100, 100) : 0;
            const daysLeft = g.targetDate
              ? Math.ceil((new Date(g.targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : null;
            const isIncrementing = incrementing === g.id;
            return (
              <div
                key={g.id}
                className={cn(
                  "group overflow-hidden rounded-2xl border bg-card shadow-card transition-all duration-200",
                  g.status === "completed" ? "border-primary/25 bg-primary/3" :
                  g.status === "paused" ? "border-amber-200/60 dark:border-amber-800/40" :
                  "border-border hover:border-primary/20"
                )}
              >
                <div className="p-5">
                  <div className="flex items-start gap-3">
                    {/* Category badge */}
                    <div className={cn("mt-0.5 flex shrink-0 h-9 w-9 items-center justify-center rounded-xl", cat.color)}>
                      <cat.icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className={cn("text-sm font-bold", g.status === "completed" && "line-through text-muted-foreground")}>{g.title}</p>
                          {g.description && <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{g.description}</p>}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className={cn("rounded-lg px-2 py-0.5 text-[10px] font-bold capitalize", STATUS_COLORS[g.status])}>
                            {g.status}
                          </span>
                          <span className={cn("rounded-lg px-2 py-0.5 text-[10px] font-semibold", cat.color)}>
                            {cat.label}
                          </span>
                        </div>
                      </div>

                      {/* Progress */}
                      {hasProgress && (
                        <div className="mt-2.5">
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">{g.currentValue}{g.unit ? ` ${g.unit}` : ""} / {g.targetValue}{g.unit ? ` ${g.unit}` : ""}</span>
                            <span className="font-bold text-primary">{Math.round(pct)}%</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div
                              className={cn("h-full rounded-full transition-all duration-500", g.status === "completed" ? "bg-primary" : "bg-primary")}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {daysLeft != null && (
                          <span className={cn(
                            "text-[10px] font-semibold",
                            daysLeft < 0 ? "text-destructive" : daysLeft <= 7 ? "text-amber-600" : "text-muted-foreground"
                          )}>
                            {daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : daysLeft === 0 ? "Due today" : `${daysLeft}d left`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-3.5 flex items-center gap-2 border-t border-border/60 pt-3">
                    {g.status === "active" && hasProgress && (
                      <Button
                        size="sm" variant="outline"
                        onClick={() => incrementProgress(g.id)}
                        disabled={isIncrementing || g.status !== "active"}
                        className="h-7 gap-1 px-2.5 text-xs"
                      >
                        {isIncrementing ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronUp className="h-3 w-3" />}
                        Progress +1
                      </Button>
                    )}
                    {g.status === "active" && (
                      <Button size="sm" variant="outline" className="h-7 gap-1 px-2.5 text-xs" onClick={() => changeStatus(g.id, "paused")}>
                        <Pause className="h-3 w-3" /> Pause
                      </Button>
                    )}
                    {g.status === "paused" && (
                      <Button size="sm" variant="outline" className="h-7 gap-1 px-2.5 text-xs" onClick={() => changeStatus(g.id, "active")}>
                        Resume
                      </Button>
                    )}
                    {g.status !== "completed" && (
                      <Button size="sm" variant="outline" className="h-7 gap-1 px-2.5 text-xs text-green-600 hover:text-green-700" onClick={() => changeStatus(g.id, "completed")}>
                        <CheckCircle2 className="h-3 w-3" /> Mark done
                      </Button>
                    )}
                    <div className="flex-1" />
                    <button onClick={() => openEdit(g)} className="invisible h-7 rounded-lg px-2 text-xs text-muted-foreground hover:bg-secondary group-hover:visible">
                      Edit
                    </button>
                    <button onClick={() => deleteGoal(g.id)} className="invisible flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-red-100 hover:text-red-600 group-hover:visible dark:hover:bg-red-950/40">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-md overflow-y-auto rounded-t-3xl border border-border bg-card p-6 shadow-2xl sm:max-h-[90vh] sm:rounded-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-bold">{editId ? "Edit goal" : "New goal"}</h3>
              <button onClick={() => { setShowForm(false); setEditId(null); }} className="rounded-lg p-1 hover:bg-secondary">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Title *</Label>
                <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Complete Quran this year" className="h-9" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Optional description…" rows={2} className="resize-none text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v as GoalCategory }))}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(Object.keys(CATEGORY_META) as GoalCategory[]).map((k) => (
                        <SelectItem key={k} value={k}>{CATEGORY_META[k].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Target date</Label>
                  <Input type="date" value={form.targetDate} onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))} className="h-9" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Target value</Label>
                  <Input type="number" min={0} value={form.targetValue} onChange={(e) => setForm((f) => ({ ...f, targetValue: e.target.value }))} placeholder="e.g. 30" className="h-9" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Current value</Label>
                  <Input type="number" min={0} value={form.currentValue} onChange={(e) => setForm((f) => ({ ...f, currentValue: e.target.value }))} placeholder="0" className="h-9" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Unit</Label>
                  <Input value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} placeholder="juz, pages…" className="h-9" />
                </div>
              </div>
              <Button onClick={handleSubmit} disabled={submitting} className="mt-1">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editId ? "Save changes" : "Create goal"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
