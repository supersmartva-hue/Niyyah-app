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

export function SignUp() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await signUp(email, password);
      if (!DEV_AUTH_BYPASS) toast.success("Account created! Check your email to verify your address.");
      navigate("/app");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Brand panel — desktop only */}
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
          <h1 className="text-4xl font-bold mb-3">Join Niyyah</h1>
          <p className="text-base text-white/80 mb-8 leading-relaxed">
            Balance your worship and your work. Start your journey to a more organised, intentional life.
          </p>

          <div className="space-y-4">
            {[
              "Free forever — no credit card",
              "Real-time push notifications",
              "Automatic prayer time alerts",
            ].map((text) => (
              <div key={text} className="flex items-center gap-3 text-white/80">
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20">
                  <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
                <span className="text-sm">{text}</span>
              </div>
            ))}
          </div>

          <div className="absolute bottom-8 right-8 opacity-20">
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
                  Click the button below to enter the app. No real credentials needed.
                </p>
              </div>
            </div>
          )}

          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight">Create your account</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Start balancing your prayers and productivity
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11"
              />
              <p className="text-[11px] text-muted-foreground">
                At least 6 characters
              </p>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 font-semibold shadow-primary-glow transition-all duration-200"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Creating account…
                </span>
              ) : (
                "Create account"
              )}
            </Button>

            <p className="text-center text-[11px] text-muted-foreground">
              By signing up, you agree to our{" "}
              <span className="text-primary">Terms of Service</span> and{" "}
              <span className="text-primary">Privacy Policy</span>
            </p>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline underline-offset-2">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
