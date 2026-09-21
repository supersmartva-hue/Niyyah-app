import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { QuranLog } from "@/types";
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Library,
  Loader2,
  Save,
  Target,
  TrendingUp,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

const SURAH_NAMES = [
  "Al-Fatihah","Al-Baqarah","Ali 'Imran","An-Nisa","Al-Ma'idah","Al-An'am","Al-A'raf","Al-Anfal",
  "At-Tawbah","Yunus","Hud","Yusuf","Ar-Ra'd","Ibrahim","Al-Hijr","An-Nahl","Al-Isra","Al-Kahf",
  "Maryam","Ta Ha","Al-Anbya","Al-Hajj","Al-Mu'minun","An-Nur","Al-Furqan","Ash-Shu'ara","An-Naml",
  "Al-Qasas","Al-'Ankabut","Ar-Rum","Luqman","As-Sajdah","Al-Ahzab","Saba","Fatir","Ya Sin",
  "As-Saffat","Sad","Az-Zumar","Ghafir","Fussilat","Ash-Shura","Az-Zukhruf","Ad-Dukhan","Al-Jathiyah",
  "Al-Ahqaf","Muhammad","Al-Fath","Al-Hujurat","Qaf","Adh-Dhariyat","At-Tur","An-Najm","Al-Qamar",
  "Ar-Rahman","Al-Waqi'ah","Al-Hadid","Al-Mujadila","Al-Hashr","Al-Mumtahanah","As-Saf","Al-Jumu'ah",
  "Al-Munafiqun","At-Taghabun","At-Talaq","At-Tahrim","Al-Mulk","Al-Qalam","Al-Haqqah","Al-Ma'arij",
  "Nuh","Al-Jinn","Al-Muzzammil","Al-Muddaththir","Al-Qiyamah","Al-Insan","Al-Mursalat","An-Naba",
  "An-Nazi'at","'Abasa","At-Takwir","Al-Infitar","Al-Mutaffifin","Al-Inshiqaq","Al-Buruj","At-Tariq",
  "Al-A'la","Al-Ghashiyah","Al-Fajr","Al-Balad","Ash-Shams","Al-Layl","Ad-Duhaa","Ash-Sharh","At-Tin",
  "Al-'Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-'Adiyat","Al-Qari'ah","At-Takathur","Al-'Asr",
  "Al-Humazah","Al-Fil","Quraysh","Al-Ma'un","Al-Kawthar","Al-Kafirun","An-Nasr","Al-Masad","Al-Ikhlas",
  "Al-Falaq","An-Nas",
];

interface StatsEntry {
  date: string;
  label: string;
  pages: number;
  juz?: number | null;
  surah?: number | null;
  notes?: string | null;
}

interface LogForm {
  pages: string;
  juz: string;
  surah: string;
  ayah: string;
  notes: string;
}

const EMPTY_FORM: LogForm = { pages: "", juz: "", surah: "", ayah: "", notes: "" };

