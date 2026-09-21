import { NiyyahLogo } from "@/components/NiyyahLogo";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gift,
  Leaf,
  MonitorSmartphone,
  MoonStar,
  PenLine,
  Repeat2,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Target,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

/* ─── Islamic geometric background pattern ──────────────────────────────── */
function IslamicPattern({ className }: { className?: string }) {
  return (
    <svg className={cn("pointer-events-none select-none", className)} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <pattern id="islamic-geo" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="0.55">
            <polygon points="40,6 47,29 70,23 54,40 70,57 47,51 40,74 33,51 10,57 26,40 10,23 33,29" />
            <polygon points="40,20 52,26 58,38 52,50 40,56 28,50 22,38 28,26" />
            <circle cx="0"  cy="0"  r="7" /><circle cx="80" cy="0"  r="7" />
            <circle cx="0"  cy="80" r="7" /><circle cx="80" cy="80" r="7" />
            <circle cx="40" cy="0"  r="4" /><circle cx="40" cy="80" r="4" />
            <circle cx="0"  cy="40" r="4" /><circle cx="80" cy="40" r="4" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#islamic-geo)" />
    </svg>
  );
}

function GradientBlob({ className, color = "primary" }: { className?: string; color?: "primary" | "accent" | "amber" }) {
  const colors = { primary: "bg-primary/18", accent: "bg-accent/14", amber: "bg-amber-400/12" };
  return <div className={cn("pointer-events-none absolute rounded-full blur-[80px]", colors[color], className)} />;
}

const FEATURES = [
  { icon: ClipboardCheck, title: "Smart Task Management", desc: "Create tasks with priorities, categories, and due dates. Auto-reminders fire at exactly the right time.", iconBg: "bg-primary/10", iconColor: "text-primary", num: "01" },
  { icon: MoonStar, title: "5 Daily Prayer Times", desc: "Accurate Salaat times for any city, 7 calculation methods, automatic location detection.", iconBg: "bg-secondary", iconColor: "text-primary", num: "02" },
  { icon: Bell, title: "Push Notifications", desc: "Real-time push notifications with Done, Snooze 10m, and Snooze 30m actions.", iconBg: "bg-amber-100 dark:bg-amber-950/60", iconColor: "text-amber-600 dark:text-amber-400", num: "03" },
  { icon: Repeat2, title: "Repeat Until Done", desc: "Task reminders auto-repeat at your chosen interval. Nothing slips through the cracks.", iconBg: "bg-rose-100 dark:bg-rose-950/60", iconColor: "text-rose-600 dark:text-rose-400", num: "04" },
  { icon: MonitorSmartphone, title: "Works Everywhere", desc: "Installable PWA for desktop, tablet, and mobile. Add to home screen — works like a native app.", iconBg: "bg-sky-100 dark:bg-sky-950/60", iconColor: "text-sky-600 dark:text-sky-400", num: "05" },
  { icon: ShieldCheck, title: "Private & Secure", desc: "Firebase authentication protects your account. Your data is yours — no ads, no tracking.", iconBg: "bg-primary/10", iconColor: "text-primary", num: "06" },
];

const STEPS = [
  { n: "1", title: "Set Up in 60 Seconds", desc: "Enter your city. Niyyah fetches your prayer times and configures smart defaults automatically.", icon: Settings2 },
  { n: "2", title: "Add Your Tasks", desc: "Create tasks with priorities, categories, and due dates. Choose reminder timing from 5 minutes to 1 day.", icon: PenLine },
  { n: "3", title: "Stay on Track", desc: "Receive push notifications for tasks and prayers. Snooze, dismiss, or complete from the notification.", icon: Target },
];

const PRAYER_TIMES = [
  { name: "Fajr",    icon: "🌅", time: "4:52",  past: true,  next: false },
  { name: "Dhuhr",   icon: "☀️",  time: "12:15", past: true,  next: false },
  { name: "Asr",     icon: "🌤️",  time: "3:48",  past: false, next: true  },
  { name: "Maghrib", icon: "🌇", time: "6:30",  past: false, next: false },
  { name: "Isha",    icon: "🌙", time: "8:10",  past: false, next: false },
];

