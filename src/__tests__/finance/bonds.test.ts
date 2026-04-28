import { describe, it, expect } from 'vitest';
import {
  priceBond,
  priceZeroCoupon,
  accruedInterest,
  pvCashFlows,
  currentYield,
  approximateYTM,
} from '@/lib/finance/bonds';
import type { BondInput } from '@/lib/finance/types';

describe('priceBond', () => {
  it('prices a par bond at par when coupon rate equals YTM', () => {
    // A bond where coupon rate = YTM must price at face value
    const input: BondInput = {
      couponRate: 0.06,
      faceValue: 1000,
      frequency: 2,
      periods: 10,
      ytm: 0.06,
    };
    const result = priceBond(input);
    expect(result.dirtyPrice).toBeCloseTo(1000, 4);
  });

  it('prices a premium bond above par when coupon rate > YTM', () => {
    const input: BondInput = {
      couponRate: 0.08,
      faceValue: 1000,
      frequency: 2,
      periods: 10,
      ytm: 0.05,
    };
    const result = priceBond(input);
    expect(result.dirtyPrice).toBeGreaterThan(1000);
  });

  it('prices a discount bond below par when coupon rate < YTM', () => {
    const input: BondInput = {
      couponRate: 0.04,
      faceValue: 1000,
      frequency: 2,
      periods: 10,
      ytm: 0.07,
    };
    const result = priceBond(input);
    expect(result.dirtyPrice).toBeLessThan(1000);
  });

  it('produces a cash flow table with the correct number of entries', () => {
    const input: BondInput = {
      couponRate: 0.05,
      faceValue: 1000,
      frequency: 2,
      periods: 6,
      ytm: 0.05,
    };
    const result = priceBond(input);
    expect(result.cashFlowTable).toHaveLength(6);
  });

  it('returns the correct period index on each cash flow row', () => {
    const input: BondInput = {
      couponRate: 0.05,
      faceValue: 1000,
      frequency: 2,
      periods: 4,
      ytm: 0.05,
    };
    const result = priceBond(input);
    result.cashFlowTable.forEach((row, idx) => {
      expect(row.period).toBe(idx + 1);
    });
  });

  it('last cash flow includes face value repayment', () => {
    const faceValue = 1000;
    const couponRate = 0.06;
    const frequency = 2;
    const periods = 4;
    const input: BondInput = { couponRate, faceValue, frequency, periods, ytm: 0.06 };
    const result = priceBond(input);
    const lastCF = result.cashFlowTable[periods - 1];
    const expectedCoupon = (couponRate * faceValue) / frequency;
    expect(lastCF.cashFlow).toBeCloseTo(expectedCoupon + faceValue, 6);
  });

  it('cleanPrice equals dirtyPrice when there is no accrued interest', () => {
    const input: BondInput = {
      couponRate: 0.05,
      faceValue: 1000,
      frequency: 2,
      periods: 8,
      ytm: 0.05,
    };
    // No daysSinceLastCoupon supplied, so accrued interest = 0
    const result = priceBond(input);
    expect(result.accruedInterest).toBe(0);
    expect(result.cleanPrice).toBeCloseTo(result.dirtyPrice, 10);
  });

  it('computes accrued interest and adjusts clean price when on settlement date between coupons', () => {
    const input: BondInput = {
      couponRate: 0.06,
      faceValue: 1000,
      frequency: 2,
      periods: 10,
      ytm: 0.06,
    };
    // Half of the coupon period has elapsed
    const result = priceBond(input, 90, 180);
    const expectedAI = ((0.06 * 1000) / 2) * (90 / 180);
    expect(result.accruedInterest).toBeCloseTo(expectedAI, 4);
    expect(result.cleanPrice).toBeCloseTo(result.dirtyPrice - result.accruedInterest, 6);
  });

  it('handles zero-coupon edge case (periods = 0) returning face value', () => {
    const input: BondInput = {
      couponRate: 0.05,
      faceValue: 1000,
      frequency: 2,
      periods: 0,
      ytm: 0.05,
    };
    const result = priceBond(input);
    expect(result.dirtyPrice).toBe(1000);
    expect(result.cashFlowTable).toHaveLength(0);
  });

  it('throws when frequency is non-positive', () => {
    const input = {
      couponRate: 0.05,
      faceValue: 1000,
      frequency: 0 as 1,
      periods: 10,
      ytm: 0.05,
    };
    expect(() => priceBond(input)).toThrow();
  });
});

