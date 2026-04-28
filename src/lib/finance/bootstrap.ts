/**
 * Spot-rate bootstrapping from par yields.
 *
 * Given a sequence of par yields P(t₁), P(t₂), …, P(tₙ) where each par
 * yield is the coupon rate that makes a bond price equal to par (100), we
 * iteratively solve for the spot (zero-coupon) rates s(t₁), s(t₂), …, s(tₙ).
 *
 * Bootstrapping equation (annual coupons, semi-annual generalises similarly):
 *
 *   For maturity tₙ with par yield pₙ:
 *
 *     100 = Σ_{k=1}^{n-1} [ pₙ × 100 × D(tₖ) ]  +  (1 + pₙ) × 100 × D(tₙ)
 *
 *   where D(tₖ) = 1 / (1 + s(tₖ))^tₖ  is the discount factor.
 *
 *   Solving for D(tₙ):
 *
 *     D(tₙ) = [1 − pₙ × Σ_{k=1}^{n-1} D(tₖ)] / (1 + pₙ)
 *
 *   And then:  s(tₙ) = D(tₙ)^(−1/tₙ) − 1
 *
 * The first tenor uses a direct inversion:
 *
 *   D(t₁) = 1 / (1 + p₁)^t₁  →  s(t₁) = p₁  (for t₁ = 1 year)
 *   (For t₁ < 1 year this is approximated as a money-market convention.)
 */

