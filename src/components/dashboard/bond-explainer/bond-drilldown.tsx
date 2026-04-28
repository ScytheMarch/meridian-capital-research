"use client";

/**
 * BondDrilldown — the full repricing chain for one specific Treasury security.
 *
 * Stacks the six explainer sections in story order:
 *
 *   1. BondIdentityStrip      — what bond are we looking at
 *   2. ParCurveMiniChart      — the live par curve, with this bond's tenor highlighted
 *   3. BootstrapStepCard list — par → spot derivation, bracketing nodes pre-expanded
 *   4. InterpolationCard      — how the bond's fitted yield was derived for *its* maturity
 *   5. RepricingCard          — discount each cash flow at the spot curve → fitted price
 *   6. VerdictCard            — observed vs fitted + plain-English read
 *
 * For Bills (zero-coupon, sub-2y) we skip steps 3 + 5: the par-yield bootstrap
 * doesn't extend below 2y, and bills don't have coupons to walk through. They
 * still get steps 1, 2, 4 (with extrapolation banner), and 6.
 */

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  bootstrapSpotRates,
  interpolateYieldAt,
  priceBond,
} from "@/lib/finance";
import type {
  BootstrapResult,
  ParYield,
} from "@/lib/finance";
import type {
  TreasurySecurity,
  YieldCurvePoint,
} from "@/lib/providers/treasury/types";
import { BondIdentityStrip } from "./bond-identity-strip";
import { ParCurveMiniChart } from "./par-curve-mini-chart";
import { BootstrapStepCard } from "./bootstrap-step-card";
import { InterpolationCard } from "./interpolation-card";
import { RepricingCard } from "./repricing-card";
import { VerdictCard } from "./verdict-card";

interface BondDrilldownProps {
  security: TreasurySecurity;
  /** Live par-yield points used for the bootstrap (and for the mini chart). */
  curvePoints: YieldCurvePoint[];
  /** Pre-computed bootstrap result (memoised once at the page level). */
  bootstrap: BootstrapResult;
  /** Subset of curve points used as bootstrap input. Drives section 4 layout. */
  bootstrapInput: ParYield[];
  /** Observed price (per $100 face) from the FedInvest feed. */
  observedPrice: number | null;
  /** Pre-computed by the page (so tooltip + table + drill-down all agree). */
  fittedPrice: number | null;
  /** Yield (decimal) implied by the relative-value engine's fitted curve. */
  fittedYield: number;
  /** Spread of the security to the fitted curve, in basis points. */
  spreadBps: number;
  /** Rich/cheap signal — drives accent colours on identity + verdict. */
  richCheap?: string;
}

