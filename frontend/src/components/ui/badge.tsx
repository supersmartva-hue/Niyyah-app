import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { HTMLAttributes } from "react";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full text-xs font-semibold tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default:     "bg-brand-gradient text-white px-2.5 py-0.5",
        secondary:   "bg-secondary text-secondary-foreground border border-border/60 px-2.5 py-0.5",
        outline:     "border border-border text-foreground px-2.5 py-0.5",
        destructive: "bg-destructive/10 text-destructive border border-destructive/25 px-2.5 py-0.5",
        success:     "bg-green-100 text-green-700 border border-green-200 dark:bg-green-950/60 dark:text-green-400 dark:border-green-800 px-2.5 py-0.5",
        warning:     "bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800 px-2.5 py-0.5",
        muted:       "bg-muted text-muted-foreground px-2.5 py-0.5",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