import type {
  BootstrapResult,
  BootstrapStep,
  ParYield,
  SpotRate,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Interpolate discount factors between two known maturities.
 *
 * Uses log-linear interpolation in discount factor space:
 *   ln(DF) is linearly interpolated in maturity, then exponentiated.
 *
 * This is equivalent to assuming a constant forward rate between
 * the bracketing maturities — more accurate than linear DF interpolation,
 * which implicitly assumes a declining forward rate between nodes.
 */
function interpolateDiscountFactor(
  maturity: number,
  knownMaturities: number[],
  knownDFs: number[]
): number {
  for (let i = 0; i < knownMaturities.length - 1; i++) {
    const t0 = knownMaturities[i];
    const t1 = knownMaturities[i + 1];
    if (maturity >= t0 && maturity <= t1) {
      const w = (maturity - t0) / (t1 - t0);
      // Log-linear: interpolate ln(DF), then exponentiate
      const lnDF0 = Math.log(knownDFs[i]);
      const lnDF1 = Math.log(knownDFs[i + 1]);
      return Math.exp(lnDF0 * (1 - w) + lnDF1 * w);
    }
  }
  // Extrapolation (flat forward from nearest endpoint)
  if (maturity < knownMaturities[0]) {
    // Extrapolate using the first point's implied zero rate
    const lnDF0 = Math.log(knownDFs[0]);
    const rate = -lnDF0 / knownMaturities[0];
    return Math.exp(-rate * maturity);
  }
  // Long end: flat forward from last two points
  const n = knownMaturities.length;
  if (n >= 2) {
    const lnDFn1 = Math.log(knownDFs[n - 2]);
    const lnDFn = Math.log(knownDFs[n - 1]);
    const fwd = -(lnDFn - lnDFn1) / (knownMaturities[n - 1] - knownMaturities[n - 2]);
    return Math.exp(Math.log(knownDFs[n - 1]) - fwd * (maturity - knownMaturities[n - 1]));
  }
  return knownDFs[n - 1];
}

/**
 * For the bootstrapping summation we need D(tₖ) for each intermediate coupon
 * date k < n. When the par yield tenor grid matches the coupon frequency we
 * already have these. When it does not, we interpolate.
 */
function buildIntermediateDFs(
  couponTimes: number[],
  knownMaturities: number[],
  knownDFs: number[]
): number[] {
  return couponTimes.map((t) =>
    interpolateDiscountFactor(t, knownMaturities, knownDFs)
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Bootstrap spot rates from par yields.
 *
 * @param parYields - Array of (maturity, parYield) pairs, sorted ascending by
 *                    maturity. Maturities are in years. Par yields are annual
 *                    decimals (0.05 = 5 %).
 * @param frequency - Coupon payments per year (1 = annual, 2 = semi-annual).
 *                    Determines the intermediate coupon dates used in the
 *                    summation.
 * @returns Spot rates, discount factors, and a step-by-step explanation.
 */
export function bootstrapSpotRates(
  parYields: ParYield[],
  frequency: 1 | 2 | 4 = 2
): BootstrapResult {
  if (parYields.length === 0) {
    throw new Error("parYields must not be empty");
  }

  // Sort by maturity ascending
  const sorted = [...parYields].sort((a, b) => a.maturity - b.maturity);

  const spotRates: SpotRate[] = [];
  const discountFactors: { maturity: number; discountFactor: number }[] = [];
  const steps: BootstrapStep[] = [];

  const knownMaturities: number[] = [];
  const knownDFs: number[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const { maturity, parYield } = sorted[i];
    const couponPerPeriod = parYield / frequency;

    // Build the list of intermediate coupon dates: 1/freq, 2/freq, … up to maturity
    const numPeriods = Math.round(maturity * frequency);
    const couponTimes: number[] = [];
    for (let p = 1; p <= numPeriods; p++) {
      couponTimes.push(p / frequency);
    }

    // Sub-coupon-period tenors (e.g. 1M, 3M when frequency=2) are discount
    // bills, not coupon bonds — the par-yield bootstrap formula doesn't
    // apply because the bond pays no coupons before maturity. Switch to the
    // simple money-market convention: P = 100 / (1 + r·t), giving the
    // implied annually-compounded zero rate.
    //
    // Without this branch, a 3M par yield of 3.69% would produce a 7.59%
    // spot — the algorithm "annualises" a half-period coupon four times and
    // doubles the rate.
    const isSubPeriod = maturity < 1 / frequency - 1e-9;

    if (isSubPeriod) {
      const df = 1 / (1 + parYield * maturity);
      const spotRate = Math.pow(df, -1 / maturity) - 1;

      knownMaturities.push(maturity);
      knownDFs.push(df);
      spotRates.push({ maturity, spotRate });
      discountFactors.push({ maturity, discountFactor: df });

      steps.push({
        maturity,
        parYield,
        spotRate,
        discountFactor: df,
        explanation:
          `Maturity ${maturity}y (sub-coupon-period — treated as a discount bill, ` +
          `not a coupon bond): D(${maturity}) = 1 / (1 + ${(parYield * 100).toFixed(4)}% × ${maturity}) ` +
          `= ${df.toFixed(8)}. Spot rate s(${maturity}) = D^(-1/${maturity}) − 1 = ` +
          `${(spotRate * 100).toFixed(6)}%.`,
      });
    } else if (i === 0) {
      // First coupon-period tenor: direct inversion.
      // For t = 1/freq the par yield equals the spot rate.
      const df = Math.pow(1 + parYield / frequency, -numPeriods);
      const spotRate = Math.pow(df, -1 / maturity) - 1;

      knownMaturities.push(maturity);
      knownDFs.push(df);
      spotRates.push({ maturity, spotRate });
      discountFactors.push({ maturity, discountFactor: df });

      steps.push({
        maturity,
        parYield,
        spotRate,
        discountFactor: df,
        explanation:
          `Maturity ${maturity}y (first tenor): spot rate is solved directly from ` +
          `the par yield. D(${maturity}) = 1/(1+${(parYield * 100).toFixed(4)}%/${frequency})^${numPeriods} ` +
          `= ${df.toFixed(8)}. ` +
          `Spot rate s(${maturity}) = D^(-1/${maturity}) - 1 = ${(spotRate * 100).toFixed(6)}%.`,
      });
    } else {
      // Intermediate coupon dates excluding the final one
      const intermediateTimes = couponTimes.slice(0, -1);

      // Get discount factors for intermediate dates (interpolated if needed)
      const intermediateDFs = buildIntermediateDFs(
        intermediateTimes,
        knownMaturities,
        knownDFs
      );

      // Sum: Σ couponPerPeriod × D(tₖ)  for k = 1 … n-1
      const couponPVSum = intermediateDFs.reduce(
        (acc, df) => acc + couponPerPeriod * df,
        0
      );

      // Bootstrap equation: D(tₙ) = (1 − couponPVSum) / (1 + couponPerPeriod)
      const df = (1 - couponPVSum) / (1 + couponPerPeriod);

      if (df <= 0) {
        throw new Error(
          `Bootstrapping produced a non-positive discount factor (${df.toFixed(8)}) ` +
            `at maturity ${maturity}y. Check that par yields are consistent and ascending.`
        );
      }

      const spotRate = Math.pow(df, -1 / maturity) - 1;

      knownMaturities.push(maturity);
      knownDFs.push(df);
      spotRates.push({ maturity, spotRate });
      discountFactors.push({ maturity, discountFactor: df });

      const couponStr = (couponPerPeriod * 100).toFixed(4);
      const sumStr = couponPVSum.toFixed(8);

      steps.push({
        maturity,
        parYield,
        spotRate,
        discountFactor: df,
        explanation:
          `Maturity ${maturity}y: par yield = ${(parYield * 100).toFixed(4)}%, ` +
          `periodic coupon = ${couponStr}%. ` +
          `Sum of discounted intermediate coupons = Σ ${couponStr}% × D(tₖ) = ${sumStr}. ` +
          `Bootstrap: D(${maturity}) = (1 − ${sumStr}) / (1 + ${couponStr}%) = ${df.toFixed(8)}. ` +
          `Spot rate s(${maturity}) = ${df.toFixed(8)}^(-1/${maturity}) − 1 = ${(spotRate * 100).toFixed(6)}%.`,
      });
    }
  }

  return { spotRates, discountFactors, steps };
}

/**
 * Convert spot rates to discount factors.
 *
 * D(t) = 1 / (1 + s(t))^t
 */
export function spotRatesToDiscountFactors(
  spotRates: SpotRate[]
): { maturity: number; discountFactor: number }[] {
  return spotRates.map(({ maturity, spotRate }) => ({
    maturity,
    discountFactor: Math.pow(1 + spotRate, -maturity),
  }));
}

/**
 * Convert discount factors to continuously-compounded spot rates.
 *
 * s_cc(t) = −ln(D(t)) / t
 */
export function discountFactorsToContinuousSpotRates(
  discountFactors: { maturity: number; discountFactor: number }[]
): SpotRate[] {
  return discountFactors.map(({ maturity, discountFactor }) => {
    if (discountFactor <= 0) throw new Error("Discount factor must be positive");
    return {
      maturity,
      spotRate: -Math.log(discountFactor) / maturity,
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Arbitrary-maturity interpolation
// ─────────────────────────────────────────────────────────────────────────────

export interface InterpolatedYield {
  /** Annually-compounded spot rate at the requested maturity. */
  yield: number;
  /** Implied discount factor: D(t) = (1 + yield)^(-t). */
  discountFactor: number;
  /** Bracketing curve node below the requested maturity (if any). */
  bracketLow: SpotRate | null;
  /** Bracketing curve node above the requested maturity (if any). */
  bracketHigh: SpotRate | null;
  /** 0 = at bracketLow, 1 = at bracketHigh. NaN if no bracket. */
  alpha: number;
  /** True when the requested maturity sits between two known nodes. False
   *  on either side of the curve — caller can flag this as extrapolation. */
  bracketed: boolean;
}

/**
 * Interpolate a spot rate at an arbitrary maturity from a bootstrapped curve.
 *
 * Uses the same log-linear discount-factor scheme as the internal bootstrap
 * helpers — equivalent to assuming a constant forward rate between bracketing
 * nodes, more accurate than linear-in-yield interpolation. The returned yield
 * is **annually compounded** so it round-trips cleanly through
 * `spotRatesToDiscountFactors` and `bootstrapSpotRates`.
 *
 * Beyond the curve range we extrapolate:
 *   - Below the first node: assume a flat forward equal to the first
 *     node's annualised yield. Returns `bracketed: false`.
 *   - Above the last node: extrapolate the implied forward from the last two
 *     nodes (matches `interpolateDiscountFactor`'s tail behaviour). Returns
 *     `bracketed: false`.
 */
export function interpolateYieldAt(
  maturityYears: number,
  spotRates: SpotRate[],
): InterpolatedYield {
  if (!Number.isFinite(maturityYears) || maturityYears <= 0) {
    throw new Error("interpolateYieldAt: maturityYears must be positive");
  }
  if (spotRates.length === 0) {
    throw new Error("interpolateYieldAt: spotRates must not be empty");
  }

  // Sort once (defensive) and project to (maturity, DF) pairs.
  const sorted = [...spotRates].sort((a, b) => a.maturity - b.maturity);
  const knownMats = sorted.map((s) => s.maturity);
  const knownDFs = sorted.map((s) => Math.pow(1 + s.spotRate, -s.maturity));

  // Find a bracketing pair if one exists (within range).
  let bracketLow: SpotRate | null = null;
  let bracketHigh: SpotRate | null = null;
  let alpha = NaN;
  let bracketed = false;

  for (let i = 0; i < sorted.length - 1; i++) {
    if (maturityYears >= knownMats[i] && maturityYears <= knownMats[i + 1]) {
      bracketLow = sorted[i];
      bracketHigh = sorted[i + 1];
      alpha =
        (maturityYears - knownMats[i]) /
        (knownMats[i + 1] - knownMats[i]);
      bracketed = true;
      break;
    }
  }

  // Reuse the existing log-linear DF interpolator (handles extrapolation too).
  const df = interpolateDiscountFactor(maturityYears, knownMats, knownDFs);
  if (!(df > 0)) {
    throw new Error("interpolateYieldAt: discount factor non-positive");
  }
  // Convert DF back to annually-compounded yield.
  const yieldAnn = Math.pow(df, -1 / maturityYears) - 1;

  return {
    yield: yieldAnn,
    discountFactor: df,
    bracketLow,
    bracketHigh,
    alpha,
    bracketed,
  };
}
