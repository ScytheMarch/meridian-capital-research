/**
 * Duration and convexity measures for fixed-income securities.
 *
 * Macaulay Duration:
 *   D_mac = Σ [ t × PV(CFt) ] / P
 *         = Σ [ t × CFt / (1+y)^t ] / P
 *
 * Modified Duration:
 *   D_mod = D_mac / (1 + y/m)
 *   where m = compounding frequency per year.
 *
 * Dollar Duration (DV01-like):
 *   DD = D_mod × P
 *   (price change per 100 bps shift is DD × 0.01)
 *
 * Convexity:
 *   C = Σ [ t(t+1) × CFt / (1+y/m)^(t+2) ] / (P × m²)
 *   where t is measured in periods.
 *
 * Duration-convexity price approximation:
 *   ΔP/P ≈ −D_mod × Δy  +  ½ × C × (Δy)²
 *   ΔP   ≈ −DD × Δy     +  ½ × C × P × (Δy)²
 *
 * Effective Duration (for bonds with embedded options, using bumped prices):
 *   D_eff = (P₋ − P₊) / (2 × P₀ × Δy)
 */

import type {
  CompoundingFrequency,
  DurationInput,
  DurationResult,
  PriceApproximation,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Compute the price (PV) of a stream of cash flows. */
function computePrice(
  cashFlows: number[],
  times: number[],
  periodicYield: number,
  frequency: number
): number {
  return cashFlows.reduce((sum, cf, i) => {
    const t = times[i] * frequency; // convert years to periods
    const df = periodicYield === 0 ? 1 : Math.pow(1 + periodicYield, -t);
    return sum + cf * df;
  }, 0);
}

// ─────────────────────────────────────────────────────────────────────────────
// Core duration / convexity
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute Macaulay duration, modified duration, dollar duration, and convexity.
 *
 * All time inputs must be in years. Internally we convert to periods using
 * the compounding frequency.
 */
export function computeDuration(input: DurationInput): DurationResult {
  const { cashFlows, times, yield: annualYield, frequency } = input;

  if (cashFlows.length === 0 || times.length === 0) {
    throw new Error("cashFlows and times must be non-empty");
  }
  if (cashFlows.length !== times.length) {
    throw new Error("cashFlows and times must have the same length");
  }
  if (frequency <= 0) throw new Error("frequency must be positive");

  const periodicYield = annualYield / frequency;

  // Compute price if not supplied
  const price = input.price ?? computePrice(cashFlows, times, periodicYield, frequency);
  if (price <= 0) throw new Error("Price must be positive for duration computation");

  // Macaulay Duration numerator: Σ t × PV(CFt)  (t in years)
  // Convexity numerator:         Σ t_p(t_p+1) × CFt / (1+y_p)^(t_p+2)
  let macNumerator = 0;
  let convNumerator = 0;

  cashFlows.forEach((cf, i) => {
    const tYears = times[i];
    const tPeriods = tYears * frequency; // t in number of periods

    const df = periodicYield === 0 ? 1 : Math.pow(1 + periodicYield, -tPeriods);
    const pv = cf * df;

    macNumerator += tYears * pv; // weight by time in years

    // Convexity: uses period count (t_p × (t_p+1) / (1+y)^2)
    const convexFactor =
      periodicYield === 0
        ? tPeriods * (tPeriods + 1)
        : (tPeriods * (tPeriods + 1) * cf) / Math.pow(1 + periodicYield, tPeriods + 2);
    convNumerator += convexFactor;
  });

  const macaulayDuration = macNumerator / price;
  const modifiedDuration = macaulayDuration / (1 + annualYield / frequency);
  const dollarDuration = modifiedDuration * price;

  // Convexity in annual terms: divide by m²
  const convexity =
    periodicYield === 0
      ? convNumerator / (price * frequency * frequency)
      : convNumerator / (price * frequency * frequency);

  return {
    macaulayDuration,
    modifiedDuration,
    dollarDuration,
    convexity,
    price,
  };
}

/**
 * Duration-convexity price approximation.
 *
 * ΔP ≈ −P × D_mod × Δy  +  ½ × P × C × (Δy)²
 *
 * @param durationResult - Output from computeDuration.
 * @param yieldChange    - Change in yield (annual decimal, e.g. 0.01 = +100 bps).
 * @param exactPrice     - Optional: the exact repriced value for comparison.
 */
export function priceApproximation(
  durationResult: DurationResult,
  yieldChange: number,
  exactPrice?: number
): PriceApproximation {
  const { price, modifiedDuration, convexity } = durationResult;
  const dy = yieldChange;

  const durationOnly = price * (1 - modifiedDuration * dy);
  const durationConvexity = price * (1 - modifiedDuration * dy + 0.5 * convexity * dy * dy);

  return {
    durationApproximation: durationOnly,
    durationConvexityApproximation: durationConvexity,
    exactPrice,
    yieldChange,
  };
}

/**
 * Effective duration for bonds with optionality (e.g. callable bonds).
 *
 * Uses numerical differentiation with yield bumps:
 *   D_eff = (P₋ − P₊) / (2 × P₀ × Δy)
 *
 * @param priceDown  - Price after yield decreases by deltaY.
 * @param priceUp    - Price after yield increases by deltaY.
 * @param basePrice  - Price at the current yield.
 * @param deltaY     - Yield bump size (annual decimal, typically 0.0001 = 1 bp).
 */
export function effectiveDuration(
  priceDown: number,
  priceUp: number,
  basePrice: number,
  deltaY: number
): number {
  if (basePrice <= 0) throw new Error("basePrice must be positive");
  if (deltaY <= 0) throw new Error("deltaY must be positive");
  return (priceDown - priceUp) / (2 * basePrice * deltaY);
}

/**
 * Effective convexity using bumped prices.
 *
 * C_eff = (P₊ + P₋ − 2P₀) / (P₀ × Δy²)
 */
export function effectiveConvexity(
  priceDown: number,
  priceUp: number,
  basePrice: number,
  deltaY: number
): number {
  if (basePrice <= 0) throw new Error("basePrice must be positive");
  if (deltaY <= 0) throw new Error("deltaY must be positive");
  return (priceUp + priceDown - 2 * basePrice) / (basePrice * deltaY * deltaY);
}

/**
 * Compute DV01 (dollar value of 1 basis point).
 *
 * DV01 = D_mod × P × 0.0001
 *
 * This is the price change for a 1-basis-point (0.01%) increase in yield.
 */
export function dv01(modifiedDuration: number, price: number): number {
  return modifiedDuration * price * 0.0001;
}

/**
 * Compute duration for a simple annuity (equal cash flows).
 *
 * Closed-form Macaulay duration for an annuity:
 *
 *   D_mac = (1+y/m)/y  −  n/(m×[(1+y/m)^n − 1])
 *
 * where n = number of periods, m = frequency, y = annual yield.
 */
export function annuityDuration(
  annualYield: number,
  periods: number,
  frequency: number
): number {
  if (annualYield === 0) {
    // All cash flows equal; Macaulay duration = (n+1)/(2×m) years
    return ((periods + 1) / 2) / frequency;
  }
  const yp = annualYield / frequency;
  const term1 = (1 + yp) / annualYield;
  const term2 = periods / (frequency * (Math.pow(1 + yp, periods) - 1));
  return term1 - term2;
}

/**
 * Compute the full duration result for a standard coupon bond.
 *
 * This is a convenience wrapper that constructs the cash-flow arrays from
 * bond parameters and calls computeDuration.
 *
 * @param couponRate - Annual coupon rate (decimal).
 * @param faceValue  - Par value.
 * @param frequency  - Coupons per year.
 * @param periods    - Number of remaining coupon periods.
 * @param ytm        - Annual yield to maturity (decimal).
 */
export function bondDuration(
  couponRate: number,
  faceValue: number,
  frequency: number,
  periods: number,
  ytm: number
): DurationResult {
  if (periods <= 0) throw new Error("periods must be positive");

  const coupon = (couponRate * faceValue) / frequency;
  const cashFlows: number[] = [];
  const times: number[] = [];

  for (let t = 1; t <= periods; t++) {
    cashFlows.push(t === periods ? coupon + faceValue : coupon);
    times.push(t / frequency);
  }

  return computeDuration({ cashFlows, times, yield: ytm, frequency: frequency as CompoundingFrequency });
}
