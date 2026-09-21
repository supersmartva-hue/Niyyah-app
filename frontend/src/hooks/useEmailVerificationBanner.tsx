import { useAuth } from "@/context/AuthContext";
import { DEV_AUTH_BYPASS } from "@/lib/firebase";

export function EmailVerificationBanner() {
  const { user } = useAuth();
  if (DEV_AUTH_BYPASS || !user || user.emailVerified) return null;

  return (
    <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
      Please verify your email address. Check your inbox for a verification link.
    </div>
  );
}
