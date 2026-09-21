import { cn } from "@/lib/utils";
import { InputHTMLAttributes, forwardRef } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium",
        "text-foreground placeholder:text-muted-foreground/55 placeholder:font-normal",
        "transition-all duration-200",
        "hover:border-primary/40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:border-primary",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-secondary/40",
        "[&[type=datetime-local]]:text-sm",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";