function formatDateLabel(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function Quran() {
  const [todayLog, setTodayLog] = useState<QuranLog | null>(null);
  const [rangeLogs, setRangeLogs] = useState<QuranLog[]>([]);
  const [form, setForm] = useState<LogForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"today" | "history" | "stats">("today");
  const [historyOffset, setHistoryOffset] = useState(0);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const from = new Date();
      from.setDate(from.getDate() - 30);
      const fromStr = from.toISOString().slice(0, 10);
      const [t, r] = await Promise.all([
        api.get<QuranLog | null>(`/api/quran-log?date=${today}`).catch(() => null),
        api.get<QuranLog[]>(`/api/quran-log/range?from=${fromStr}&to=${today}`),
      ]);
      if (t) {
        setTodayLog(t);
        setForm({
          pages: String(t.pages ?? ""),
          juz: t.juz != null ? String(t.juz) : "",
          surah: t.surah != null ? String(t.surah) : "",
          ayah: t.ayah != null ? String(t.ayah) : "",
          notes: t.notes ?? "",
        });
      }
      setRangeLogs(r);
    } catch {
      toast.error("Failed to load reading log");
    } finally {
      setLoading(false);
    }
  }

  async function saveLog() {
    if (!form.pages || Number(form.pages) <= 0) return toast.error("Enter pages read");
    setSaving(true);
    try {
      const payload = {
        date: today,
        pages: Number(form.pages),
        juz: form.juz ? Number(form.juz) : null,
        surah: form.surah ? Number(form.surah) : null,
        ayah: form.ayah ? Number(form.ayah) : null,
        notes: form.notes || null,
      };
      const log = await api.post<QuranLog>("/api/quran-log", payload);
      setTodayLog(log);
      toast.success("Reading logged ✓");
      loadData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const chartData: StatsEntry[] = rangeLogs
    .slice()
    .reverse()
    .map((l) => ({
      date: l.date,
      label: new Date(l.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      pages: l.pages,
      juz: l.juz,
      surah: l.surah,
    }));

  const totalPages = rangeLogs.reduce((a, l) => a + l.pages, 0);
  const avgPages = rangeLogs.length ? Math.round(totalPages / rangeLogs.length) : 0;
  const readDays = rangeLogs.length;
  const currentJuz = rangeLogs[0]?.juz;

  // pagination for history
  const PAGE_SIZE = 7;
  const historyPage = rangeLogs.slice(historyOffset, historyOffset + PAGE_SIZE);

  const tabs = [
    { id: "today" as const, label: "Today" },
    { id: "history" as const, label: "History" },
    { id: "stats" as const, label: "Statistics" },
  ];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {/* Header */}
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <BookOpen className="h-6 w-6 text-primary" /> Quran Reading
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Track your daily Quran reading progress</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Pages today",  value: todayLog?.pages ?? 0,             icon: FileText,    iconColor: "text-primary" },
          { label: "30-day total", value: totalPages,                        icon: Library,     iconColor: "text-primary" },
          { label: "Days read",    value: `${readDays}/30`,                  icon: CalendarDays,iconColor: "text-primary" },
          { label: "Current Juz",  value: currentJuz ? `Juz ${currentJuz}` : "—", icon: Bookmark, iconColor: "text-primary" },
        ].map((s) => (
          <div key={s.label} className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-card p-3.5 text-center shadow-card">
            <s.icon className={`h-5 w-5 ${s.iconColor}`} />
            <p className="text-xl font-extrabold">{s.value}</p>
            <p className="text-[10px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-border bg-secondary p-1">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              "flex flex-1 items-center justify-center rounded-lg py-2 text-xs font-semibold transition-all",
              activeTab === id ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Today tab */}
      {activeTab === "today" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-3.5">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary" />
              <p className="text-sm font-bold">Log today's reading</p>
              {todayLog && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-green-600">
                  <CheckCircle2 className="h-3 w-3" /> Logged
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-4 p-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Pages read *</Label>
                <Input
                  type="number" min={0} max={604}
                  value={form.pages}
                  onChange={(e) => setForm((f) => ({ ...f, pages: e.target.value }))}
                  placeholder="e.g. 10"
                  className="h-9"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Juz (1–30)</Label>
                <Input
                  type="number" min={1} max={30}
                  value={form.juz}
                  onChange={(e) => setForm((f) => ({ ...f, juz: e.target.value }))}
                  placeholder="e.g. 1"
                  className="h-9"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Surah (1–114)</Label>
                <div className="flex flex-col gap-1">
                  <Input
                    type="number" min={1} max={114}
                    value={form.surah}
                    onChange={(e) => setForm((f) => ({ ...f, surah: e.target.value }))}
                    placeholder="e.g. 2"
                    className="h-9"
                  />
                  {form.surah && Number(form.surah) >= 1 && Number(form.surah) <= 114 && (
                    <p className="text-[11px] text-primary font-medium">{SURAH_NAMES[Number(form.surah) - 1]}</p>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Ayah</Label>
                <Input
                  type="number" min={1}
                  value={form.ayah}
                  onChange={(e) => setForm((f) => ({ ...f, ayah: e.target.value }))}
                  placeholder="e.g. 255"
                  className="h-9"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Notes</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="What you read, reflections…"
                rows={2}
                className="resize-none text-sm"
              />
            </div>
            <Button onClick={saveLog} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {todayLog ? "Update today's log" : "Save reading log"}
            </Button>
          </div>
        </div>
      )}

      {/* History tab */}
      {activeTab === "history" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-3.5">
            <p className="text-sm font-bold">Reading History (Last 30 Days)</p>
          </div>
          {rangeLogs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <BookOpen className="h-8 w-8 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">No reading logged in the last 30 days</p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border">
              {historyPage.map((log) => (
                <div key={log.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                    {log.pages}p
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{formatDateLabel(log.date)}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {[
                        log.juz ? `Juz ${log.juz}` : null,
                        log.surah ? `${SURAH_NAMES[log.surah - 1]}` : null,
                        log.ayah ? `Ayah ${log.ayah}` : null,
                      ].filter(Boolean).join(" · ") || ""}
                    </p>
                  </div>
                  {log.notes && (
                    <p className="max-w-32 truncate text-[11px] text-muted-foreground italic">{log.notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
          {rangeLogs.length > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-border px-5 py-3">
              <Button size="sm" variant="outline" onClick={() => setHistoryOffset(Math.max(0, historyOffset - PAGE_SIZE))} disabled={historyOffset === 0} className="h-7 w-7 p-0">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-xs text-muted-foreground">
                {historyOffset + 1}–{Math.min(historyOffset + PAGE_SIZE, rangeLogs.length)} of {rangeLogs.length}
              </span>
              <Button size="sm" variant="outline" onClick={() => setHistoryOffset(historyOffset + PAGE_SIZE)} disabled={historyOffset + PAGE_SIZE >= rangeLogs.length} className="h-7 w-7 p-0">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Stats tab */}
      {activeTab === "stats" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Total pages (30d)", value: totalPages,                               icon: BookOpen,    iconColor: "text-primary" },
              { label: "Daily average",     value: `${avgPages} pages`,                      icon: TrendingUp,  iconColor: "text-primary" },
              { label: "Days read",         value: readDays,                                 icon: CheckCircle2,iconColor: "text-green-500" },
              { label: "Consistency",       value: `${Math.round((readDays / 30) * 100)}%`, icon: Target,      iconColor: "text-primary" },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
                <s.icon className={`h-6 w-6 shrink-0 ${s.iconColor}`} />
                <div>
                  <p className="text-lg font-extrabold leading-tight">{s.value}</p>
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                </div>
              </div>
            ))}
          </div>

          {chartData.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              <div className="border-b border-border px-5 py-3.5">
                <p className="text-sm font-bold">Pages Read — Last 30 Days</p>
              </div>
              <div className="p-4">
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="quranGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#516E30" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#516E30" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} interval={4} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px", fontSize: "12px" }}
                      formatter={(v) => [`${v} pages`, "Read"]}
                    />
                    <Area dataKey="pages" name="Pages" stroke="#516E30" strokeWidth={2} fill="url(#quranGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
