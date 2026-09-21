import { NiyyahLogo } from "@/components/NiyyahLogo";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";
import {
  AlarmClock,
  BookOpen,
  CalendarDays,
  ClipboardList,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MoonStar,
  Settings2,
  SlidersHorizontal,
  Star,
  Sun,
  Target,
  X,
} from "lucide-react";
import { ReactNode, useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

const NAV_SECTIONS = [
  {
    label: "Workspace",
    items: [
      { to: "/app",          label: "Dashboard",    icon: LayoutDashboard },
      { to: "/app/tasks",    label: "Tasks",        icon: ClipboardList },
      { to: "/app/reminders",label: "Reminders",    icon: AlarmClock },
      { to: "/app/habits",   label: "Habits",       icon: Target },
      { to: "/app/goals",    label: "Goals",        icon: Star },
    ],
  },
  {
    label: "Islamic",
    items: [
      { to: "/app/prayer",   label: "Prayer Times", icon: MoonStar },
      { to: "/app/dhikr",    label: "Dhikr",        icon: BookOpen },
      { to: "/app/quran",    label: "Quran",        icon: CalendarDays },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/app/settings", label: "Settings",     icon: SlidersHorizontal },
    ],
  },
];

function UserAvatar({ name, email }: { name?: string | null; email?: string | null }) {
  const initials = name
    ? name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()
    : email
    ? email.slice(0, 2).toUpperCase()
    : "U";
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-xs font-bold text-primary ring-1 ring-primary/10">
      {initials}
    </div>
  );
}

function Sidebar({ onClose }: { onClose?: () => void }) {
  const { logOut, user } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="flex h-full w-[268px] flex-col"
      style={{
        background: "hsl(var(--sidebar-bg))",
        borderRight: "1px solid hsl(var(--sidebar-border))",
      }}
    >
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <NiyyahLogo />
          <div>
            <p className="text-sm font-extrabold tracking-tight leading-none">Niyyah</p>
            <p className="mt-0.5 text-[9px] font-semibold text-muted-foreground leading-none tracking-widest uppercase">
              Prayer & Productivity
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Divider */}
      <div className="mx-5 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map(({ label, items }) => (
          <div key={label}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/55">
              {label}
            </p>
            <div className="flex flex-col gap-0.5">
              {items.map(({ to, label: itemLabel, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/app"}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
                      isActive
                        ? "bg-brand-gradient text-white shadow-warm-sm"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={cn("h-4 w-4 shrink-0 transition-transform duration-150", !isActive && "group-hover:scale-110")} />
                      {itemLabel}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Divider */}
      <div className="mx-5 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

      {/* User info */}
      {user && (
        <div className="px-3 pt-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-secondary/60 px-3 py-2.5 ring-1 ring-border/40">
            <UserAvatar name={user.displayName} email={user.email} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {user.displayName ?? user.email?.split("@")[0] ?? "User"}
              </p>
              <p className="truncate text-[10px] text-muted-foreground">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Bottom actions */}
      <div className="flex flex-col gap-0.5 p-3 pt-2">
        <button
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-all duration-150 hover:bg-secondary hover:text-foreground"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          {theme === "light" ? <MoonStar className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          {theme === "light" ? "Dark mode" : "Light mode"}
        </button>
        <button
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-all duration-150 hover:bg-destructive/10 hover:text-destructive"
          onClick={() => logOut()}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:shrink-0">
        <Sidebar />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col transition-transform duration-300 ease-out lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Sidebar onClose={() => setMobileOpen(false)} />
      </aside>

      {/* Main area */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card/90 px-4 backdrop-blur-xl lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-xl p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <NiyyahLogo size="xs" />
            <span className="text-sm font-extrabold tracking-tight">Niyyah</span>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-5xl px-5 py-7 animate-fade-in lg:px-9 lg:py-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