describe('priceZeroCoupon', () => {
  it('prices a zero-coupon bond correctly', () => {
    // P = F / (1 + r/freq)^(years * freq)
    // With freq=2, r=0.06, years=5, F=1000:
    // P = 1000 / (1.03)^10
    const expected = 1000 / Math.pow(1.03, 10);
    const result = priceZeroCoupon(1000, 0.06, 5, 2);
    expect(result).toBeCloseTo(expected, 6);
  });

  it('returns face value when annual rate is zero', () => {
    const result = priceZeroCoupon(1000, 0, 5, 2);
    expect(result).toBe(1000);
  });

  it('prices increase as time to maturity decreases', () => {
    const p5 = priceZeroCoupon(1000, 0.05, 5, 2);
    const p3 = priceZeroCoupon(1000, 0.05, 3, 2);
    expect(p3).toBeGreaterThan(p5);
  });

  it('throws for non-positive face value', () => {
    expect(() => priceZeroCoupon(0, 0.05, 5)).toThrow();
  });

  it('throws for negative years', () => {
    expect(() => priceZeroCoupon(1000, 0.05, -1)).toThrow();
  });
});

describe('accruedInterest', () => {
  it('returns correct accrued interest for a semi-annual coupon bond', () => {
    // Annual coupon = 0.06 * 1000 = 60; semi-annual = 30
    // Fraction = 45 / 180 = 0.25
    const result = accruedInterest({
      couponRate: 0.06,
      faceValue: 1000,
      frequency: 2,
      daysSinceLastCoupon: 45,
      daysInCouponPeriod: 180,
    });
    expect(result).toBeCloseTo(30 * (45 / 180), 6);
  });

  it('returns zero when daysInCouponPeriod is zero', () => {
    const result = accruedInterest({
      couponRate: 0.05,
      faceValue: 1000,
      frequency: 2,
      daysSinceLastCoupon: 0,
      daysInCouponPeriod: 0,
    });
    expect(result).toBe(0);
  });

  it('returns full coupon when all days elapsed', () => {
    // daysSinceLast = daysInPeriod → fraction = 1 → full coupon
    const result = accruedInterest({
      couponRate: 0.08,
      faceValue: 1000,
      frequency: 4,
      daysSinceLastCoupon: 91,
      daysInCouponPeriod: 91,
    });
    const couponPerPeriod = (0.08 * 1000) / 4;
    expect(result).toBeCloseTo(couponPerPeriod, 6);
  });
});

describe('pvCashFlows', () => {
  it('returns correct PV for a single cash flow', () => {
    // PV = 100 / (1 + 0.05/1)^1 = 100/1.05 ≈ 95.2381
    const pv = pvCashFlows([100], [1], 0.05, 1);
    expect(pv).toBeCloseTo(100 / 1.05, 6);
  });

  it('returns sum of cash flows when rate is zero', () => {
    const cfs = [50, 50, 1050];
    const times = [1, 2, 3];
    const pv = pvCashFlows(cfs, times, 0, 1);
    expect(pv).toBeCloseTo(1150, 6);
  });

  it('throws when cashFlows and times have different lengths', () => {
    expect(() => pvCashFlows([100, 100], [1], 0.05)).toThrow();
  });
});

describe('currentYield', () => {
  it('returns annual coupon divided by clean price', () => {
    const cy = currentYield(0.05, 1000, 950);
    expect(cy).toBeCloseTo(50 / 950, 8);
  });

  it('equals coupon rate when bond is priced at par', () => {
    const cy = currentYield(0.06, 1000, 1000);
    expect(cy).toBeCloseTo(0.06, 8);
  });

  it('throws when cleanPrice is zero or negative', () => {
    expect(() => currentYield(0.05, 1000, 0)).toThrow();
    expect(() => currentYield(0.05, 1000, -100)).toThrow();
  });
});

describe('approximateYTM', () => {
  it('returns a positive value for a discount bond', () => {
    // Bond priced below par → YTM > coupon rate
    const ytm = approximateYTM(30, 1000, 950, 10);
    expect(ytm).toBeGreaterThan(0);
  });

  it('returns a reasonable estimate close to the coupon rate for par bonds', () => {
    // Bond at par: coupon = 30, F = 1000, P = 1000, n = 10
    // Numerator = 30 + 0 = 30; Denominator = 1000; ytm ≈ 0.03 per period
    const ytm = approximateYTM(30, 1000, 1000, 10);
    expect(ytm).toBeCloseTo(0.03, 4);
  });

  it('throws when periods is zero or negative', () => {
    expect(() => approximateYTM(30, 1000, 950, 0)).toThrow();
  });
});
