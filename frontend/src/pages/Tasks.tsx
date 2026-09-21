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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Category, Task, TaskPriority } from "@/types";
import {
  Archive,
  Bell,
  BellOff,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Ellipsis,
  Loader2,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";

const PRIORITY_STRIPE: Record<TaskPriority, string> = {
  high:   "border-l-red-500",
  medium: "border-l-amber-400",
  low:    "border-l-stone-300 dark:border-l-stone-600",
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  high:   "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800",
  medium: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800",
  low:    "bg-secondary text-muted-foreground border-border",
};

const STATUS_BADGE_CLASS: Record<Task["status"], string> = {
  pending:     "bg-secondary text-muted-foreground border-border",
  in_progress: "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-400 dark:border-sky-800",
  completed:   "bg-green-100 text-green-700 border-green-200 dark:bg-green-950/60 dark:text-green-400 dark:border-green-800",
  overdue:     "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800",
  archived:    "bg-secondary text-muted-foreground border-border",
};

const STATUS_LABELS: Record<Task["status"], string> = {
  pending:     "Pending",
  in_progress: "In Progress",
  completed:   "Completed",
  overdue:     "Overdue",
  archived:    "Archived",
};

function isToday(dateStr: string) {
  return new Date(dateStr).toDateString() === new Date().toDateString();
}

function formatDueDate(dateStr: string) {
  const d = new Date(dateStr);
  if (isToday(dateStr)) return "Today";
  const diff = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${Math.abs(diff)}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const REMIND_OPTIONS = [
  { value: "", label: "Default reminder" },
  { value: "-1", label: "No reminder" },
  { value: "0", label: "At due time" },
  { value: "5", label: "5 min before" },
  { value: "10", label: "10 min before" },
  { value: "15", label: "15 min before" },
  { value: "30", label: "30 min before" },
  { value: "60", label: "1 hour before" },
  { value: "120", label: "2 hours before" },
  { value: "1440", label: "1 day before" },
];

type StatusFilter = "all" | Task["status"];

export function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteTask, setDeleteTask] = useState<Task | null>(null);
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const completedNotificationTask = useRef<string | null>(null);

  async function loadTasks() {
    const params = new URLSearchParams({ sort: "smart" });
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    if (priorityFilter !== "all") params.set("priority", priorityFilter);
    setLoading(true);
    try {
      const data = await api.get<Task[]>(`/api/tasks?${params}`);
      setTasks(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    api.get<Category[]>("/api/categories").then(setCategories).catch((e) => toast.error(e.message));
  }, []);

  useEffect(() => {
    loadTasks();
  }, [statusFilter, categoryFilter, priorityFilter]);

  useEffect(() => {
    const taskId = searchParams.get("completeTask");
    if (!taskId || completedNotificationTask.current === taskId) return;
    completedNotificationTask.current = taskId;

    api.post(`/api/tasks/${taskId}/complete`)
      .then(async () => {
        setSearchParams((current) => {
          current.delete("completeTask");
          return current;
        }, { replace: true });
        await loadTasks();
        toast.success("Task marked completed");
      })
      .catch((err) => {
        completedNotificationTask.current = null;
        toast.error(err instanceof Error ? err.message : "Could not complete task");
      });
  }, [searchParams, setSearchParams]);

  // Client-side search filter
  const filteredTasks = useMemo(() => {
    if (!search.trim()) return tasks;
    const q = search.toLowerCase().trim();
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.category?.name.toLowerCase().includes(q)
    );
  }, [tasks, search]);

  async function handleAction(task: Task, action: "complete" | "archive" | "restore" | "duplicate") {
    try {
      await api.post(`/api/tasks/${task.id}/${action}`);
      await loadTasks();
      toast.success(
        action === "complete" ? "Marked complete ✓" :
        action === "archive" ? "Task archived" :
        action === "restore" ? "Task restored" : "Task duplicated"
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    }
  }

  async function handleDelete(task: Task, deleteReminders = true) {
    try {
      await api.delete(`/api/tasks/${task.id}`, { deleteReminders });
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setDeleteTask(null);
      toast.success("Task deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleDeleteAll() {
    setDeletingAll(true);
    try {
      const query = statusFilter === "all" ? "" : `?status=${statusFilter}`;
      const result = await api.delete<{ deleted: number }>(`/api/tasks${query}`);
      setDeleteAllOpen(false);
      setTasks([]);
      await loadTasks();
      toast.success(`${result.deleted} task${result.deleted === 1 ? "" : "s"} deleted`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete tasks");
    } finally {
      setDeletingAll(false);
    }
  }

  function openCreate() {
    setEditingTask(null);
    setDialogOpen(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setDialogOpen(true);
  }

  const stats = {
    total: tasks.filter((t) => t.status !== "archived").length,
    overdue: tasks.filter((t) => t.status === "overdue").length,
    today: tasks.filter(
      (t) =>
        t.status !== "completed" &&
        t.status !== "archived" &&
        t.dueDate &&
        new Date(t.dueDate).toDateString() === new Date().toDateString()
    ).length,
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Tasks</h2>
          <p className="text-xs text-muted-foreground mt-1">
            <span className="font-medium text-foreground">{stats.total}</span> active ·{" "}
            <span className={cn("font-medium", stats.today > 0 ? "text-amber-600 dark:text-amber-400" : "text-foreground")}>
              {stats.today} due today
            </span>
            {stats.overdue > 0 && (
              <span className="ml-1 font-bold text-red-500">· {stats.overdue} overdue</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={loadTasks}
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) setEditingTask(null);
            }}
          >
            <DialogTrigger asChild>
              <Button onClick={openCreate} className="shadow-primary-glow">
                <Plus className="h-4 w-4 mr-1" />
                New Task
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-lg">
                  {editingTask ? "Edit Task" : "Create Task"}
                </DialogTitle>
              </DialogHeader>
              <TaskForm
                categories={categories}
                task={editingTask}
                onSaved={() => {
                  setDialogOpen(false);
                  loadTasks();
                }}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col gap-2">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks…"
            className="pl-9 h-10"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter row */}
        <div className="flex flex-wrap gap-2">
          {/* Status filter chips */}
          <div className="flex flex-wrap gap-1.5">
            {(["all", "pending", "in_progress", "overdue", "completed", "archived"] as const).map(
              (s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150 ${
                    statusFilter === s
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {s === "all" ? "All" : STATUS_LABELS[s]}
                </button>
              )
            )}
          </div>

          {/* Priority and Category dropdowns */}
          <div className="flex gap-2 ml-auto">
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="h-8 w-32 text-xs">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                <SelectItem value="high">🔴 High</SelectItem>
                <SelectItem value="medium">🟡 Medium</SelectItem>
                <SelectItem value="low">⚪ Low</SelectItem>
              </SelectContent>
            </Select>
            {categories.length > 0 && (
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </div>

      {tasks.length > 0 && (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/70 dark:hover:text-red-300"
            onClick={() => setDeleteAllOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete All {statusFilter === "all" ? "" : STATUS_LABELS[statusFilter]}
          </Button>
        </div>
      )}

      <Dialog open={deleteAllOpen} onOpenChange={setDeleteAllOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Delete all {statusFilter === "all" ? "tasks" : `${STATUS_LABELS[statusFilter].toLowerCase()} tasks`}?
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This permanently deletes the tasks in this section and their associated reminders. This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeleteAllOpen(false)} disabled={deletingAll}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteAll} disabled={deletingAll}>
              {deletingAll && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              {deletingAll ? "Deleting…" : "Delete All"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Search result count */}
      {search && !loading && (
        <p className="text-xs text-muted-foreground -mt-2">
          {filteredTasks.length} result{filteredTasks.length !== 1 ? "s" : ""} for "{search}"
        </p>
      )}

      {/* Task list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading tasks…</p>
          </div>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
            <CheckCircle2 className="h-8 w-8 text-muted-foreground/40" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            {search ? "No tasks match your search" : "No tasks here yet"}
          </p>
          {!search && (
            <Button variant="outline" size="sm" onClick={openCreate}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Create your first task
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={openEdit}
              onAction={handleAction}
              onDelete={(task) => setDeleteTask(task)}
            />
          ))}
        </div>
      )}

      <Dialog open={!!deleteTask} onOpenChange={(open) => !open && setDeleteTask(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {deleteTask?.title}?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This task has {deleteTask?.reminderCount ?? 0} associated reminder{deleteTask?.reminderCount === 1 ? "" : "s"}.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Button variant="destructive" onClick={() => deleteTask && handleDelete(deleteTask, false)}>
              Delete task only
            </Button>
            <Button variant="outline" className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/50" onClick={() => deleteTask && handleDelete(deleteTask, true)}>
              Delete task + associated reminders
            </Button>
            <Button variant="ghost" onClick={() => setDeleteTask(null)}>Cancel</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TaskCard({
  task,
  onEdit,
  onAction,
  onDelete,
}: {
  task: Task;
  onEdit: (t: Task) => void;
  onAction: (t: Task, action: "complete" | "archive" | "restore" | "duplicate") => void;
  onDelete: (t: Task) => void;
}) {
  const isDone     = task.status === "completed" || task.status === "archived";
  const isOverdue  = task.status === "overdue";
  const isDueToday = task.dueDate ? isToday(task.dueDate) : false;

  return (
    <div
      className={cn(
        "group relative flex items-start gap-3.5 overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-200 hover:shadow-card-hover hover:-translate-y-px",
        "border-l-[3px]",
        PRIORITY_STRIPE[task.priority],
        isDone && "opacity-60",
        isOverdue && "bg-red-50/40 dark:bg-red-950/10"
      )}
    >
      {/* Complete toggle */}
      <button
        onClick={() => !isDone && onAction(task, "complete")}
        disabled={isDone}
        className={cn(
          "mt-0.5 shrink-0 transition-all duration-200",
          isDone ? "cursor-default" : "text-muted-foreground/50 hover:text-green-500 hover:scale-110 active:scale-95"
        )}
        title={isDone ? undefined : "Mark complete"}
      >
        {task.status === "completed" ? (
          <CheckCircle2 className="h-5 w-5 text-green-500" />
        ) : (
          <Circle className="h-5 w-5" />
        )}
      </button>

      {/* Content */}
      <div
        className="flex min-w-0 flex-1 flex-col gap-2"
        onClick={() => onEdit(task)}
        style={{ cursor: "pointer" }}
      >
        {/* Title + status */}
        <div className="flex flex-wrap items-start gap-2">
          <span
            className={cn(
              "flex-1 text-sm font-semibold leading-snug",
              task.status === "completed" ? "line-through text-muted-foreground" : ""
            )}
          >
            {task.title}
          </span>

          {/* Status badge (not pending = show badge) */}
          {task.status !== "pending" && (
            <span className={cn("inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold", STATUS_BADGE_CLASS[task.status])}>
              {STATUS_LABELS[task.status]}
            </span>
          )}
        </div>

        {/* Description */}
        {task.description && (
          <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
            {task.description}
          </p>
        )}

        {/* Meta chips row */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {/* Priority */}
          <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold", PRIORITY_BADGE[task.priority])}>
            {task.priority === "high" ? "🔴" : task.priority === "medium" ? "🟡" : "⚪"}
            {task.priority}
          </span>

          {/* Category */}
          {task.category && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              <Tag className="h-2.5 w-2.5" />
              {task.category.name}
            </span>
          )}

          {/* Due date */}
          {task.dueDate && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                isOverdue
                  ? "border-red-200 bg-red-100 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-400"
                  : isDueToday
                  ? "border-amber-200 bg-amber-100 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-400"
                  : "border-border bg-secondary text-muted-foreground"
              )}
            >
              <Clock className="h-2.5 w-2.5" />
              {formatDueDate(task.dueDate)}
              {task.dueTime ? ` · ${task.dueTime}` : ""}
            </span>
          )}

          {/* Duration */}
          {task.estimatedDuration && (
            <span className="text-[10px] font-medium text-muted-foreground">
              ~{task.estimatedDuration}m
            </span>
          )}
        </div>
      </div>

      {/* Actions menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
          >
            <Ellipsis className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
            Actions
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onEdit(task)}>Edit task</DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAction(task, "duplicate")}>
            <Copy className="mr-2 h-3.5 w-3.5" />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {task.status !== "completed" && task.status !== "archived" && (
            <DropdownMenuItem onClick={() => onAction(task, "complete")}>
              <CheckCircle2 className="mr-2 h-3.5 w-3.5 text-green-500" />
              Mark complete
            </DropdownMenuItem>
          )}
          {task.status !== "archived" ? (
            <DropdownMenuItem onClick={() => onAction(task, "archive")}>
              <Archive className="mr-2 h-3.5 w-3.5" />
              Archive
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => onAction(task, "restore")}>
              <RotateCcw className="mr-2 h-3.5 w-3.5" />
              Restore
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => onDelete(task)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="mr-2 h-3.5 w-3.5" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** Convert an ISO string to local HH:MM for <input type="time">. */
function isoToLocalTime(isoStr: string): string {
  const d = new Date(isoStr);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function TaskForm({
  categories,
  task,
  onSaved,
}: {
  categories: Category[];
  task: Task | null;
  onSaved: () => void;
}) {
  const existingReminder = task?.reminders?.[0];

  // Derive initial reminder type from existing data
  const initialReminderType: "none" | "one_time" | "daily" =
    task?.reminderBeforeMinutes === -1
      ? "none"
      : existingReminder?.type === "daily"
      ? "daily"
      : "one_time";

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [categoryId, setCategoryId] = useState(task?.categoryId ?? "");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "medium");
  const [dueDate, setDueDate] = useState(task?.dueDate?.slice(0, 10) ?? "");
  const [dueTime, setDueTime] = useState(task?.dueTime ?? "");
  const [estimatedDuration, setEstimatedDuration] = useState(
    task?.estimatedDuration?.toString() ?? ""
  );
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [reminderType, setReminderType] = useState<"none" | "one_time" | "daily">(initialReminderType);
  const [reminderBeforeMinutes, setReminderBeforeMinutes] = useState("");
  const [dailyReminderTime, setDailyReminderTime] = useState<string>(
    existingReminder?.type === "daily" && existingReminder.triggerAt
      ? isoToLocalTime(existingReminder.triggerAt)
      : "07:00"
  );
  const [newCategoryName, setNewCategoryName] = useState("");
  const [localCategories, setLocalCategories] = useState(categories);
  const [submitting, setSubmitting] = useState(false);

  async function addCategory() {
    if (!newCategoryName.trim()) return;
    try {
      const created = await api.post<Category>("/api/categories", { name: newCategoryName.trim() });
      setLocalCategories((prev) => [...prev, created]);
      setCategoryId(created.id);
      setNewCategoryName("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create category");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    const payload: Record<string, unknown> = {
      title,
      description: description || undefined,
      categoryId: categoryId || undefined,
      priority,
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      estimatedDuration: estimatedDuration ? Number(estimatedDuration) : undefined,
      notes: notes || undefined,
      reminderType,
    };

    if (reminderType === "one_time" && reminderBeforeMinutes !== "") {
      payload.reminderBeforeMinutes = Number(reminderBeforeMinutes);
    }
    if (reminderType === "daily") {
      payload.dailyReminderTime = dailyReminderTime;
    }

    try {
      if (task) {
        await api.patch(`/api/tasks/${task.id}`, payload);
        toast.success("Task updated");
      } else {
        await api.post("/api/tasks", payload);
        toast.success("Task created ✓");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save task");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
      {/* Title */}
      <div className="space-y-1.5">
        <Label htmlFor="t-title" className="text-sm font-medium">
          Task title <span className="text-destructive">*</span>
        </Label>
        <Input
          id="t-title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
          className="h-10"
          autoFocus
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label htmlFor="t-description" className="text-sm font-medium">
          Description
        </Label>
        <Textarea
          id="t-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add a description (optional)"
          className="min-h-[72px] resize-none"
        />
      </div>

      {/* Priority + Category */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Priority</Label>
          <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
            <SelectTrigger className="h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">⚪ Low</SelectItem>
              <SelectItem value="medium">🟡 Medium</SelectItem>
              <SelectItem value="high">🔴 High</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Category</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="h-10">
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">None</SelectItem>
              {localCategories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* New category */}
      <div className="flex gap-2">
        <Input
          placeholder="+ New category name"
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          className="h-9 text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCategory();
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={addCategory} className="h-9 shrink-0">
          Add
        </Button>
      </div>

      {/* Due date + time */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="t-due-date" className="text-sm font-medium">Due date</Label>
          <Input
            id="t-due-date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="t-due-time" className="text-sm font-medium">Due time</Label>
          <Input
            id="t-due-time"
            type="time"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      {/* Reminder section */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-3">
        <Label className="flex items-center gap-1.5 text-sm font-medium text-primary">
          <Bell className="h-3.5 w-3.5" />
          Reminder
        </Label>

        {/* Type selector */}
        <div className="grid grid-cols-3 gap-1.5">
          {(["none", "one_time", "daily"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setReminderType(t)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg border py-2 px-2 text-center text-[11px] font-semibold transition-all duration-150",
                reminderType === t
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {t === "none"     && <BellOff className="h-3 w-3 shrink-0" />}
              {t === "one_time" && <Bell    className="h-3 w-3 shrink-0" />}
              {t === "daily"    && <Repeat  className="h-3 w-3 shrink-0" />}
              <span>{t === "none" ? "None" : t === "one_time" ? "One-Time" : "Daily"}</span>
            </button>
          ))}
        </div>

        {/* One-time offset — only useful if there's a due date */}
        {reminderType === "one_time" && (
          dueDate ? (
            <Select value={reminderBeforeMinutes} onValueChange={setReminderBeforeMinutes}>
              <SelectTrigger className="h-9 bg-background">
                <SelectValue placeholder="Use global default" />
              </SelectTrigger>
              <SelectContent>
                {REMIND_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.value === "-1" ? (
                      <span className="flex items-center gap-1.5">
                        <BellOff className="h-3.5 w-3.5" /> {opt.label}
                      </span>
                    ) : opt.value === "" ? (
                      <span className="flex items-center gap-1.5">
                        <Bell className="h-3.5 w-3.5" /> {opt.label}
                      </span>
                    ) : (
                      opt.label
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              Set a due date above to configure a one-time reminder.
            </p>
          )
        )}

        {/* Daily time picker */}
        {reminderType === "daily" && (
          <div className="flex items-center gap-2">
            <Input
              id="t-daily-time"
              type="time"
              required
              value={dailyReminderTime}
              onChange={(e) => setDailyReminderTime(e.target.value)}
              className="h-9 bg-background flex-1"
            />
            <p className="text-[11px] text-muted-foreground whitespace-nowrap">every day</p>
          </div>
        )}
      </div>

      {/* Duration */}
      <div className="space-y-1.5">
        <Label htmlFor="t-duration" className="text-sm font-medium">
          Estimated duration (minutes)
        </Label>
        <Input
          id="t-duration"
          type="number"
          min={1}
          max={480}
          value={estimatedDuration}
          onChange={(e) => setEstimatedDuration(e.target.value)}
          placeholder="e.g. 30"
          className="h-10"
        />
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        <Label htmlFor="t-notes" className="text-sm font-medium">Notes</Label>
        <Textarea
          id="t-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Private notes (optional)"
          className="min-h-[56px] resize-none"
        />
      </div>

      <Button type="submit" disabled={submitting} className="mt-1 h-11 font-semibold shadow-primary-glow">
        {submitting ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving…
          </span>
        ) : task ? (
          "Save changes"
        ) : (
          "Create task"
        )}
      </Button>
    </form>
  );
}
