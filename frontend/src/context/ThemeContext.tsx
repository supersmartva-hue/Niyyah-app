import { api } from "@/lib/api";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem("theme", theme);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(
    (localStorage.getItem("theme") as Theme) ?? "light"
  );

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Profile is the source of truth once loaded; falls back to localStorage
  // (set above) so there's no flash of the wrong theme before this resolves.
  useEffect(() => {
    api
      .get<{ theme?: Theme }>("/api/profile")
      .then((profile) => {
        if (profile?.theme) setThemeState(profile.theme);
      })
      .catch(() => {});
  }, []);

  function setTheme(next: Theme) {
    setThemeState(next);
    api.patch("/api/profile", { theme: next }).catch(() => {});
  }

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
