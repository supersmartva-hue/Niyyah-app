import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-bg))",
          border: "hsl(var(--sidebar-border))",
        },
      },
      borderRadius: {
        sm:  "calc(var(--radius) - 6px)",   /* 10px */
        md:  "calc(var(--radius) - 4px)",   /* 12px */
        lg:  "var(--radius)",               /* 16px */
        xl:  "calc(var(--radius) + 4px)",   /* 20px */
        "2xl": "calc(var(--radius) + 8px)", /* 24px */
        "3xl": "calc(var(--radius) + 16px)",/* 32px */
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        /* Warm sepia-tinted shadows */
        card: "0 1px 4px 0 rgb(100 78 45 / 0.07), 0 1px 3px -1px rgb(90 68 35 / 0.05)",
        "card-hover": "0 12px 40px -6px rgb(75 55 25 / 0.15), 0 4px 14px -3px rgb(75 55 25 / 0.08)",
        "primary-glow": "0 0 0 1px hsl(var(--primary) / 0.15), 0 4px 22px 0 hsl(var(--primary) / 0.30)",
        "warm-sm": "0 2px 8px 0 rgb(100 75 40 / 0.10)",
        "warm-lg": "0 16px 48px -8px rgb(80 55 25 / 0.18), 0 6px 18px -4px rgb(80 55 25 / 0.10)",
        inner: "inset 0 1px 3px 0 rgb(0 0 0 / 0.07)",
      },
      keyframes: {
        "fade-in":  { from: { opacity: "0" },                               to: { opacity: "1" } },
        "slide-up": { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "slide-down": { from: { opacity: "0", transform: "translateY(-10px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "scale-in": { from: { opacity: "0", transform: "scale(0.95)" },     to: { opacity: "1", transform: "scale(1)" } },
        "bounce-subtle": { "0%, 100%": { transform: "translateY(0)" },      "50%": { transform: "translateY(-5px)" } },
        "pulse-warm": { "0%, 100%": { opacity: "1" }, "50%": { opacity: "0.6" } },
      },
      animation: {
        "fade-in":       "fade-in 0.22s ease-out",
        "slide-up":      "slide-up 0.28s ease-out",
        "slide-down":    "slide-down 0.22s ease-out",
        "scale-in":      "scale-in 0.20s ease-out",
        "bounce-subtle": "bounce-subtle 2.2s ease-in-out infinite",
        "pulse-warm":    "pulse-warm 2s ease-in-out infinite",
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
      spacing: {
        "4.5": "1.125rem",
        "5.5": "1.375rem",
        "6.5": "1.625rem",
        "18": "4.5rem",
      },
    },
  },
  plugins: [],
} satisfies Config;
