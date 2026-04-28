"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MetricDefinition {
  label: string;
  description: string;
  /** Optional formula or calculation method */
  formula?: string;
  /** Optional interpretation guide */
  interpretation?: string;
  /** Optional link to learn more */
  learnMoreUrl?: string;
  /** Category tag */
  category?: "risk" | "return" | "ratio" | "factor" | "general";
}

const categoryConfig = {
  risk: {
    label: "Risk Metric",
    color: "text-red-400",
    bg: "bg-red-500/10",
  },
  return: {
    label: "Return Metric",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  ratio: {
    label: "Ratio",
    color: "text-brand-400",
    bg: "bg-brand-500/10",
  },
  factor: {
    label: "Factor",
    color: "text-gold-400",
    bg: "bg-gold-500/10",
  },
  general: {
    label: "Metric",
    color: "text-surface-400",
    bg: "bg-surface-500/10",
  },
} as const;

export interface MetricTooltipProps {
  metric: MetricDefinition;
  children?: React.ReactNode;
  /** Show label next to the icon trigger */
  showLabel?: boolean;
  /** Control tooltip side */
  side?: "top" | "bottom" | "left" | "right";
  /** Trigger class override */
  triggerClassName?: string;
  /** Size of info icon */
  iconSize?: "xs" | "sm" | "md";
}

const iconSizeMap = {
  xs: "h-3 w-3",
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
};

const MetricTooltip = ({
  metric,
  children,
  showLabel = false,
  side = "top",
  triggerClassName,
  iconSize = "sm",
}: MetricTooltipProps) => {
  const category = metric.category ?? "general";
  const config = categoryConfig[category];

  return (
    <TooltipPrimitive.Provider delayDuration={200}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1 rounded",
              "text-surface-400 hover:text-surface-600",
              "dark:text-surface-500 dark:hover:text-surface-300",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1",
              triggerClassName
            )}
            aria-label={`Learn about ${metric.label}`}
          >
            {children}
            {showLabel && (
              <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
                {metric.label}
              </span>
            )}
            <Info className={cn(iconSizeMap[iconSize], "shrink-0")} />
          </button>
        </TooltipPrimitive.Trigger>

        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={8}
            className={cn(
              "z-50 w-72 rounded-xl p-4",
              "bg-surface-950 dark:bg-surface-100",
              "border border-surface-800 dark:border-surface-200",
              "shadow-xl shadow-black/30 dark:shadow-black/10",
              "animate-in fade-in-0 zoom-in-95 duration-150",
              "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
              "data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
              "data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2"
            )}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2 mb-2">
              <p className="text-sm font-semibold text-surface-100 dark:text-surface-900 leading-tight">
                {metric.label}
              </p>
              {metric.category && (
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-2xs font-medium uppercase tracking-wider",
                    config.color,
                    config.bg
                  )}
                >
                  {config.label}
                </span>
              )}
            </div>

            {/* Description */}
            <p className="text-xs leading-relaxed text-surface-300 dark:text-surface-600 mb-3">
              {metric.description}
            </p>

            {/* Formula */}
            {metric.formula && (
              <div className="mb-3">
                <p className="text-2xs font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400 mb-1">
                  Formula
                </p>
                <code className="block rounded-md bg-surface-900 dark:bg-surface-200 px-2.5 py-1.5 text-xs font-mono text-surface-200 dark:text-surface-700">
                  {metric.formula}
                </code>
              </div>
            )}

            {/* Interpretation */}
            {metric.interpretation && (
              <div className="rounded-md bg-brand-500/10 border border-brand-500/20 px-2.5 py-2">
                <p className="text-2xs font-semibold uppercase tracking-wider text-brand-400 mb-0.5">
                  How to read it
                </p>
                <p className="text-xs leading-relaxed text-surface-300 dark:text-surface-600">
                  {metric.interpretation}
                </p>
              </div>
            )}

            {/* Learn more */}
            {metric.learnMoreUrl && (
              <a
                href={metric.learnMoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 transition-colors"
              >
                Learn more →
              </a>
            )}

            <TooltipPrimitive.Arrow
              className="fill-surface-950 dark:fill-surface-100"
              width={10}
              height={5}
            />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
};
MetricTooltip.displayName = "MetricTooltip";

// ─── Pre-defined common finance metrics ───────────────────────────────────────

export const FINANCE_METRICS = {
  sharpe: {
    label: "Sharpe Ratio",
    description:
      "Measures risk-adjusted return. How much excess return you earn per unit of total risk (standard deviation).",
    formula: "(Return − Risk-Free Rate) / Standard Deviation",
    interpretation:
      "Higher is better. A ratio above 1 is generally considered good; above 2 is excellent.",
    category: "ratio",
  },
  sortino: {
    label: "Sortino Ratio",
    description:
      "Like the Sharpe Ratio but only penalizes downside volatility, ignoring positive swings.",
    formula: "(Return − Risk-Free Rate) / Downside Deviation",
    interpretation:
      "Higher is better. Preferred over Sharpe when return distributions are asymmetric.",
    category: "ratio",
  },
  maxDrawdown: {
    label: "Maximum Drawdown",
    description:
      "The largest peak-to-trough decline in portfolio value over a given period.",
    formula: "(Trough Value − Peak Value) / Peak Value × 100",
    interpretation:
      "Lower is better. Indicates worst-case historical loss from a high point.",
    category: "risk",
  },
  beta: {
    label: "Beta",
    description:
      "Measures the portfolio's sensitivity to market movements relative to a benchmark.",
    formula: "Cov(Portfolio, Market) / Var(Market)",
    interpretation:
      "Beta > 1 means more volatile than the market; Beta < 1 means less volatile. Beta = 1 moves with the market.",
    category: "risk",
  },
  alpha: {
    label: "Alpha",
    description:
      "The excess return of the portfolio versus what would be predicted by its beta exposure.",
    formula: "Portfolio Return − (Risk-Free Rate + Beta × (Market Return − Risk-Free Rate))",
    interpretation:
      "Positive alpha means the portfolio outperformed on a risk-adjusted basis.",
    category: "return",
  },
  cagr: {
    label: "CAGR",
    description:
      "Compound Annual Growth Rate — the steady rate at which an investment would have grown each year to reach its ending value.",
    formula: "(End Value / Start Value)^(1/Years) − 1",
    interpretation:
      "A higher CAGR over a longer period indicates stronger compounding performance.",
    category: "return",
  },
  volatility: {
    label: "Annualized Volatility",
    description:
      "The annualized standard deviation of daily returns, measuring how much returns fluctuate around their mean.",
    formula: "Daily StdDev × √252",
    interpretation:
      "Lower volatility means smoother returns. High volatility signals more unpredictable swings.",
    category: "risk",
  },
  calmar: {
    label: "Calmar Ratio",
    description:
      "Compares CAGR to maximum drawdown. Useful for evaluating managed futures and trend-following strategies.",
    formula: "CAGR / |Max Drawdown|",
    interpretation:
      "Higher is better. A ratio above 1 means the annual return exceeds the worst drawdown.",
    category: "ratio",
  },
} satisfies Record<string, MetricDefinition>;

/** Inline label + metric tooltip combo used in data tables */
export interface MetricLabelProps {
  metric: MetricDefinition;
  className?: string;
}

const MetricLabel = ({ metric, className }: MetricLabelProps) => (
  <MetricTooltip metric={metric} showLabel side="top" triggerClassName={className} />
);
MetricLabel.displayName = "MetricLabel";

export { MetricTooltip, MetricLabel };