const ISLAMIC_QUOTES = [
  {
    arabic: "إِنَّ مَعَ الْعُسْرِ يُسْرًا",
    text: "Indeed, with every hardship comes ease.",
    source: "Quran 94:6",
    icon: BookOpen,
  },
  {
    arabic: "خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ",
    text: "The best of people are those most beneficial to others.",
    source: "Prophet Muhammad ﷺ",
    icon: Leaf,
  },
  {
    arabic: "أَحَبُّ الْأَعْمَالِ إِلَى اللهِ أَدْوَمُهَا وَإِنْ قَلَّ",
    text: "The most beloved deeds to Allah are the most consistent ones, even if they are small.",
    source: "Sahih Bukhari",
    icon: Sparkles,
  },
];

function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setInView(true); }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

function Navbar({ scrolled }: { scrolled: boolean }) {
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-all duration-300", scrolled ? "border-b border-border bg-background/90 shadow-warm-sm backdrop-blur-xl" : "bg-transparent")}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2.5">
          <NiyyahLogo size="sm" />
          <span className="text-base font-extrabold tracking-tight">Niyyah</span>
        </div>
        <nav className="hidden items-center gap-6 md:flex">
          {[{ label: "Features", href: "#features" }, { label: "Prayer", href: "#prayer" }, { label: "How it works", href: "#how-it-works" }].map(({ label, href }) => (
            <a key={label} href={href} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/login" className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground md:block">Sign in</Link>
          <Link to="/sign-up" className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2 text-sm font-semibold text-white shadow-primary-glow transition-all duration-150 hover:opacity-90 active:scale-95">
            Get Started <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function HeroMockup() {
  return (
    <div className="relative h-[520px] w-full select-none pointer-events-none">
      <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/12 via-accent/6 to-transparent blur-2xl" />
      <div className="glass animate-float absolute left-0 top-6 w-72 rounded-2xl p-4 shadow-2xl border border-border/40">
        <div className="mb-2.5 flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-full bg-red-500" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">High Priority</span>
        </div>
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-primary" />
          <div>
            <p className="text-sm font-semibold leading-tight">Complete project proposal</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Clock className="h-3 w-3 text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground">Due today · 3:00 PM</span>
            </div>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <div className="rounded-lg bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">Work</div>
          <div className="rounded-lg bg-secondary px-2.5 py-1 text-[11px] text-muted-foreground">~30 min</div>
        </div>
      </div>
      <div className="animate-float-slow absolute right-0 top-32 w-64 rounded-2xl bg-brand-gradient p-4 shadow-2xl" style={{ animationDelay: "0.4s" }}>
        <div className="flex items-center gap-3">
          <span className="text-2xl">🌅</span>
          <div>
            <p className="text-sm font-bold text-white">Fajr Prayer</p>
            <p className="text-[11px] text-white/70">in 25 minutes · 4:52 AM</p>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5">
          <div className="flex-1 rounded-xl bg-white/20 py-2 text-center text-[11px] font-semibold text-white">✔ Done</div>
          <div className="flex-1 rounded-xl bg-white/12 py-2 text-center text-[11px] text-white/85">⏰ +10m</div>
          <div className="flex-1 rounded-xl bg-white/12 py-2 text-center text-[11px] text-white/85">📅 +1h</div>
        </div>
      </div>
      <div className="glass animate-float absolute left-8 bottom-12 w-56 rounded-2xl p-4 shadow-xl border border-border/40" style={{ animationDelay: "0.2s" }}>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Today's Progress</p>
        <div className="flex items-end gap-1 h-14">
          {[50, 75, 40, 90, 65, 80, 100].map((h, i) => (
            <div key={i} className={cn("flex-1 rounded-t transition-all", i === 6 ? "bg-brand-gradient" : "bg-primary/20")} style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between">
          <span className="text-[10px] text-muted-foreground">Mon</span>
          <span className="text-[10px] font-bold text-primary">Today</span>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Completed</span>
          <span className="text-sm font-extrabold">7 / 9</span>
        </div>
      </div>
      <div className="glass animate-float absolute right-4 bottom-24 w-52 rounded-2xl p-3.5 shadow-xl border border-border/40" style={{ animationDelay: "0.6s" }}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950">
            <Bell className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p className="text-xs font-semibold">Team standup</p>
            <p className="text-[10px] text-muted-foreground">Reminder in 5 min</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Landing() {
  const [scrolled, setScrolled] = useState(false);
  const quotesSection  = useInView(0.1);
  const featuresSection = useInView(0.1);
  const prayerSection  = useInView(0.1);
  const stepsSection   = useInView(0.1);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar scrolled={scrolled} />

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="hero-gradient relative overflow-hidden pb-20 pt-28 lg:pb-32 lg:pt-36">
        <IslamicPattern className="absolute inset-0 h-full w-full text-primary opacity-[0.035] dark:opacity-[0.025]" />
        <GradientBlob color="primary" className="h-96 w-96 -left-24 -top-24" />
        <GradientBlob color="accent"  className="h-80 w-80 right-32 top-16" />
        <GradientBlob color="amber"   className="h-64 w-64 left-1/2 bottom-0" />

        <div className="relative mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div className="animate-slide-up">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/8 px-4 py-1.5 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-bold text-primary">Islamic Productivity · Prayer & Tasks in One App</span>
              </div>

              <h1 className="mb-5 text-5xl font-extrabold leading-[1.08] tracking-tight lg:text-[3.8rem]">
                Manage Tasks.
                <br />
                <span className="text-gradient">Never Miss</span>
                <br />
                a Prayer.
              </h1>

              {/* ── Tagline ── */}
              <div className="mb-7 flex items-center gap-3">
                <div className="h-px w-8 rounded-full bg-primary/40" />
                <p className="text-sm font-semibold italic tracking-wide text-foreground/70">
                  Plan with Purpose.{" "}
                  <span className="text-primary not-italic">Pray with Consistency.</span>
                </p>
              </div>

              <p className="mb-8 max-w-lg text-lg leading-relaxed text-muted-foreground">
                The only productivity app built for Muslims. Smart task management unified with Salaat prayer time alerts — beautifully on every device.
              </p>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/sign-up"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-7 py-3.5 text-sm font-bold text-white shadow-primary-glow transition-all duration-150 hover:opacity-90 hover:-translate-y-px active:scale-95"
                >
                  Get Started Free <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/80 px-7 py-3.5 text-sm font-semibold backdrop-blur-sm transition-all duration-150 hover:border-primary/40 hover:bg-secondary"
                >
                  Explore Features
                </a>
              </div>

              <div className="mt-10 flex items-center gap-4">
                <div className="flex -space-x-2">
                  {["bg-rose-400", "bg-primary", "bg-amber-400", "bg-sky-400"].map((c, i) => (
                    <div key={i} className={`h-7 w-7 rounded-full border-2 border-background ${c}`} />
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />)}
                  </div>
                  <p className="text-xs text-muted-foreground">Trusted by Muslims worldwide</p>
                </div>
              </div>
            </div>

            <div className="hidden lg:block">
              <HeroMockup />
            </div>
          </div>
        </div>
      </section>

      {/* ── Islamic Quotes ────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/6 via-background to-accent/4 py-20">
        <IslamicPattern className="absolute inset-0 h-full w-full text-primary opacity-[0.025]" />
        <div
          ref={quotesSection.ref}
          className={cn(
            "relative mx-auto max-w-6xl px-6 transition-all duration-700",
            quotesSection.inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          )}
        >
          <div className="mb-12 text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/6 px-4 py-1.5 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Inspiration
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight">
              Wisdom to <span className="text-gradient">guide your day</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {ISLAMIC_QUOTES.map((q, i) => (
              <div
                key={i}
                className="group relative overflow-hidden rounded-2xl border border-primary/15 bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover hover:border-primary/30"
                style={{ transitionDelay: `${i * 80}ms` }}
              >
                {/* Decorative quote glyph */}
                <div className="absolute -right-2 -top-4 text-[80px] font-black text-primary/6 select-none leading-none">"</div>

                {/* Icon */}
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                  <q.icon className="h-5 w-5 text-primary" />
                </div>

                {/* Arabic */}
                <p
                  className="mb-3 text-right text-xl font-bold leading-loose text-primary/80"
                  style={{ direction: "rtl", fontFamily: "serif" }}
                >
                  {q.arabic}
                </p>

                {/* English */}
                <p className="mb-4 text-sm leading-relaxed text-foreground font-medium">"{q.text}"</p>

                {/* Source */}
                <div className="flex items-center gap-1.5 border-t border-border/60 pt-3">
                  <div className="h-1 w-4 rounded-full bg-brand-gradient" />
                  <p className="text-[11px] font-semibold text-muted-foreground">{q.source}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats strip ───────────────────────────────────────────────────── */}
      <section className="border-y border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { value: "5",    label: "Daily Salaat prayers",  Icon: MoonStar },
              { value: "∞",    label: "Repeat until completed",Icon: Repeat2 },
              { value: "Free", label: "Forever, no credit card",Icon: Gift },
              { value: "PWA",  label: "Works on any device",   Icon: Smartphone },
            ].map(({ value, label, Icon }) => (
              <div key={label} className="flex flex-col items-center gap-1.5 text-center">
                <Icon className="h-6 w-6 text-primary" />
                <p className="text-2xl font-extrabold tracking-tight">{value}</p>
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────────────────── */}
      <section id="features" className="py-24">
        <div
          ref={featuresSection.ref}
          className={cn("mx-auto max-w-6xl px-6 transition-all duration-700", featuresSection.inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8")}
        >
          <div className="mb-14 text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-1.5 text-xs font-semibold text-muted-foreground">
              <Sparkles className="h-3 w-3" />
              Everything you need
            </div>
            <h2 className="text-4xl font-extrabold tracking-tight">
              Built for productivity <span className="text-gradient">and faith</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Every feature is designed to help you stay on top of your work and your prayers — without compromise.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc, iconBg, iconColor, num }, i) => (
              <div
                key={title}
                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover"
                style={{ transitionDelay: `${i * 50}ms` }}
              >
                <span className="absolute right-4 top-4 text-[11px] font-black text-muted-foreground/20 group-hover:text-muted-foreground/30 transition-colors">{num}</span>
                <div className={cn("mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110", iconBg)}>
                  <Icon className={cn("h-5 w-5", iconColor)} />
                </div>
                <h3 className="mb-2 text-base font-bold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Prayer Spotlight ──────────────────────────────────────────────── */}
      <section id="prayer" className="relative overflow-hidden bg-gradient-to-br from-primary/6 via-background to-accent/5 py-24">
        <IslamicPattern className="absolute inset-0 h-full w-full text-primary opacity-[0.03]" />
        <div
          ref={prayerSection.ref}
          className={cn("relative mx-auto max-w-6xl px-6 transition-all duration-700", prayerSection.inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8")}
        >
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-primary">
                <MoonStar className="h-4 w-4" />
                Prayer Times
              </div>
              <h2 className="mb-5 text-4xl font-extrabold tracking-tight">
                Never miss a prayer.
                <br />
                <span className="text-gradient">Ever.</span>
              </h2>
              <p className="mb-6 leading-relaxed text-muted-foreground">
                Niyyah fetches accurate Salaat times for your location using the AlAdhan API with support for all major calculation methods. Get notified before each prayer with snooze and done actions right in the notification.
              </p>
              <ul className="space-y-3">
                {[
                  "7 calculation methods (Karachi, ISNA, MWL, Mecca, etc.)",
                  "Auto-detect location or set your city manually",
                  "Configurable reminder offset: 0–30 min before prayer",
                  "Repeat reminder until you acknowledge",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass rounded-3xl border border-border/50 p-6 shadow-warm-lg">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-bold">Today's Prayer Schedule</p>
                <span className="rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">Karachi, PK</span>
              </div>
              <div className="mb-6 grid grid-cols-5 gap-2">
                {PRAYER_TIMES.map(({ name, icon, time, past, next }) => (
                  <div key={name} className={cn("flex flex-col items-center rounded-xl p-2.5 text-center transition-all", next ? "bg-brand-gradient text-white shadow-warm-sm scale-105" : past ? "bg-secondary/60 text-muted-foreground" : "bg-secondary/80")}>
                    <span className="text-xl mb-1">{icon}</span>
                    <p className="text-[10px] font-bold">{name}</p>
                    <p className="text-[10px] opacity-80">{time}</p>
                    {next && <p className="text-[9px] mt-0.5 opacity-85 font-semibold">Next</p>}
                    {past && <p className="text-[9px] mt-0.5 opacity-50">✓</p>}
                  </div>
                ))}
              </div>
              <div className="rounded-2xl bg-primary/10 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Next Prayer</p>
                    <p className="mt-0.5 text-lg font-bold">🌤️ Asr</p>
                    <p className="text-xs text-muted-foreground">at 3:48 PM</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-muted-foreground">Time remaining</p>
                    <p className="font-mono text-2xl font-black text-primary">01:23:45</p>
                  </div>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary/20">
                  <div className="h-full w-[35%] rounded-full bg-brand-gradient" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section id="how-it-works" className="bg-secondary/30 py-24">
        <div
          ref={stepsSection.ref}
          className={cn("mx-auto max-w-6xl px-6 transition-all duration-700", stepsSection.inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8")}
        >
          <div className="mb-14 text-center">
            <h2 className="text-4xl font-extrabold tracking-tight">
              Up and running <span className="text-gradient">in 60 seconds</span>
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
              No complicated setup. No hidden configurations. Just sign in and start.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map(({ n, title, desc, icon: StepIcon }, i) => (
              <div key={n} className="relative flex flex-col items-center text-center">
                {i < STEPS.length - 1 && (
                  <div className="absolute left-full top-10 hidden w-6 -translate-x-3 border-t-2 border-dashed border-primary/30 md:block" />
                )}
                <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-card border border-border shadow-warm-sm">
                  <StepIcon className="h-8 w-8 text-primary" />
                  <div className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand-gradient text-xs font-black text-white shadow-primary-glow">{n}</div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-6 shadow-card w-full">
                  <h3 className="mb-2 font-bold">{title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-12 text-center text-white shadow-warm-lg">
            <IslamicPattern className="absolute inset-0 h-full w-full text-white opacity-[0.06]" />
            <div className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

            <div className="relative z-10">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold text-white backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Free forever — no credit card required
              </div>
              <h2 className="mb-4 text-4xl font-extrabold tracking-tight lg:text-5xl">
                Start balancing your tasks
                <br />& prayers today.
              </h2>
              <p className="mx-auto mb-8 max-w-md text-white/80">
                Set up in under a minute. Works on all your devices. Never miss a deadline or a prayer again.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/sign-up"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-sm font-bold text-primary shadow-lg transition-all duration-150 hover:bg-white/95 hover:-translate-y-px active:scale-95"
                >
                  Get Started Free <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/12 px-8 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-150 hover:bg-white/20"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-between">
            <div className="text-center md:text-left">
              <div className="mb-2 flex items-center justify-center gap-2.5 md:justify-start">
                <NiyyahLogo size="sm" />
                <div>
                  <span className="block font-extrabold tracking-tight leading-tight">Niyyah</span>
                  <span className="block text-[9px] font-medium tracking-widest text-muted-foreground/60 uppercase leading-tight">نِيَّة</span>
                </div>
              </div>
              <p className="max-w-xs text-xs italic text-muted-foreground/80">
                Plan with Purpose. Pray with Consistency.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-6 md:justify-end">
              {[
                { label: "Features",     href: "#features" },
                { label: "Prayer Times", href: "#prayer" },
                { label: "How it works", href: "#how-it-works" },
                { label: "Sign In",      href: "/login",   isLink: true },
              ].map(({ label, href, isLink }) =>
                isLink ? (
                  <Link key={label} to={href} className="text-xs text-muted-foreground transition-colors hover:text-foreground">{label}</Link>
                ) : (
                  <a key={label} href={href} className="text-xs text-muted-foreground transition-colors hover:text-foreground">{label}</a>
                )
              )}
            </div>
          </div>
          <div className="mt-8 border-t border-border pt-6 text-center text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} Niyyah · Plan with Purpose. Pray with Consistency.</p>
            <p className="mt-1.5 text-muted-foreground/50">
              Designed &amp; Developed by{" "}
              <span className="font-medium text-muted-foreground/70">Nadia Mahak</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
