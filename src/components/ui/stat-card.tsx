"use client";

import * as React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type ChangeDirection = "up" | "down" | "neutral";

function getDirection(change: number | undefined): ChangeDirection {
  if (change === undefined || change === 0) return "neutral";
  return change > 0 ? "up" : "down";
}

const directionConfig = {
  up: {
    textColor: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
    Icon: TrendingUp,
  },
  down: {
    textColor: "text-red-500",
    bgColor: "bg-red-500/10",
    Icon: TrendingDown,
  },
  neutral: {
    textColor: "text-surface-500",
    bgColor: "bg-surface-500/10",
    Icon: Minus,
  },
} as const;

export interface StatCardProps {
  label: string;
  value: string | number;
  /** Formatted display value (overrides value for display) */
  displayValue?: string;
  /** Numeric change percent (e.g. 3.5 = +3.5%) */
  change?: number;
  /** Override auto-detected direction */
  changeDirection?: ChangeDirection;
  /** Human-readable change label (e.g. "vs last month") */
  changeLabel?: string;
  /** Icon to show in the top-right */
  icon?: React.ReactNode;
  /** Card description/subtitle */
  description?: string;
  /** Whether positive change is bad (e.g. for expense metrics) */
  invertColors?: boolean;
  className?: string;
  /** Enable framer-motion entrance animation */
  animate?: boolean;
  /** Animation delay (seconds) */
  animationDelay?: number;
  onClick?: () => void;
}

const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  (
    {
      label,
      value,
      displayValue,
      change,
      changeDirection: changeDirectionProp,
      changeLabel,
      icon,
      description,
      invertColors = false,
      className,
      animate = true,
      animationDelay = 0,
      onClick,
    },
    ref
  ) => {
    const rawDirection = changeDirectionProp ?? getDirection(change);
    // Invert for cost/risk metrics (up = bad)
    const effectiveDirection: ChangeDirection = invertColors
      ? rawDirection === "up"
        ? "down"
        : rawDirection === "down"
        ? "up"
        : "neutral"
      : rawDirection;

    const { textColor, bgColor, Icon } = directionConfig[effectiveDirection];

    const formattedChange =
      change !== undefined
        ? `${change > 0 ? "+" : ""}${change.toFixed(2)}%`
        : null;

    const content = (
      <div
        ref={ref}
        onClick={onClick}
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") onClick();
              }
            : undefined
        }
        className={cn(
          "relative rounded-xl border border-surface-200 bg-white p-6",
          "dark:border-surface-800 dark:bg-surface-900",
          "shadow-sm overflow-hidden",
          onClick && [
            "cursor-pointer transition-all duration-200",
            "hover:border-brand-500/40 hover:shadow-md hover:shadow-brand-500/5",
            "dark:hover:border-brand-500/30",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
          ],
          className
        )}
      >
        {/* Subtle background glow for positive/negative */}
        {effectiveDirection !== "neutral" && (
          <div
            className={cn(
              "absolute inset-0 opacity-[0.03] pointer-events-none",
              effectiveDirection === "up"
                ? "bg-emerald-500"
                : "bg-red-500"
            )}
            aria-hidden="true"
          />
        )}

        {/* Header row */}
        <div className="flex items-start justify-between gap-4 mb-3">
          <p className="text-sm font-medium text-surface-500 dark:text-surface-400 leading-tight">
            {label}
          </p>
          {icon && (
            <div className="shrink-0 rounded-lg p-2 bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400">
              {icon}
            </div>
          )}
        </div>

        {/* Value */}
        <div className="mb-3">
          <p className="text-2xl font-bold tracking-tight text-surface-900 dark:text-surface-100 tabular-nums">
            {displayValue ?? value}
          </p>
          {description && (
            <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
              {description}
            </p>
          )}
        </div>

        {/* Change badge */}
        {formattedChange !== null && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
                "text-xs font-medium",
                textColor,
                bgColor
              )}
            >
              <Icon className="h-3 w-3" />
              {formattedChange}
            </span>
            {changeLabel && (
              <span className="text-xs text-surface-400 dark:text-surface-500">
                {changeLabel}
              </span>
            )}
          </div>
        )}
      </div>
    );

    if (!animate) return content;

    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.4,
          delay: animationDelay,
          ease: [0.16, 1, 0.3, 1] as const,
        }}
      >
        {content}
      </motion.div>
    );
  }
);
StatCard.displayName = "StatCard";

/** A row of stat cards with staggered animation */
export interface StatCardGridProps {
  children: React.ReactNode;
  columns?: 2 | 3 | 4 | 5;
  className?: string;
}

const StatCardGrid = ({ children, columns = 4, className }: StatCardGridProps) => {
  const colMap = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 lg:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-4",
    5: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
  };

  return (
    <div className={cn("grid grid-cols-1 gap-4", colMap[columns], className)}>
      {children}
    </div>
  );
};
StatCardGrid.displayName = "StatCardGrid";

export { StatCard, StatCardGrid };
