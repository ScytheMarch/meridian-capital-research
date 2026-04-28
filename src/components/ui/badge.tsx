import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  [
    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5",
    "text-xs font-medium leading-none",
    "border transition-colors duration-150",
    "select-none",
  ],
  {
    variants: {
      variant: {
        default: [
          "bg-brand-100 text-brand-700 border-brand-200",
          "dark:bg-brand-950/60 dark:text-brand-300 dark:border-brand-800",
        ],
        secondary: [
          "bg-surface-100 text-surface-700 border-surface-200",
          "dark:bg-surface-800 dark:text-surface-300 dark:border-surface-700",
        ],
        outline: [
          "bg-transparent text-surface-700 border-surface-300",
          "dark:text-surface-300 dark:border-surface-600",
        ],
        positive: [
          "bg-emerald-50 text-emerald-700 border-emerald-200",
          "dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800",
        ],
        negative: [
          "bg-red-50 text-red-700 border-red-200",
          "dark:bg-red-950/40 dark:text-red-400 dark:border-red-800",
        ],
        warning: [
          "bg-amber-50 text-amber-700 border-amber-200",
          "dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800",
        ],
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, dot = false, children, ...props }, ref) => {
    const dotColorMap: Record<string, string> = {
      default: "bg-brand-500",
      secondary: "bg-surface-500",
      outline: "bg-surface-500",
      positive: "bg-emerald-500",
      negative: "bg-red-500",
      warning: "bg-amber-500",
    };

    const dotColor =
      dotColorMap[variant ?? "default"] ?? dotColorMap["default"];

    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant }), className)}
        {...props}
      >
        {dot && (
          <span
            className={cn("inline-block h-1.5 w-1.5 rounded-full shrink-0", dotColor)}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);
Badge.displayName = "Badge";

export { Badge, badgeVariants };