export function BondDrilldown({
  security,
  curvePoints,
  bootstrap,
  bootstrapInput,
  observedPrice,
  fittedPrice,
  fittedYield,
  spreadBps,
  richCheap,
}: BondDrilldownProps) {
  // ── Derived data ────────────────────────────────────────────────────────────

  // Where on the bootstrap output does this bond's maturity land?
  const interp = React.useMemo(
    () => interpolateYieldAt(security.yearsToMaturity, bootstrap.spotRates),
    [security.yearsToMaturity, bootstrap.spotRates],
  );

  // Find the indices of the bootstrap steps that bracket this bond's maturity,
  // so we can pre-expand exactly those rows in the walkthrough.
  const bracketIndices = React.useMemo(() => {
    if (!interp.bracketed || !interp.bracketLow || !interp.bracketHigh)
      return new Set<number>();
    const idxLow = bootstrap.steps.findIndex(
      (s) => s.maturity === interp.bracketLow!.maturity,
    );
    const idxHigh = bootstrap.steps.findIndex(
      (s) => s.maturity === interp.bracketHigh!.maturity,
    );
    const set = new Set<number>();
    if (idxLow >= 0) set.add(idxLow);
    if (idxHigh >= 0) set.add(idxHigh);
    return set;
  }, [interp, bootstrap.steps]);

  // For coupon-bearing notes/bonds: reprice the bond at the fitted yield to
  // produce a cash-flow table for the RepricingCard. Also derive per-period
  // spot rates so the user sees how each cash flow's discount rate was sourced.
  const isCoupon =
    security.securityType !== "Bill" &&
    security.couponRate > 0 &&
    security.yearsToMaturity > 0;

  const repricingData = React.useMemo(() => {
    if (!isCoupon) return null;
    const periods = Math.max(1, Math.round(security.yearsToMaturity * 2));
    let priced;
    try {
      priced = priceBond({
        couponRate: security.couponRate,
        faceValue: 100,
        frequency: 2,
        periods,
        ytm: fittedYield,
      });
    } catch {
      return null;
    }
    // Per-period spot rates from the bootstrapped curve, indexed by period.
    const spotRatesByPeriod = priced.cashFlowTable.map((row) => {
      try {
        return interpolateYieldAt(row.time, bootstrap.spotRates).yield;
      } catch {
        return Number.NaN;
      }
    });
    return { priced, spotRatesByPeriod };
  }, [
    isCoupon,
    security.couponRate,
    security.yearsToMaturity,
    fittedYield,
    bootstrap.spotRates,
  ]);

  return (
    <div className="space-y-4 py-4 px-4 bg-surface-950/60 border-y border-violet-500/15">
      {/* ─── 1. Identity ─────────────────────────────────────────────────── */}
      <BondIdentityStrip
        security={security}
        observedPrice={observedPrice}
        richCheap={richCheap}
      />

      {/* ─── 2. Par curve mini chart ─────────────────────────────────────── */}
      <Card className="bg-surface-900/40 border-surface-800">
        <CardHeader className="pb-1">
          <CardTitle className="text-sm">Where this bond lives on the curve</CardTitle>
          <CardDescription className="text-xs">
            Live FRED par-yield curve. Vertical line marks this bond's exact
            time to maturity ({security.yearsToMaturity.toFixed(2)}y).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ParCurveMiniChart
            points={curvePoints}
            highlightMaturity={security.yearsToMaturity}
            highlightYield={fittedYield}
            highlightLabel={`${security.yearsToMaturity.toFixed(1)}y`}
          />
        </CardContent>
      </Card>

      {/* ─── 3. Bootstrap walkthrough (coupon bonds only) ────────────────── */}
      {isCoupon && bootstrap.steps.length > 0 && (
        <Card className="bg-surface-900/40 border-surface-800">
          <CardHeader className="pb-1">
            <CardTitle className="text-sm">Bootstrapping spot rates</CardTitle>
            <CardDescription className="text-xs">
              Each step strips one tenor's spot rate from the par-yield curve.
              The two nodes that bracket your bond ({security.yearsToMaturity.toFixed(2)}y) are pre-expanded.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {bootstrap.steps.map((step, i) => (
              <BootstrapStepCard
                key={step.maturity}
                step={step}
                index={i}
                defaultExpanded={bracketIndices.has(i)}
                highlighted={bracketIndices.has(i)}
              />
            ))}
          </CardContent>
        </Card>
      )}

      {/* ─── 4. Interpolation ────────────────────────────────────────────── */}
      <InterpolationCard
        maturityYears={security.yearsToMaturity}
        interp={interp}
      />

      {/* ─── 5. Repricing (coupon bonds only) ─────────────────────────────── */}
      {repricingData && (
        <Card className="bg-surface-900/40 border-surface-800">
          <CardHeader className="pb-1">
            <CardTitle className="text-sm">Discounting cash flows at the curve</CardTitle>
            <CardDescription className="text-xs">
              Each coupon and the principal at maturity are discounted at the
              fitted curve yield. The sum equals the fitted price.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RepricingCard
              bucket="FAIR-VALUE FIT"
              security={security}
              priced={repricingData.priced}
              spotRatesByPeriod={repricingData.spotRatesByPeriod}
              ytmOverride={fittedYield}
              ytmLabel="fitted curve"
              defaultExpanded
            />
          </CardContent>
        </Card>
      )}

      {/* ─── 6. Verdict ──────────────────────────────────────────────────── */}
      <VerdictCard
        observedPrice={observedPrice}
        fittedPrice={fittedPrice}
        observedYield={security.ytm ?? 0}
        fittedYield={fittedYield}
        spreadBps={spreadBps}
        richCheap={richCheap}
      />

      {/* Reference — bootstrap input transparency */}
      {isCoupon && bootstrapInput.length > 0 && (
        <p className="text-2xs text-surface-600 italic px-1">
          Bootstrap input: {bootstrapInput.length} par-yield nodes (
          {bootstrapInput.map((p) => `${p.maturity}y`).join(", ")}). Discount
          factors interpolated log-linearly between nodes.
        </p>
      )}
    </div>
  );
}
