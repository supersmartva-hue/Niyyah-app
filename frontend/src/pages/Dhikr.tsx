import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { DhikrSession } from "@/types";
import React from "react";
import {
  BookOpen,
  Check,
  Droplets,
  Heart,
  Leaf,
  Loader2,
  Moon,
  MoonStar,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const PRESET_DHIKR = [
  { type: "SubhanAllah",    text: "سُبْحَانَ اللهِ",                      translation: "Glory be to Allah",                        target: 33,  icon: Sparkles  },
  { type: "Alhamdulillah", text: "الحَمْدُ لِلهِ",                        translation: "All praise is due to Allah",               target: 33,  icon: Leaf      },
  { type: "AllahuAkbar",   text: "اللهُ أَكبَر",                          translation: "Allah is the Greatest",                    target: 34,  icon: Sun       },
  { type: "Astaghfirullah",text: "أَسْتَغْفِرُ اللهَ",                   translation: "I seek forgiveness from Allah",            target: 100, icon: Droplets  },
  { type: "LaIlahaIllAllah",text: "لَا إِلٰهَ إِلَّا اللهُ",            translation: "There is no god but Allah",                target: 100, icon: MoonStar  },
  { type: "SalawatNabi",   text: "صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ",    translation: "Blessings upon the Prophet ﷺ",             target: 100, icon: Heart     },
  { type: "Bismillah",     text: "بِسْمِ اللهِ الرَّحمٰنِ الرَّحِيمِ", translation: "In the name of Allah, the Most Gracious…", target: 100, icon: BookOpen  },
  { type: "Custom",        text: "",                                        translation: "Your custom dhikr",                        target: 33,  icon: Plus      },
] as const;

interface ActiveCounter {
  session: DhikrSession;
  localCount: number;
}

export function Dhikr() {
  const [sessions, setSessions] = useState<DhikrSession[]>([]);
  const [todayStats, setTodayStats] = useState<{ totalCount: number; byType: { type: string; count: number }[] }>({ totalCount: 0, byType: [] });
  const [active, setActive] = useState<ActiveCounter | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customText, setCustomText] = useState("");
  const [customTarget, setCustomTarget] = useState("33");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [sess, rawStats] = await Promise.all([
        api.get<DhikrSession[]>(`/api/dhikr?date=${today}`),
        api.get<{ totalCount: number; byType: Record<string, number> }>("/api/dhikr/stats?days=7"),
      ]);
      setSessions(sess);
      setTodayStats({
        totalCount: rawStats.totalCount,
        byType: Object.entries(rawStats.byType).map(([type, count]) => ({ type, count })),
      });
    } catch {
      toast.error("Failed to load dhikr data");
    } finally {
      setLoading(false);
    }
  }

  async function startDhikr(type: string, text: string, target: number) {
    if (type === "Custom" && !showCustom) {
      setShowCustom(true);
      return;
    }
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = { dhikrType: type, count: 0, target, date: today };
      if (type === "Custom") payload.customText = customText;
      const session = await api.post<DhikrSession>("/api/dhikr", payload);
      setActive({ session, localCount: 0 });
      setSessions((prev) => [session, ...prev.filter((s) => s.id !== session.id)]);
      setShowCustom(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to start dhikr");
    } finally {
      setSubmitting(false);
    }
  }

  function tap() {
    if (!active) return;
    const newCount = active.localCount + 1;
    setActive((a) => a ? { ...a, localCount: newCount } : null);

    // Debounce save
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      api.patch(`/api/dhikr/${active.session.id}`, { count: newCount }).catch(() => {});
      setTodayStats((s) => ({ ...s, totalCount: s.totalCount + 1 }));
    }, 800);

    // Haptic feedback
    if (navigator.vibrate) navigator.vibrate(30);

    // Auto-complete
    if (newCount >= active.session.target) {
      toast.success(`${active.session.dhikrType} complete! ${newCount} times ✓`);
    }
  }

  function resetActive() {
    if (!active) return;
    setActive((a) => a ? { ...a, localCount: 0 } : null);
    api.patch(`/api/dhikr/${active.session.id}`, { count: 0 }).catch(() => {});
  }

  async function deleteSession(id: string) {
    try {
      await api.delete(`/api/dhikr/${id}`);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (active?.session.id === id) setActive(null);
    } catch {
      toast.error("Failed to delete session");
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const preset = active && PRESET_DHIKR.find((p) => p.type === active.session.dhikrType);
  const pct = active ? Math.min((active.localCount / active.session.target) * 100, 100) : 0;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dhikr · Tasbih</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Daily remembrance of Allah · {todayStats.totalCount} tasbih today
        </p>
      </div>

      {/* Active counter */}
      {active && (
        <div className="overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-b from-primary/8 to-primary/4 shadow-xl">
          <div className="flex flex-col items-center gap-4 px-6 py-8">
            {/* Arabic text */}
            <div className="text-center">
              <p className="text-4xl font-extrabold tracking-wide" style={{ direction: "rtl", fontFamily: "serif" }}>
                {active.session.dhikrType === "Custom"
                  ? active.session.customText
                  : PRESET_DHIKR.find((p) => p.type === active.session.dhikrType)?.text}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {PRESET_DHIKR.find((p) => p.type === active.session.dhikrType)?.translation}
              </p>
            </div>

            {/* Count display */}
            <div className="relative flex h-40 w-40 items-center justify-center">
              <svg className="absolute inset-0" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="70" fill="none" stroke="hsl(var(--secondary))" strokeWidth="8" />
                <circle
                  cx="80" cy="80" r="70" fill="none"
                  stroke="hsl(var(--primary))" strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 70}`}
                  strokeDashoffset={`${2 * Math.PI * 70 * (1 - pct / 100)}`}
                  strokeLinecap="round"
                  transform="rotate(-90 80 80)"
                  className="transition-all duration-300"
                />
              </svg>
              <div className="flex flex-col items-center">
                <span className={cn(
                  "text-5xl font-black tabular-nums transition-all duration-100",
                  active.localCount >= active.session.target && "text-primary"
                )}>
                  {active.localCount}
                </span>
                <span className="text-xs text-muted-foreground">/ {active.session.target}</span>
              </div>
            </div>

            {/* Tap button */}
            <button
              onClick={tap}
              className={cn(
                "flex h-24 w-24 items-center justify-center rounded-full shadow-lg transition-all duration-100 active:scale-95",
                active.localCount >= active.session.target
                  ? "bg-green-500 text-white shadow-green-500/30"
                  : "bg-primary text-primary-foreground shadow-primary/30 hover:bg-primary/90"
              )}
            >
              {active.localCount >= active.session.target
                ? <Check className="h-10 w-10" />
                : <Plus className="h-10 w-10" />}
            </button>
            <p className="text-xs text-muted-foreground">Tap the bead to count</p>

            {/* Controls */}
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={resetActive} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </Button>
              <Button size="sm" variant="outline" onClick={() => setActive(null)} className="gap-1.5">
                <X className="h-3.5 w-3.5" /> Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Preset dhikr grid */}
      {!active && (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-bold">Choose Dhikr</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PRESET_DHIKR.map((p) => (
              <button
                key={p.type}
                onClick={() => startDhikr(p.type, p.text, p.target)}
                disabled={submitting}
                className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card-hover"
              >
                <p.icon className="h-6 w-6 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">{p.type === "Custom" ? "Custom Dhikr" : p.type.replace(/([A-Z])/g, " $1").trim()}</p>
                  {p.text && (
                    <p className="mt-0.5 text-xs text-muted-foreground truncate" style={{ direction: "rtl" }}>
                      {p.text}
                    </p>
                  )}
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{p.target}× · {p.translation}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Custom dhikr form */}
      {showCustom && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-bold">Custom Dhikr</p>
            <button onClick={() => setShowCustom(false)}><X className="h-4 w-4 text-muted-foreground" /></button>
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Dhikr text</Label>
              <Input value={customText} onChange={(e) => setCustomText(e.target.value)} placeholder="e.g. Hasbunallah..." className="h-9" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Target count</Label>
              <Input type="number" min={1} value={customTarget} onChange={(e) => setCustomTarget(e.target.value)} className="h-9 w-32" />
            </div>
            <Button size="sm" onClick={() => startDhikr("Custom", customText, Number(customTarget))} disabled={!customText.trim() || submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Start counting"}
            </Button>
          </div>
        </div>
      )}

      {/* Today's sessions */}
      {sessions.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-3.5">
            <p className="text-sm font-bold">Today's Sessions</p>
          </div>
          <div className="flex flex-col divide-y divide-border">
            {sessions.map((s) => {
              const pctDone = Math.min((s.count / s.target) * 100, 100);
              return (
                <div key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">
                        {s.dhikrType === "Custom" ? s.customText : s.dhikrType}
                      </p>
                      {s.count >= s.target && <span className="text-xs text-green-600 font-bold">✓ Complete</span>}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pctDone}%` }} />
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground">{s.count}/{s.target}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setActive({ session: s, localCount: s.count })}
                    className="shrink-0 rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary/20"
                  >
                    Continue
                  </button>
                  <button onClick={() => deleteSession(s.id)} className="shrink-0 text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Weekly stats */}
      {todayStats.byType.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-3.5">
            <p className="text-sm font-bold">7-Day Summary · {todayStats.totalCount} total</p>
          </div>
          <div className="flex flex-col gap-2 p-4">
            {todayStats.byType.slice(0, 6).map((d) => (
              <div key={d.type} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">{d.type}</span>
                <span className="font-bold text-primary">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
