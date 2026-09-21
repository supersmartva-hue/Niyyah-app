import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { DEV_AUTH_BYPASS } from "@/lib/firebase";
import { NiyyahLogo } from "@/components/NiyyahLogo";
import { MoonStar } from "lucide-react";
import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

export function Login() {
  const { logIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await logIn(email, password);
      navigate("/app");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-[45%] bg-brand-gradient flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-1/4 left-1/4 h-64 w-64 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 h-48 w-48 rounded-full bg-white blur-2xl" />
        </div>
        <div className="relative z-10 text-white max-w-sm">
          <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30">
            <NiyyahLogo naked size="lg" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-white/60 mb-2">نِيَّة</p>
          <h1 className="text-4xl font-bold mb-3">Niyyah</h1>
          <p className="text-base text-white/80 mb-8 leading-relaxed">
            Balance your worship and your work. Prayer reminders and smart task management, in one beautiful app.
          </p>
          <div className="space-y-3.5">
            {[
              "Never miss Fajr or any Salaat",
              "Smart task reminders with repeat",
              "Dhikr counter and habit tracker",
              "Works offline as a PWA",
            ].map((text) => (
              <div key={text} className="flex items-center gap-3 text-white/80">
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20">
                  <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <span className="text-sm">{text}</span>
              </div>
            ))}
          </div>
          <div className="absolute bottom-8 right-8 opacity-15">
            <MoonStar className="h-24 w-24" />
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm animate-slide-up">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <NiyyahLogo />
            <div>
              <p className="text-base font-extrabold leading-tight">Niyyah</p>
              <p className="text-[10px] text-muted-foreground leading-tight">Prayer & Productivity</p>
            </div>
          </div>

          {DEV_AUTH_BYPASS && (
            <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-800 dark:bg-amber-950/50">
              <span className="mt-0.5 text-base">🛠️</span>
              <div>
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Dev mode — auth bypassed</p>
                <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">
                  Click any button below to enter the app. No credentials needed.
                </p>
              </div>
            </div>
          )}

          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Sign in to continue to your workspace</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
              <Input id="email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <Link to="/forgot-password" className="text-xs text-primary hover:underline underline-offset-2">Forgot password?</Link>
              </div>
              <Input id="password" type="password" required autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
            </div>

            <Button type="submit" disabled={submitting} className="w-full h-11 font-semibold shadow-primary-glow transition-all duration-200">
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Signing in…
                </span>
              ) : "Sign in"}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-background px-3 text-muted-foreground">or continue with</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full h-11"
              onClick={() => signInWithGoogle().then(() => navigate("/app")).catch((e: Error) => toast.error(e.message))}
            >
              <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/sign-up" className="font-semibold text-primary hover:underline underline-offset-2">Create one free</Link>
          </p>
          <p className="mt-2 text-center text-xs text-muted-foreground/60">
            <Link to="/" className="hover:text-muted-foreground transition-colors">← Back to homepage</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
