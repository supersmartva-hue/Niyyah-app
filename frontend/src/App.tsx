import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { activatePendingSW } from "@/lib/notifications";
import { Dashboard } from "@/pages/Dashboard";
import { Dhikr } from "@/pages/Dhikr";
import { ForgotPassword } from "@/pages/ForgotPassword";
import { Goals } from "@/pages/Goals";
import { Habits } from "@/pages/Habits";
import { Landing } from "@/pages/Landing";
import { Login } from "@/pages/Login";
import { Prayer } from "@/pages/Prayer";
import { Quran } from "@/pages/Quran";
import { Reminders } from "@/pages/Reminders";
import { Settings } from "@/pages/Settings";
import { SignUp } from "@/pages/SignUp";
import { Tasks } from "@/pages/Tasks";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { toast, Toaster } from "sonner";

function SWUpdateBanner() {
  useEffect(() => {
    const handler = () => {
      toast("Update available", {
        description: "A new version of Niyyah is ready.",
        action: {
          label: "Reload",
          onClick: () => activatePendingSW(),
        },
        duration: Infinity,
      });
    };
    window.addEventListener("sw-update-ready", handler);
    return () => window.removeEventListener("sw-update-ready", handler);
  }, []);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BrowserRouter>
          <SWUpdateBanner />
          <Toaster richColors position="top-right" />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/sign-up" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route
              path="/app/*"
              element={
                <ProtectedRoute>
                  <Layout>
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/tasks" element={<Tasks />} />
                      <Route path="/reminders" element={<Reminders />} />
                      <Route path="/prayer" element={<Prayer />} />
                      <Route path="/habits" element={<Habits />} />
                      <Route path="/dhikr" element={<Dhikr />} />
                      <Route path="/quran" element={<Quran />} />
                      <Route path="/goals" element={<Goals />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="*" element={<Navigate to="/app" replace />} />
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  );
}
