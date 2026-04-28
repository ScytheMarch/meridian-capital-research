/**
 * Treasury Bill Analytics
 *
 * Computes bill-specific yield measures using correct conventions:
 *
 * 1. Bank Discount Yield (BDY):
 *    d = [(F - P) / F] × (360 / t)
 *    where F = face value, P = price, t = days to maturity
 *    Convention: 360-day year, based on face value
 *
 * 2. Bond Equivalent Yield (BEY):
 *    For t ≤ 182 days:
 *      BEY = [(F - P) / P] × (365 / t)
 *    For t > 182 days (coupon-equivalent method):
 *      BEY = [-2t/365 + 2√((t/365)² + (2t/365 - 1)(F/P - 1))] / (2t/365 - 1)
 *    Convention: 365-day year, based on purchase price
 *
 * 3. Money Market Yield (MMY, aka CD equivalent yield):
 *    MMY = 360 × d / (360 - t × d)
 *    where d = bank discount yield
 *    Alternatively: MMY = [(F - P) / P] × (360 / t)
 *    Convention: 360-day year, based on purchase price
 *
 * 4. Price-to-Par Discount:
 *    Discount = (100 - P) / 100
 *    (as a decimal; P is price per $100 face)
 */

import type { TreasurySecurity } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Yield Computations
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute Bank Discount Yield.
 *
 * d = [(F - P) / F] × (360 / t)
 *
 * @param price - Purchase price per $100 face
 * @param daysToMaturity - Days from settlement to maturity
 * @param faceValue - Face value (default $100)
 * @returns Bank discount yield as decimal
 */
export function bankDiscountYield(
  price: number,
  daysToMaturity: number,
  faceValue: number = 100
): number {
  if (daysToMaturity <= 0) throw new Error("daysToMaturity must be positive");
  if (faceValue <= 0) throw new Error("faceValue must be positive");
  if (price <= 0) throw new Error("price must be positive");

  return ((faceValue - price) / faceValue) * (360 / daysToMaturity);
}

/**
 * Compute Bond Equivalent Yield (coupon-equivalent yield).
 *
 * For t ≤ 182:
 *   BEY = [(F - P) / P] × (365 / t)
 *
 * For t > 182 (spans a coupon date, use quadratic formula):
 *   BEY = [-2t/365 + 2√((t/365)² + (2t/365 - 1)(F/P - 1))] / (2t/365 - 1)
 *
 * @param price - Purchase price per $100 face
 * @param daysToMaturity - Days from settlement to maturity
 * @param faceValue - Face value (default $100)
 * @returns Bond equivalent yield as decimal
 */
export function bondEquivalentYield(
  price: number,
  daysToMaturity: number,
  faceValue: number = 100
): number {
  if (daysToMaturity <= 0) throw new Error("daysToMaturity must be positive");
  if (price <= 0) throw new Error("price must be positive");

  if (daysToMaturity <= 182) {
    // Simple interest formula
    return ((faceValue - price) / price) * (365 / daysToMaturity);
  }

  // For bills with > 182 days (e.g., 52-week bills)
  // Quadratic formula approach
  const t = daysToMaturity;
  const ratio = t / 365;
  const twoRatioMinus1 = 2 * ratio - 1;

  if (twoRatioMinus1 === 0) {
    // Edge case: t exactly 182.5 days
    return ((faceValue - price) / price) * (365 / t);
  }

  const discriminant =
    ratio * ratio +
    twoRatioMinus1 * (faceValue / price - 1);

  if (discriminant < 0) {
    // Fallback to simple method
    return ((faceValue - price) / price) * (365 / t);
  }

  return (-2 * ratio + 2 * Math.sqrt(discriminant)) / twoRatioMinus1;
}

/**
 * Compute Money Market Yield (CD equivalent yield).
 *
 * MMY = [(F - P) / P] × (360 / t)
 *
 * Equivalently: MMY = 360 × d / (360 - t × d) where d = bank discount yield
 *
 * @param price - Purchase price per $100 face
 * @param daysToMaturity - Days from settlement to maturity
 * @param faceValue - Face value (default $100)
 * @returns Money market yield as decimal
 */
export function moneyMarketYield(
  price: number,
  daysToMaturity: number,
  faceValue: number = 100
): number {
  if (daysToMaturity <= 0) throw new Error("daysToMaturity must be positive");
  if (price <= 0) throw new Error("price must be positive");

  return ((faceValue - price) / price) * (360 / daysToMaturity);
}

/**
 * Compute all bill yield measures at once.
 */
export interface BillYields {
  bankDiscountYield: number;
  bondEquivalentYield: number;
  moneyMarketYield: number;
  /** Simple price discount from par: (100 - price) / 100 */
  priceDiscount: number;
}

export function computeBillYields(
  price: number,
  daysToMaturity: number,
  faceValue: number = 100
): BillYields {
  return {
    bankDiscountYield: bankDiscountYield(price, daysToMaturity, faceValue),
    bondEquivalentYield: bondEquivalentYield(price, daysToMaturity, faceValue),
    moneyMarketYield: moneyMarketYield(price, daysToMaturity, faceValue),
    priceDiscount: (faceValue - price) / faceValue,
  };
}

/**
 * Compute bill price from bank discount yield.
 *
 * P = F × [1 - d × (t/360)]
 *
 * @param discountYield - Bank discount yield as decimal
 * @param daysToMaturity - Days to maturity
 * @param faceValue - Face value (default $100)
 * @returns Price per $100 par
 */
export function priceFromBankDiscount(
  discountYield: number,
  daysToMaturity: number,
  faceValue: number = 100
): number {
  return faceValue * (1 - discountYield * (daysToMaturity / 360));
}

// ─────────────────────────────────────────────────────────────────────────────
// Enrichment — apply to TreasurySecurity[]
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Enrich Treasury Bill securities with all yield measures.
 *
 * Mutates the input array — adds bankDiscountYield, bondEquivalentYield,
 * moneyMarketYield fields to each bill.
 *
 * @param securities - Array of TreasurySecurity records (only bills are processed)
 * @returns The same array, mutated
 */
export function enrichBillYields(securities: TreasurySecurity[]): TreasurySecurity[] {
  for (const sec of securities) {
    if (sec.securityType !== "Bill") continue;

    const price = sec.eodPrice ?? sec.sellPrice ?? sec.buyPrice;
    if (price === null || sec.daysToMaturity <= 0) continue;

    try {
      const yields = computeBillYields(price, sec.daysToMaturity);
      sec.bankDiscountYield = yields.bankDiscountYield;
      sec.bondEquivalentYield = yields.bondEquivalentYield;
      sec.moneyMarketYield = yields.moneyMarketYield;

      // Use BEY as the primary YTM for bills (convention)
      sec.ytm = yields.bondEquivalentYield;
    } catch {
      // Skip bills with invalid data
    }
  }

  return securities;
}
