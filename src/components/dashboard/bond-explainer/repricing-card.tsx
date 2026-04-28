"use client";

/**
 * RepricingCard — collapsible per-bond repricing breakdown.
 *
 * Originally `BondPricingCard` on `/dashboard/rates/curve`. Extracted so the
 * relative-value drill-down can show the same cash-flow PV walkthrough for
 * any specific security on click.
 *
 * Header summarises the bond + the dirty price with a premium/par/discount
 * badge. Expanding the row reveals the cash-flow table with discount factors,
 * present values, and a running PV sum, plus a one-line explainer for the
 * status.
 *
 * The `priced` parameter is whatever `priceBond(...)` produced — same shape
 * everywhere, so the repricing card doesn't care whether it was priced at
 * the bond's auction YTM, the fitted curve yield, or anything else.
 */

import * as React from "react";
import {
  ChevronDown,
  ChevronUp,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  BondPriceResult,
  BondCashFlow,
} from "@/lib/finance";
import type { TreasurySecurity } from "@/lib/providers/treasury/types";

function fmtPct(v: number, digits = 4): string {
  return `${(v * 100).toFixed(digits)}%`;
}
function fmtPrice(v: number): string {
  return v.toFixed(6);
}

interface RepricingCardProps {
  /** Display tag — e.g. a maturity bucket "10Y" or a label like "FAIR-VALUE FIT". */
  bucket: string;
  security: TreasurySecurity;
  priced: BondPriceResult;
  /**
   * Optional: per-period spot rates (decimal) to display alongside each
   * cash flow. When supplied, an extra "Spot" column is rendered. The
   * `priced.cashFlowTable[i].discountFactor` is still used for the math —
   * this column is purely informational.
   */
  spotRatesByPeriod?: number[];
  /** Whether to start expanded. Default false. */
  defaultExpanded?: boolean;
  /** Override the YTM label in the header (default: security.ytm). */
  ytmOverride?: number;
  /** Override the "(auction)" tag next to the YTM. */
  ytmLabel?: string;
}

