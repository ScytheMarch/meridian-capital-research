"use client";

/**
 * InfoTip — tiny inline help icon + popover for input labels.
 *
 * The light cousin of `MetricTooltip`. `MetricTooltip` is for *output*
 * metrics (formula, interpretation, learn-more). `InfoTip` is for *input*
 * fields where the user just needs a one-sentence "what does this mean?"
 *
 * Usage:
 *   <label className="text-xs text-surface-500 mb-1.5 flex items-center gap-1">
 *     Underlying Price (S)
 *     <InfoTip>The current market price of the stock the option is on.</InfoTip>
 *   </label>
 *
 * Optional `learnMoreSlug` adds a "Learn more →" link to /glossary#<slug>.
 */
import * as React from "react";
import Link from "next/link";
import { HelpCircle } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface InfoTipProps {
  /** Plain-language explanation. One short sentence works best. */
  children: React.ReactNode;
  /** Optional glossary slug — e.g. "yield-to-maturity" → /glossary#yield-to-maturity. */
  learnMoreSlug?: string;
  /** Pixel size of the help icon. Default 12. */
  size?: number;
  /** Tooltip side. Default "top". */
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
  /** Accessible label for the icon. Default "More info". */
  ariaLabel?: string;
}

export function InfoTip({
  children,
  learnMoreSlug,
  size = 12,
  side = "top",
  className,
  ariaLabel = "More info",
}: InfoTipProps) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={ariaLabel}
            className={cn(
              "inline-flex items-center justify-center rounded-full",
              "text-surface-600 hover:text-surface-300 transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/70",
              "cursor-help",
              className
            )}
          >
            <HelpCircle size={size} />
          </button>
        </TooltipTrigger>
        <TooltipContent side={side} className="max-w-xs leading-relaxed">
          <div className="space-y-1.5">
            <div className="text-surface-100 dark:text-surface-900 font-normal">
              {children}
            </div>
            {learnMoreSlug && (
              <Link
                href={`/glossary#${learnMoreSlug}`}
                className="inline-block text-[11px] text-brand-300 hover:text-brand-200 transition-colors"
              >
                Learn more →
              </Link>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
