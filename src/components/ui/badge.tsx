import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500",
  {
    variants: {
      variant: {
        default:
          "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20",
        strong:
          "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30",
        partial:
          "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30",
        gap:
          "bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30",
        secondary:
          "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700",
        outline:
          "text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
