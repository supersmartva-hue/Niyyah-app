import { useAuth } from "@/context/AuthContext";
import { DEV_AUTH_BYPASS } from "@/lib/firebase";
import { ReactNode } from "react";
import { Navigate } from "react-router-dom";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (DEV_AUTH_BYPASS) return <>{children}</>;
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