export function RepricingCard({
  bucket,
  security,
  priced,
  spotRatesByPeriod,
  defaultExpanded = false,
  ytmOverride,
  ytmLabel = "auction",
}: RepricingCardProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const ytmDisplay = ytmOverride ?? security.ytm ?? 0;
  const vsPar = priced.dirtyPrice - 100;
  const vsParAbs = Math.abs(vsPar);
  const status: "premium" | "discount" | "par" =
    vsParAbs < 0.25 ? "par" : vsPar > 0 ? "premium" : "discount";
  const StatusIcon =
    status === "premium"
      ? TrendingUp
      : status === "discount"
        ? TrendingDown
        : Minus;
  const statusColor =
    status === "premium"
      ? "text-emerald-400"
      : status === "discount"
        ? "text-amber-400"
        : "text-surface-400";
  const statusBg =
    status === "premium"
      ? "bg-emerald-500/10 border-emerald-500/30"
      : status === "discount"
        ? "bg-amber-500/10 border-amber-500/30"
        : "bg-surface-800 border-surface-700";
  const statusReason =
    status === "premium"
      ? "Coupon exceeds YTM — investors pay above par for the higher cash flows."
      : status === "discount"
        ? "Coupon is below YTM — price must fall so yield rises to market."
        : "Coupon ≈ YTM — priced at (or very near) par.";

  let running = 0;
  const withRunning = priced.cashFlowTable.map((row: BondCashFlow, i: number) => {
    running += row.presentValue;
    return {
      ...row,
      running,
      spot: spotRatesByPeriod?.[i] ?? null,
    };
  });

  const showSpot = !!spotRatesByPeriod && spotRatesByPeriod.length > 0;

  return (
    <div className="border border-surface-800 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-surface-800/40 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Badge
            variant="outline"
            className="text-2xs text-surface-400 border-surface-700 shrink-0"
          >
            {bucket}
          </Badge>
          <div className="min-w-0">
            <div className="text-sm text-surface-200 font-medium truncate">
              <span className="font-mono text-xs text-surface-400 mr-2">
                {security.cusip}
              </span>
              {fmtPct(security.couponRate, 3)} coupon · matures{" "}
              {security.maturityDate}
            </div>
            <div className="text-xs text-surface-500 mt-0.5">
              YTM {fmtPct(ytmDisplay, 3)} ·{" "}
              {security.yearsToMaturity.toFixed(2)} yrs to maturity
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-3">
          <Badge
            variant="outline"
            className={cn(
              "text-2xs font-mono",
              statusBg,
              statusColor,
              "border",
            )}
          >
            <StatusIcon className="h-3 w-3 mr-1" />
            {fmtPrice(priced.dirtyPrice)}
          </Badge>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-surface-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-surface-500" />
          )}
        </div>
      </button>
      {expanded && (
        <div className="px-4 pb-4 bg-surface-900/40 border-t border-surface-800 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 text-xs">
            <div>
              <span className="text-surface-500 block">Coupon rate</span>
              <span className="font-mono text-surface-200">
                {fmtPct(security.couponRate, 4)}
              </span>
            </div>
            <div>
              <span className="text-surface-500 block">Frequency</span>
              <span className="font-mono text-surface-200">
                Semi-annual (2/yr)
              </span>
            </div>
            <div>
              <span className="text-surface-500 block">Periods</span>
              <span className="font-mono text-surface-200">
                {priced.cashFlowTable.length}
              </span>
            </div>
            <div>
              <span className="text-surface-500 block">YTM ({ytmLabel})</span>
              <span className="font-mono text-surface-200">
                {fmtPct(ytmDisplay, 4)}
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-surface-800">
                  <th className="text-left py-2 pr-3 text-2xs font-medium text-surface-500">
                    Period
                  </th>
                  <th className="text-right py-2 px-3 text-2xs font-medium text-surface-500">
                    t (yrs)
                  </th>
                  <th className="text-right py-2 px-3 text-2xs font-medium text-surface-500">
                    Cash Flow
                  </th>
                  {showSpot && (
                    <th className="text-right py-2 px-3 text-2xs font-medium text-surface-500">
                      Spot
                    </th>
                  )}
                  <th className="text-right py-2 px-3 text-2xs font-medium text-surface-500">
                    Discount Factor
                  </th>
                  <th className="text-right py-2 px-3 text-2xs font-medium text-surface-500">
                    Present Value
                  </th>
                  <th className="text-right py-2 pl-3 text-2xs font-medium text-surface-500">
                    Σ PV
                  </th>
                </tr>
              </thead>
              <tbody>
                {withRunning.map((row) => (
                  <tr
                    key={row.period}
                    className="border-b border-surface-800/50 hover:bg-white/[0.02]"
                  >
                    <td className="py-1.5 pr-3 font-mono text-surface-300">
                      {row.period}
                    </td>
                    <td className="py-1.5 px-3 text-right font-mono text-surface-400">
                      {row.time.toFixed(2)}
                    </td>
                    <td className="py-1.5 px-3 text-right font-mono text-surface-200">
                      {row.cashFlow.toFixed(4)}
                    </td>
                    {showSpot && (
                      <td className="py-1.5 px-3 text-right font-mono text-violet-300">
                        {row.spot !== null ? fmtPct(row.spot, 4) : "—"}
                      </td>
                    )}
                    <td className="py-1.5 px-3 text-right font-mono text-surface-400">
                      {row.discountFactor.toFixed(6)}
                    </td>
                    <td className="py-1.5 px-3 text-right font-mono text-brand-300">
                      {row.presentValue.toFixed(6)}
                    </td>
                    <td className="py-1.5 pl-3 text-right font-mono text-surface-300">
                      {row.running.toFixed(6)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-surface-800/50">
                  <td
                    colSpan={showSpot ? 5 : 4}
                    className="py-2 pr-3 text-2xs uppercase tracking-wider text-surface-400 font-semibold"
                  >
                    Dirty price = Σ PV
                  </td>
                  <td
                    className="py-2 px-3 text-right font-mono text-emerald-300 font-semibold"
                    colSpan={2}
                  >
                    {fmtPrice(priced.dirtyPrice)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div
            className={cn(
              "flex items-start gap-2 rounded-lg px-3 py-2 border text-xs",
              statusBg,
            )}
          >
            <StatusIcon
              className={cn("h-4 w-4 shrink-0 mt-0.5", statusColor)}
            />
            <div>
              <span className={cn("font-semibold capitalize", statusColor)}>
                {status === "par" ? "At par" : `Trading at a ${status}`}
              </span>
              <span className="text-surface-400"> — {statusReason}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
