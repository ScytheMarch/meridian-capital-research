/**
 * Forward rate computation from spot rates.
 *
 * No-arbitrage relationship between spot rates and forward rates:
 *
 *   (1 + s(T₂))^T₂ = (1 + s(T₁))^T₁ × (1 + f(T₁,T₂))^(T₂−T₁)
 *
 * Solving for the forward rate:
 *
 *   f(T₁, T₂) = [ (1+s(T₂))^T₂ / (1+s(T₁))^T₁ ]^(1/(T₂−T₁))  −  1
 *
 * Equivalently in terms of discount factors D(t) = 1/(1+s(t))^t:
 *
 *   f(T₁, T₂) = [ D(T₁) / D(T₂) ]^(1/(T₂−T₁))  −  1
 *
 * Continuously-compounded forward rate:
 *
 *   f_cc(T₁, T₂) = [s_cc(T₂)×T₂ − s_cc(T₁)×T₁] / (T₂ − T₁)
 */

import type { ForwardRate, SpotRate } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// One-period forward rates
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute the implied forward rate between two maturities.
 *
 * @param startSpot - Spot rate at T₁ (annual, as a decimal).
 * @param endSpot   - Spot rate at T₂ (annual, as a decimal).
 * @param T1        - Start of the forward period (years).
 * @param T2        - End of the forward period (years). Must be > T1.
 * @returns Forward rate and forward discount factor.
 */
export function forwardRate(
  startSpot: number,
  endSpot: number,
  T1: number,
  T2: number
): ForwardRate {
  if (T2 <= T1) throw new Error("T2 must be greater than T1");
  if (T1 < 0) throw new Error("T1 must be non-negative");

  const tau = T2 - T1; // length of the forward period

  // Accumulation factors
  const acc1 = Math.pow(1 + startSpot, T1);
  const acc2 = Math.pow(1 + endSpot, T2);

  // Forward discount factor over [T1, T2]
  const forwardDiscountFactor = acc1 / acc2;

  // Forward rate: solve for f such that (1+f)^tau = acc2/acc1
  const rate = Math.pow(acc2 / acc1, 1 / tau) - 1;

  return {
    startMaturity: T1,
    endMaturity: T2,
    forwardRate: rate,
    forwardDiscountFactor,
  };
}

/**
 * Compute the continuously-compounded forward rate between T1 and T2.
 *
 * f_cc(T₁,T₂) = [r_cc(T₂)×T₂ − r_cc(T₁)×T₁] / (T₂ − T₁)
 *
 * where r_cc(t) is the continuously-compounded spot rate at t.
 *
 * @param ccSpotT1 - Continuously-compounded spot rate at T1.
 * @param ccSpotT2 - Continuously-compounded spot rate at T2.
 */
export function continuousForwardRate(
  ccSpotT1: number,
  ccSpotT2: number,
  T1: number,
  T2: number
): number {
  if (T2 <= T1) throw new Error("T2 must be greater than T1");
  return (ccSpotT2 * T2 - ccSpotT1 * T1) / (T2 - T1);
}

// ─────────────────────────────────────────────────────────────────────────────
// Term structure of forward rates
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute the full forward-rate curve from a spot-rate curve.
 *
 * Returns the one-period forward rates: f(tₖ₋₁, tₖ) for each consecutive
 * pair of maturities. Also returns multi-period forward rates relative to
 * the first tenor (e.g. f(0, tₖ) is just the spot rate reaffirmed, while
 * f(t₁, tₖ) is the forward rate from the first tenor to tenor k).
 *
 * @param spotRates - Array of SpotRate objects sorted by maturity ascending.
 */
export function forwardRateCurve(spotRates: SpotRate[]): ForwardRate[] {
  if (spotRates.length < 2) {
    throw new Error("At least two spot rates are required");
  }

  const sorted = [...spotRates].sort((a, b) => a.maturity - b.maturity);
  const result: ForwardRate[] = [];

  // Insert an implicit T=0, s=0 point to get the first forward rate
  const withOrigin: SpotRate[] = [{ maturity: 0, spotRate: 0 }, ...sorted];

  for (let i = 1; i < withOrigin.length; i++) {
    const prev = withOrigin[i - 1];
    const curr = withOrigin[i];

    if (prev.maturity === 0) {
      // Forward rate from 0 to T is just the spot rate
      result.push({
        startMaturity: 0,
        endMaturity: curr.maturity,
        forwardRate: curr.spotRate,
        forwardDiscountFactor: Math.pow(1 + curr.spotRate, -curr.maturity),
      });
    } else {
      result.push(
        forwardRate(prev.spotRate, curr.spotRate, prev.maturity, curr.maturity)
      );
    }
  }

  return result;
}

