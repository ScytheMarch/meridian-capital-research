/**
 * Bond pricing library.
 *
 * Conventions:
 *  - All rates are annual decimals (e.g. 0.05 = 5 %).
 *  - "periods" refers to the number of remaining coupon periods.
 *  - The periodic yield is ytm / frequency.
 *  - Dirty price = PV of all future cash flows.
 *  - Clean price = Dirty price − Accrued interest.
 */

import type {
  AccruedInterestInput,
  BondCashFlow,
  BondInput,
  BondPriceResult,
  CompoundingFrequency,
  DayCountConvention,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute the day-count fraction for accrued interest.
 *
 * For 30/360: each month is treated as 30 days, each year as 360.
 * For actual/actual: actual days elapsed / actual days in coupon period.
 * For actual/360 and actual/365: actual days / 360 or 365.
 */
function dayCountFraction(
  daysSinceLast: number,
  daysInPeriod: number,
  convention: DayCountConvention
): number {
  if (daysInPeriod <= 0) return 0;
  switch (convention) {
    case "30/360":
      // In a pure 30/360 world daysInPeriod = 180 for semi-annual.
      // We use the supplied values directly, assuming caller has applied 30/360 arithmetic.
      return daysSinceLast / daysInPeriod;
    case "actual/actual":
      return daysSinceLast / daysInPeriod;
    case "actual/360":
      return daysSinceLast / 360;
    case "actual/365":
      return daysSinceLast / 365;
    default:
      return daysSinceLast / daysInPeriod;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute accrued interest for a coupon bond.
 *
 * Accrued Interest = (coupon per period) × (days since last coupon / days in period)
 */
export function accruedInterest(input: AccruedInterestInput): number {
  const { couponRate, faceValue, frequency, daysSinceLastCoupon, daysInCouponPeriod } =
    input;
  if (daysInCouponPeriod <= 0) return 0;
  const couponPerPeriod = (couponRate * faceValue) / frequency;
  const fraction = daysSinceLastCoupon / daysInCouponPeriod;
  return couponPerPeriod * fraction;
}

/**
 * Price a fixed-rate coupon bond.
 *
 * The dirty (full) price is the present value of all future cash flows
 * discounted at the per-period yield y = ytm / frequency:
 *
 *   P_dirty = Σ_{t=1}^{N} C / (1+y)^t  +  F / (1+y)^N
 *
 * where C = couponRate × faceValue / frequency.
 *
 * Accrued interest is computed from the optional dayCount fields embedded
 * in the BondInput. If those fields are absent, accruedInterest defaults to 0.
 *
 * @param input - Bond specification.
 * @param daysSinceLastCoupon - Days elapsed since last coupon payment (for AI).
 * @param daysInCouponPeriod - Days in the current coupon period (for AI).
 * @returns Full pricing result including cash-flow table.
 */
export function priceBond(
  input: BondInput,
  daysSinceLastCoupon = 0,
  daysInCouponPeriod = 0
): BondPriceResult {
  const { couponRate, faceValue, frequency, periods, ytm, dayCount = "actual/actual" } =
    input;

  if (frequency <= 0) throw new Error("frequency must be positive");
  if (periods < 0) throw new Error("periods must be non-negative");
  if (faceValue <= 0) throw new Error("faceValue must be positive");

  const periodicYield = ytm / frequency;
  const couponPayment = (couponRate * faceValue) / frequency;

  const cashFlowTable: BondCashFlow[] = [];
  let dirtyPrice = 0;

  for (let t = 1; t <= periods; t++) {
    const cf = t === periods ? couponPayment + faceValue : couponPayment;
    const time = t / frequency;
    const discountFactor =
      periodicYield === 0 ? 1 : Math.pow(1 + periodicYield, -t);
    const pv = cf * discountFactor;
    dirtyPrice += pv;
    cashFlowTable.push({ period: t, time, cashFlow: cf, presentValue: pv, discountFactor });
  }

  // Handle zero-coupon / zero-period edge case
  if (periods === 0) {
    dirtyPrice = faceValue;
  }

  const ai =
    daysSinceLastCoupon > 0 && daysInCouponPeriod > 0
      ? accruedInterest({
          couponRate,
          faceValue,
          frequency,
          daysSinceLastCoupon,
          daysInCouponPeriod,
        })
      : 0;

  // For a bond purchased between coupon dates the dirty price already reflects
  // the next coupon in full; accrued interest is what the buyer owes the seller.
  const cleanPrice = dirtyPrice - ai;

  return {
    dirtyPrice,
    cleanPrice,
    accruedInterest: ai,
    cashFlowTable,
  };
}

/**
 * Present-value of a stream of cash flows discounted at a periodic rate.
 *
 * Useful standalone for irregular cash-flow schedules.
 *
 * @param cashFlows - Array of cash flow amounts.
 * @param times - Corresponding times in years.
 * @param annualRate - Annual discount rate (decimal).
 * @param frequency - Compounding frequency per year.
 */
export function pvCashFlows(
  cashFlows: number[],
  times: number[],
  annualRate: number,
  frequency: CompoundingFrequency = 1
): number {
  if (cashFlows.length !== times.length) {
    throw new Error("cashFlows and times must have the same length");
  }
  const periodicRate = annualRate / frequency;
  return cashFlows.reduce((sum, cf, i) => {
    const periods = times[i] * frequency;
    const df =
      periodicRate === 0 ? 1 : Math.pow(1 + periodicRate, -periods);
    return sum + cf * df;
  }, 0);
}

/**
 * Generate a full present-value cash-flow table for arbitrary cash flows.
 *
 * @param cashFlows - Cash flow amounts.
 * @param times - Time (years) of each cash flow.
 * @param annualRate - Annual discount rate.
 * @param frequency - Compounding frequency.
 */
export function pvCashFlowTable(
  cashFlows: number[],
  times: number[],
  annualRate: number,
  frequency: CompoundingFrequency = 1
): BondCashFlow[] {
  if (cashFlows.length !== times.length) {
    throw new Error("cashFlows and times must have the same length");
  }
  const periodicRate = annualRate / frequency;
  return cashFlows.map((cf, i) => {
    const t = times[i] * frequency;
    const discountFactor =
      periodicRate === 0 ? 1 : Math.pow(1 + periodicRate, -t);
    return {
      period: i + 1,
      time: times[i],
      cashFlow: cf,
      presentValue: cf * discountFactor,
      discountFactor,
    };
  });
}

/**
 * Price a zero-coupon bond.
 *
 * P = F / (1 + r)^n   where n is periods and r is the periodic rate.
 */
export function priceZeroCoupon(
  faceValue: number,
  annualRate: number,
  years: number,
  frequency: CompoundingFrequency = 2
): number {
  if (faceValue <= 0) throw new Error("faceValue must be positive");
  if (years < 0) throw new Error("years must be non-negative");
  const n = years * frequency;
  const r = annualRate / frequency;
  if (r === 0) return faceValue;
  return faceValue / Math.pow(1 + r, n);
}

/**
 * Compute the current yield of a bond (annual coupon / clean price).
 */
export function currentYield(
  couponRate: number,
  faceValue: number,
  cleanPrice: number
): number {
  if (cleanPrice <= 0) throw new Error("cleanPrice must be positive");
  return (couponRate * faceValue) / cleanPrice;
}

/**
 * Compute the approximate (Approximation Formula) YTM.
 *
 * YTM ≈ [C + (F - P) / N] / [(F + P) / 2]
 *
 * This is a rough estimate; use the ytm.ts solvers for precision.
 */
export function approximateYTM(
  couponPaymentPerPeriod: number,
  faceValue: number,
  price: number,
  periods: number
): number {
  if (periods <= 0) throw new Error("periods must be positive");
  const numerator = couponPaymentPerPeriod + (faceValue - price) / periods;
  const denominator = (faceValue + price) / 2;
  if (denominator === 0) return 0;
  return numerator / denominator;
}
