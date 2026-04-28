"use client";

/**
 * BootstrapStepCard — one row of the "par → spot" bootstrap walkthrough.
 *
 * Originally lived inline on `/dashboard/rates/curve`. Extracted so the
 * relative-value drill-down panel can render the same UI with the same
 * data shape, no duplication.
 *
 * Each step represents one tenor of the bootstrap: shows the par yield
 * that went in, the spot rate that came out, and the discount factor —
 * with the full arithmetic exposed when the row is expanded.
 */

import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BootstrapResult } from "@/lib/finance";

type Step = BootstrapResult["steps"][number];

function fmtPct(v: number, digits = 4): string {
  return `${(v * 100).toFixed(digits)}%`;
}

interface BootstrapStepCardProps {
  step: Step;
  index: number;
  /** Whether the card starts expanded. Default: only step 0 is open. */
  defaultExpanded?: boolean;
  /** Highlight the row (e.g. when bracketing the user's bond). */
  highlighted?: boolean;
}

export function BootstrapStepCard({
  step,
  index,
  defaultExpanded,
  highlighted = false,
}: BootstrapStepCardProps) {
  const [expanded, setExpanded] = React.useState(
    defaultExpanded ?? index === 0,
  );

  return (
    <div
      className={
        "border rounded-lg overflow-hidden " +
        (highlighted
          ? "border-violet-500/40 bg-violet-500/[0.04]"
          : "border-surface-800")
      }
    >
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-surface-800/40 transition-colors"
      >
        <div className="flex items-center gap-3 text-left">
          <div className="w-6 h-6 rounded-full bg-violet-500/20 flex items-center justify-center text-xs text-violet-300 font-bold shrink-0">
            {index + 1}
          </div>
          <div>
            <span className="text-sm text-surface-200 font-medium">
              {step.maturity}Y
            </span>
            <span className="text-xs text-surface-500 ml-2">
              Par {fmtPct(step.parYield, 3)} → Spot{" "}
              {fmtPct(step.spotRate, 4)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant="outline"
            className="text-2xs font-mono bg-surface-900/70 text-surface-400 border-surface-700"
          >
            DF {step.discountFactor.toFixed(6)}
          </Badge>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-surface-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-surface-500" />
          )}
        </div>
      </button>
      {expanded && (
        <div className="px-4 pb-4 bg-surface-900/40 border-t border-surface-800">
          <p className="text-xs text-surface-300 mt-3 leading-relaxed font-mono whitespace-pre-wrap break-words">
            {step.explanation}
          </p>
        </div>
      )}
    </div>
  );
}
