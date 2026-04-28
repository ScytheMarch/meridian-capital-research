"use client";

/**
 * VerdictCard — Section 6 of the relative-value drill-down.
 *
 * Closes the loop: observed price (what the market is actually paying) vs.
 * fitted price (what the curve says it should pay), the dollar gap, the
 * basis-point spread, the rich/cheap signal, and a one-line plain-English
 * read of why the market might be deviating from fair value.
 */

import * as React from "react";
import { ArrowRight, TrendingUp, TrendingDown, Equal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface VerdictCardProps {
  observedPrice: number | null;
  fittedPrice: number | null;
  observedYield: number;
  fittedYield: number;
  /** Spread in basis points (positive → cheap, negative → rich). */
  spreadBps: number;
  richCheap?: string;
}

function fmtPrice(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return v.toFixed(4);
}
function fmtPct(v: number, digits = 3): string {
  return `${(v * 100).toFixed(digits)}%`;
}

export function VerdictCard({
  observedPrice,
  fittedPrice,
  observedYield,
  fittedYield,
  spreadBps,
  richCheap,
}: VerdictCardProps) {
  const priceDelta =
    observedPrice !== null && fittedPrice !== null
      ? observedPrice - fittedPrice
      : null;

  const isRich = spreadBps < -1;
  const isCheap = spreadBps > 1;

  const accent = isRich
    ? "border-red-500/30 bg-red-500/5"
    : isCheap
      ? "border-emerald-500/30 bg-emerald-500/5"
      : "border-surface-700 bg-surface-800/40";

  const Icon = isRich ? TrendingDown : isCheap ? TrendingUp : Equal;
  const iconColor = isRich
    ? "text-red-400"
    : isCheap
      ? "text-emerald-400"
      : "text-surface-400";

  // One-line interpretation. Honest about the multiple possible causes.
  const explanation = isRich
    ? "Market is paying more than the fitted curve says is fair. Common drivers: on-the-run liquidity premium, scarcity in repo, a recent flight-to-quality bid, or the curve fit missing local idiosyncrasy. Worth investigating before assuming alpha."
    : isCheap
      ? "Market is paying less than the fitted curve says is fair. Common drivers: off-the-run discount, low liquidity, near a coupon payment, or genuine relative-value opportunity. Pair with a richer bond of similar maturity to harvest the spread."
      : "Trading right on the fitted curve. No relative-value signal here — this bond is priced consistently with the rest of the Treasury market.";

  return (
    <div className={cn("rounded-lg border p-4 space-y-3", accent)}>
      <div className="flex items-start gap-3">
        <div className={cn("mt-0.5", iconColor)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h4 className="text-sm font-semibold text-surface-100">Verdict</h4>
            {richCheap && (
              <Badge
                variant="outline"
                className={cn(
                  "text-2xs capitalize",
                  isRich
                    ? "text-red-400 border-red-400/30 bg-red-400/5"
                    : isCheap
                      ? "text-emerald-400 border-emerald-400/30 bg-emerald-400/5"
                      : "text-surface-500 border-surface-700",
                )}
              >
                {richCheap}
              </Badge>
            )}
          </div>

          {/* Side-by-side prices */}
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div className="rounded-md bg-surface-900/60 border border-surface-800 p-2.5">
              <p className="text-2xs uppercase tracking-widest text-surface-500">
                Observed
              </p>
              <p className="font-mono text-sm font-semibold text-surface-200 mt-0.5">
                {fmtPrice(observedPrice)}
              </p>
              <p className="text-2xs text-surface-500 mt-0.5">
                {fmtPct(observedYield, 4)} YTM
              </p>
            </div>
            <div className="rounded-md bg-surface-900/60 border border-surface-800 p-2.5">
              <p className="text-2xs uppercase tracking-widest text-surface-500">
                Fitted (curve)
              </p>
              <p className="font-mono text-sm font-semibold text-surface-200 mt-0.5">
                {fmtPrice(fittedPrice)}
              </p>
              <p className="text-2xs text-surface-500 mt-0.5">
                {fmtPct(fittedYield, 4)} YTM
              </p>
            </div>
          </div>

          {/* Delta + spread */}
          <div className="flex items-center gap-2 flex-wrap mt-3 text-xs">
            <span className="text-surface-500">Price Δ:</span>
            <span
              className={cn(
                "font-mono font-semibold",
                priceDelta === null
                  ? "text-surface-500"
                  : priceDelta > 0
                    ? "text-emerald-400"
                    : priceDelta < 0
                      ? "text-red-400"
                      : "text-surface-400",
              )}
            >
              {priceDelta === null
                ? "—"
                : `${priceDelta > 0 ? "+" : ""}${priceDelta.toFixed(4)}`}
            </span>
            <ArrowRight className="h-3 w-3 text-surface-600" />
            <span className="text-surface-500">Spread:</span>
            <span
              className={cn(
                "font-mono font-semibold",
                spreadBps > 0
                  ? "text-emerald-400"
                  : spreadBps < 0
                    ? "text-red-400"
                    : "text-surface-400",
              )}
            >
              {spreadBps > 0 ? "+" : ""}
              {spreadBps.toFixed(1)} bps
            </span>
          </div>

          {/* Plain-English read */}
          <p className="text-xs text-surface-300 leading-relaxed mt-3">
            {explanation}
          </p>
        </div>
      </div>
    </div>
  );
}