/**
 * Compute multi-period forward rates from the spot-rate curve.
 *
 * Returns f(T_start, T_end) for all pairs where T_start and T_end are
 * drawn from the provided spot-rate maturities.
 *
 * @param spotRates - Spot-rate term structure (maturities in years).
 * @param startMaturity - Start of the forward period (years, must match a
 *                        maturity in spotRates or 0).
 */
export function multiPeriodForwardRates(
  spotRates: SpotRate[],
  startMaturity: number
): ForwardRate[] {
  const sorted = [...spotRates].sort((a, b) => a.maturity - b.maturity);

  let startSpot = 0;
  if (startMaturity > 0) {
    const match = sorted.find((s) => Math.abs(s.maturity - startMaturity) < 1e-9);
    if (!match) {
      throw new Error(
        `startMaturity ${startMaturity} not found in spotRates. ` +
          `Available: ${sorted.map((s) => s.maturity).join(", ")}`
      );
    }
    startSpot = match.spotRate;
  }

  return sorted
    .filter((s) => s.maturity > startMaturity + 1e-9)
    .map((s) => forwardRate(startSpot, s.spotRate, startMaturity, s.maturity));
}

/**
 * Convert a set of spot rates to par yields.
 *
 * The par yield for maturity T is the coupon rate c such that a bond with
 * coupon c and face value 1 prices at par:
 *
 *   1 = c × Σ D(tₖ)  +  D(T)
 *
 *   ⟹  c = (1 − D(T)) / Σ D(tₖ)
 *
 * @param spotRates  - Spot rates for each tenor.
 * @param frequency  - Coupon payments per year.
 */
export function spotRatesToParYields(
  spotRates: SpotRate[],
  frequency: 1 | 2 | 4 = 2
): { maturity: number; parYield: number }[] {
  const sorted = [...spotRates].sort((a, b) => a.maturity - b.maturity);

  return sorted.map(({ maturity }) => {
    const numPeriods = Math.round(maturity * frequency);
    const couponTimes = Array.from({ length: numPeriods }, (_, i) => (i + 1) / frequency);

    // Interpolate discount factors at coupon dates
    const dfs = couponTimes.map((t) => {
      // Linear interpolation in discount-factor space
      const dfT = interpolateSpotDF(t, sorted);
      return dfT;
    });

    const sumDFs = dfs.reduce((a, b) => a + b, 0);
    const dfT = dfs[dfs.length - 1]; // discount factor at maturity

    if (Math.abs(sumDFs) < 1e-12) return { maturity, parYield: 0 };

    // Par yield per period
    const couponPerPeriod = (1 - dfT) / sumDFs;
    const parYield = couponPerPeriod * frequency;

    return { maturity, parYield };
  });
}

/** Interpolate the discount factor at an arbitrary time from the spot curve. */
function interpolateSpotDF(t: number, sorted: SpotRate[]): number {
  // Exact match
  const exact = sorted.find((s) => Math.abs(s.maturity - t) < 1e-9);
  if (exact) return Math.pow(1 + exact.spotRate, -exact.maturity);

  // Below the first tenor
  if (t <= sorted[0].maturity) {
    return Math.pow(1 + sorted[0].spotRate, -t);
  }

  // Above the last tenor
  if (t >= sorted[sorted.length - 1].maturity) {
    const last = sorted[sorted.length - 1];
    return Math.pow(1 + last.spotRate, -t);
  }

  // Linear interpolation of spot rates, then discount
  for (let i = 0; i < sorted.length - 1; i++) {
    const s0 = sorted[i];
    const s1 = sorted[i + 1];
    if (t > s0.maturity && t < s1.maturity) {
      const w = (t - s0.maturity) / (s1.maturity - s0.maturity);
      const interpolatedSpot = s0.spotRate * (1 - w) + s1.spotRate * w;
      return Math.pow(1 + interpolatedSpot, -t);
    }
  }

  return 1; // fallback (should not reach here)
}
