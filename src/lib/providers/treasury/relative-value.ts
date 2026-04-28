/**
 * Mispricing / Relative Value Engine
 *
 * Compares observed Treasury yields against an interpolated fitted curve
 * to identify rich/cheap securities.
 *
 * Methodology:
 * 1. Build a fitted yield curve from the "on-the-run" benchmark yields
 *    (e.g., FRED Constant Maturity Rates)
 * 2. Interpolate the fitted curve at each security's exact maturity
 * 3. Compute spread = observed yield − fitted yield (in bps)
 * 4. Classify: rich (negative spread), cheap (positive spread), fair (within threshold)
 *
 * Interpolation uses log-linear in discount factor space:
 *   ln(DF) interpolated linearly in maturity, then DF → yield
 * This is more accurate than linear yield interpolation for the term structure.
 */

import type { TreasurySecurity, YieldCurvePoint } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Interpolation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Log-linear interpolation in discount factor space.
 *
 * Given curve points {(t_i, y_i)}, compute D_i = exp(-y_i × t_i),
 * interpolate ln(D) linearly between bracketing points,
 * then convert back to yield.
 *
 * For extrapolation beyond the curve, uses flat extrapolation from the
 * nearest endpoint.
 */
export function interpolateYield(
  maturityYears: number,
  curvePoints: YieldCurvePoint[]
): number | null {
  if (curvePoints.length === 0) return null;
  if (curvePoints.length === 1) return curvePoints[0].yield;

  // Sort by maturity
  const sorted = [...curvePoints]
    .filter((p) => p.yield !== null && p.yield > 0)
    .sort((a, b) => a.maturityYears - b.maturityYears);

  if (sorted.length === 0) return null;

  // Flat extrapolation for out-of-range
  if (maturityYears <= sorted[0].maturityYears) {
    return sorted[0].yield;
  }
  if (maturityYears >= sorted[sorted.length - 1].maturityYears) {
    return sorted[sorted.length - 1].yield;
  }

  // Find bracketing points
  let lo = 0;
  let hi = sorted.length - 1;
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].maturityYears <= maturityYears && sorted[i + 1].maturityYears >= maturityYears) {
      lo = i;
      hi = i + 1;
      break;
    }
  }

  const t1 = sorted[lo].maturityYears;
  const t2 = sorted[hi].maturityYears;
  const y1 = sorted[lo].yield;
  const y2 = sorted[hi].yield;

  // Log-linear in DF space
  // DF = exp(-y × t), so ln(DF) = -y × t
  const lnDF1 = -y1 * t1;
  const lnDF2 = -y2 * t2;

  // Linear interpolation of ln(DF)
  const alpha = (maturityYears - t1) / (t2 - t1);
  const lnDF = lnDF1 + alpha * (lnDF2 - lnDF1);

  // Convert back: y = -ln(DF) / t
  if (maturityYears === 0) return y1;
  return -lnDF / maturityYears;
}

// ─────────────────────────────────────────────────────────────────────────────
// Relative Value Analysis
// ─────────────────────────────────────────────────────────────────────────────

/** Threshold in bps for classifying as rich/cheap vs fair. */
const FAIR_THRESHOLD_BPS = 3;

export interface RelativeValueResult {
  cusip: string;
  securityType: string;
  maturityDate: string;
  daysToMaturity: number;
  yearsToMaturity: number;
  /** Observed yield (from market pricing). */
  observedYield: number;
  /** Interpolated fitted yield from reference curve. */
  fittedYield: number;
  /** Spread in basis points (observed − fitted). +ve = cheap. */
  spreadBps: number;
  /** Classification. */
  richCheap: "rich" | "cheap" | "fair";
  /** Absolute spread for ranking. */
  absSpreadBps: number;
}

/**
 * Run relative value analysis across all securities.
 *
 * @param securities - Treasury securities with YTM populated
 * @param referenceCurve - Fitted/reference curve points (e.g., from FRED CMT)
 * @param thresholdBps - Threshold for rich/cheap classification (default: 3 bps)
 */
export function computeRelativeValue(
  securities: TreasurySecurity[],
  referenceCurve: YieldCurvePoint[],
  thresholdBps: number = FAIR_THRESHOLD_BPS
): RelativeValueResult[] {
  const results: RelativeValueResult[] = [];

  for (const sec of securities) {
    if (sec.ytm === null) continue;

    const fittedYield = interpolateYield(sec.yearsToMaturity, referenceCurve);
    if (fittedYield === null) continue;

    const spreadBps = (sec.ytm - fittedYield) * 10000;
    const absSpreadBps = Math.abs(spreadBps);

    let richCheap: "rich" | "cheap" | "fair";
    if (spreadBps < -thresholdBps) {
      richCheap = "rich";
    } else if (spreadBps > thresholdBps) {
      richCheap = "cheap";
    } else {
      richCheap = "fair";
    }

    results.push({
      cusip: sec.cusip,
      securityType: sec.securityType,
      maturityDate: sec.maturityDate,
      daysToMaturity: sec.daysToMaturity,
      yearsToMaturity: sec.yearsToMaturity,
      observedYield: sec.ytm,
      fittedYield,
      spreadBps: Math.round(spreadBps * 100) / 100,
      richCheap,
      absSpreadBps: Math.round(absSpreadBps * 100) / 100,
    });
  }

  // Sort by absolute spread descending (biggest mispricings first)
  results.sort((a, b) => b.absSpreadBps - a.absSpreadBps);

  return results;
}

/**
 * Enrich TreasurySecurity records with relative value data.
 *
 * Mutates the input — sets spreadToFitted and richCheap fields.
 */
export function enrichRelativeValue(
  securities: TreasurySecurity[],
  referenceCurve: YieldCurvePoint[],
  thresholdBps: number = FAIR_THRESHOLD_BPS
): void {
  for (const sec of securities) {
    if (sec.ytm === null) continue;

    const fittedYield = interpolateYield(sec.yearsToMaturity, referenceCurve);
    if (fittedYield === null) continue;

    const spreadBps = (sec.ytm - fittedYield) * 10000;
    sec.spreadToFitted = Math.round(spreadBps * 100) / 100;

    if (spreadBps < -thresholdBps) {
      sec.richCheap = "rich";
    } else if (spreadBps > thresholdBps) {
      sec.richCheap = "cheap";
    } else {
      sec.richCheap = "fair";
    }
  }
}
