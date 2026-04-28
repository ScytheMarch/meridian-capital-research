"use client";

/**
 * InterpolationCard — Section 4 of the relative-value drill-down.
 *
 * Bridges the bootstrap walkthrough (which produces spot rates only at the
 * curve's known nodes) and the bond's *actual* maturity (e.g. 25.74 years).
 * Shows which two nodes bracket the bond, the log-linear discount-factor
 * formula that produces the interpolated yield, and the resulting fitted
 * yield in plain language.
 *
 * Renders an "extrapolation" note if the requested maturity falls outside
 * the curve range (typical for bills, where the spot bootstrap may only
 * span 2y–30y).
 */

import * as React from "react";
import { GitBranch } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InterpolatedYield } from "@/lib/finance";

interface InterpolationCardProps {
  /** Years to maturity of the bond being repriced. */
  maturityYears: number;
  /** Result of `interpolateYieldAt(maturityYears, spotRates)`. */
  interp: InterpolatedYield;
}

function fmtPct(v: number, digits = 4): string {
  return `${(v * 100).toFixed(digits)}%`;
}
function fmtDF(v: number): string {
  return v.toFixed(8);
}
function fmtYears(v: number): string {
  return v.toFixed(2) + "y";
}

export function InterpolationCard({
  maturityYears,
  interp,
}: InterpolationCardProps) {
  const { yield: yieldOut, discountFactor, bracketLow, bracketHigh, alpha, bracketed } =
    interp;

  return (
    <div className="rounded-lg border border-surface-800 bg-surface-900/40 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <div className="h-7 w-7 rounded-md bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
          <GitBranch className="h-3.5 w-3.5 text-violet-300" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-surface-100">
            Interpolating to your bond's maturity
          </h4>
          <p className="text-xs text-surface-500">
            The bootstrap gave us spot rates at fixed nodes. This bond matures{" "}
            <span className="text-surface-300">
              {fmtYears(maturityYears)}
            </span>{" "}
            — between two of those nodes, so we interpolate.
          </p>
        </div>
      </div>

      {bracketed && bracketLow && bracketHigh ? (
        <div className="space-y-3">
          {/* Bracket card */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md border border-surface-800 bg-surface-800/40 p-3">
              <p className="text-2xs uppercase tracking-widest text-surface-500 mb-1">
                Lower node
              </p>
              <p className="text-sm font-mono text-surface-200">
                {fmtYears(bracketLow.maturity)} ·{" "}
                <span className="text-violet-300">
                  {fmtPct(bracketLow.spotRate, 4)}
                </span>
              </p>
              <p className="text-2xs text-surface-500 mt-0.5">
                DF = {fmtDF(Math.pow(1 + bracketLow.spotRate, -bracketLow.maturity))}
              </p>
            </div>
            <div className="rounded-md border border-surface-800 bg-surface-800/40 p-3">
              <p className="text-2xs uppercase tracking-widest text-surface-500 mb-1">
                Upper node
              </p>
              <p className="text-sm font-mono text-surface-200">
                {fmtYears(bracketHigh.maturity)} ·{" "}
                <span className="text-violet-300">
                  {fmtPct(bracketHigh.spotRate, 4)}
                </span>
              </p>
              <p className="text-2xs text-surface-500 mt-0.5">
                DF ={" "}
                {fmtDF(Math.pow(1 + bracketHigh.spotRate, -bracketHigh.maturity))}
              </p>
            </div>
          </div>

          {/* Math */}
          <div className="rounded-md border border-violet-500/20 bg-violet-500/[0.04] p-3 font-mono text-xs text-surface-300 leading-relaxed">
            <div className="text-2xs uppercase tracking-widest text-violet-300/80 mb-2">
              Log-linear DF interpolation
            </div>
            <p>
              α = ({fmtYears(maturityYears)} − {fmtYears(bracketLow.maturity)})
              / ({fmtYears(bracketHigh.maturity)} −{" "}
              {fmtYears(bracketLow.maturity)}) ={" "}
              <span className="text-violet-300">{alpha.toFixed(4)}</span>
            </p>
            <p className="mt-1">
              ln(DF<sub>{maturityYears.toFixed(2)}</sub>) = (1 − α)·ln(DF
              <sub>low</sub>) + α·ln(DF<sub>high</sub>)
            </p>
            <p className="mt-1">
              DF<sub>{maturityYears.toFixed(2)}</sub> ={" "}
              <span className="text-violet-300">{fmtDF(discountFactor)}</span>
            </p>
            <p className="mt-1">
              spot<sub>{maturityYears.toFixed(2)}</sub> = DF
              <sup>−1/t</sup> − 1 ={" "}
              <span className="font-semibold text-emerald-300">
                {fmtPct(yieldOut, 4)}
              </span>
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-amber-500/25 bg-amber-500/[0.06] p-3 space-y-2">
          <p className="text-xs text-amber-300 font-semibold">
            Outside the bootstrap range
          </p>
          <p className="text-xs text-amber-200/85 leading-relaxed">
            This bond's maturity sits beyond the par-curve nodes, so we
            extrapolated using the closest segment's implied forward rate.
            Interpretation is the same — fitted yield ={" "}
            <span className="font-mono font-semibold">
              {fmtPct(yieldOut, 4)}
            </span>{" "}
            (DF = {fmtDF(discountFactor)}) — but the further out you go, the
            more the figure depends on the model rather than observed market
            data.
          </p>
        </div>
      )}
    </div>
  );
}
