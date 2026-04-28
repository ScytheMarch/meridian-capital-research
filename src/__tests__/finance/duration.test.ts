import { describe, it, expect } from 'vitest';
import {
  computeDuration,
  bondDuration,
  priceApproximation,
  effectiveDuration,
  effectiveConvexity,
  dv01,
  annuityDuration,
} from '@/lib/finance/duration';
import { priceBond } from '@/lib/finance/bonds';
import type { DurationInput, BondInput } from '@/lib/finance/types';

// Helper: build DurationInput cash flows for a standard coupon bond
function bondCashFlowInput(
  couponRate: number,
  faceValue: number,
  frequency: number,
  periods: number,
  ytm: number
): DurationInput {
  const coupon = (couponRate * faceValue) / frequency;
  const cashFlows: number[] = [];
  const times: number[] = [];
  for (let t = 1; t <= periods; t++) {
    cashFlows.push(t === periods ? coupon + faceValue : coupon);
    times.push(t / frequency);
  }
  return { cashFlows, times, yield: ytm, frequency: frequency as 1 | 2 | 4 };
}

describe('computeDuration – coupon bond', () => {
  const input = bondCashFlowInput(0.06, 1000, 2, 10, 0.06);

  it('Macaulay duration is positive', () => {
    const result = computeDuration(input);
    expect(result.macaulayDuration).toBeGreaterThan(0);
  });

  it('Macaulay duration < maturity for a coupon bond', () => {
    const result = computeDuration(input);
    const maturityYears = 10 / 2; // periods / frequency
    expect(result.macaulayDuration).toBeLessThan(maturityYears);
  });

  it('modified duration < Macaulay duration for positive yield', () => {
    const result = computeDuration(input);
    expect(result.modifiedDuration).toBeLessThan(result.macaulayDuration);
  });

  it('modified duration = Macaulay / (1 + ytm/frequency)', () => {
    const result = computeDuration(input);
    const expected = result.macaulayDuration / (1 + 0.06 / 2);
    expect(result.modifiedDuration).toBeCloseTo(expected, 8);
  });

  it('dollar duration = modified duration * price', () => {
    const result = computeDuration(input);
    expect(result.dollarDuration).toBeCloseTo(result.modifiedDuration * result.price, 6);
  });

  it('convexity is positive', () => {
    const result = computeDuration(input);
    expect(result.convexity).toBeGreaterThan(0);
  });

  it('throws for empty cash flows', () => {
    expect(() =>
      computeDuration({ cashFlows: [], times: [], yield: 0.05, frequency: 2 })
    ).toThrow();
  });

  it('throws when cashFlows and times have different lengths', () => {
    expect(() =>
      computeDuration({ cashFlows: [100, 100], times: [1], yield: 0.05, frequency: 1 })
    ).toThrow();
  });
});

describe('computeDuration – zero coupon bond', () => {
  it('Macaulay duration equals maturity for a zero-coupon bond', () => {
    // A zero-coupon bond has a single cash flow at maturity T.
    // Macaulay duration = T * PV / P = T (since there is only one CF)
    const T = 5; // 5 years
    const input: DurationInput = {
      cashFlows: [1000],
      times: [T],
      yield: 0.05,
      frequency: 1,
    };
    const result = computeDuration(input);
    expect(result.macaulayDuration).toBeCloseTo(T, 6);
  });
});

describe('bondDuration', () => {
  it('returns Macaulay duration < maturity for a standard coupon bond', () => {
    const result = bondDuration(0.05, 1000, 2, 10, 0.05);
    const maturityYears = 10 / 2;
    expect(result.macaulayDuration).toBeLessThan(maturityYears);
  });

  it('modified duration < Macaulay duration', () => {
    const result = bondDuration(0.05, 1000, 2, 10, 0.05);
    expect(result.modifiedDuration).toBeLessThan(result.macaulayDuration);
  });

  it('throws for non-positive periods', () => {
    expect(() => bondDuration(0.05, 1000, 2, 0, 0.05)).toThrow();
  });
});

describe('priceApproximation', () => {
  it('duration-convexity approximation is closer to exact price than duration-only for large yield change', () => {
    // Use a 10-year, 6% semi-annual bond priced at par (ytm = 6%)
    const bondInput: BondInput = {
      couponRate: 0.06,
      faceValue: 1000,
      frequency: 2,
      periods: 20,
      ytm: 0.06,
    };
    const baseResult = bondDuration(0.06, 1000, 2, 20, 0.06);
    const dy = 0.02; // 200 bps shock

    // Exact repriced price at ytm + dy
    const repriced = priceBond({ ...bondInput, ytm: bondInput.ytm + dy });
    const exactPrice = repriced.dirtyPrice;

    const approx = priceApproximation(baseResult, dy, exactPrice);

    const errorDurationOnly = Math.abs(approx.durationApproximation - exactPrice);
    const errorDurConvexity = Math.abs(approx.durationConvexityApproximation - exactPrice);

    expect(errorDurConvexity).toBeLessThan(errorDurationOnly);
  });

  it('yieldChange is stored on the result', () => {
    const dur = bondDuration(0.05, 1000, 2, 10, 0.05);
    const approx = priceApproximation(dur, 0.01);
    expect(approx.yieldChange).toBe(0.01);
  });

  it('exactPrice field is undefined when not provided', () => {
    const dur = bondDuration(0.05, 1000, 2, 10, 0.05);
    const approx = priceApproximation(dur, 0.01);
    expect(approx.exactPrice).toBeUndefined();
  });
});

describe('effectiveDuration', () => {
  it('returns positive effective duration for typical bumped prices', () => {
    // P- > P+ for a bond with positive duration
    const p0 = 100;
    const pDown = 101; // price when yield falls
    const pUp = 99;   // price when yield rises
    const dy = 0.0001;
    const ed = effectiveDuration(pDown, pUp, p0, dy);
    expect(ed).toBeGreaterThan(0);
  });

  it('matches the formula: (P- - P+) / (2 * P0 * dy)', () => {
    const p0 = 1000;
    const pDown = 1010;
    const pUp = 990;
    const dy = 0.001;
    const expected = (pDown - pUp) / (2 * p0 * dy);
    expect(effectiveDuration(pDown, pUp, p0, dy)).toBeCloseTo(expected, 8);
  });

  it('throws for non-positive basePrice', () => {
    expect(() => effectiveDuration(101, 99, 0, 0.001)).toThrow();
  });

  it('throws for non-positive deltaY', () => {
    expect(() => effectiveDuration(101, 99, 100, 0)).toThrow();
  });
});

describe('effectiveConvexity', () => {
  it('returns the formula (P+ + P- - 2*P0) / (P0 * dy^2)', () => {
    const p0 = 1000;
    const pDown = 1010.5;
    const pUp = 990.5;
    const dy = 0.001;
    const expected = (pUp + pDown - 2 * p0) / (p0 * dy * dy);
    expect(effectiveConvexity(pDown, pUp, p0, dy)).toBeCloseTo(expected, 6);
  });
});

describe('dv01', () => {
  it('equals modifiedDuration * price * 0.0001', () => {
    const md = 8.5;
    const price = 1000;
    const expected = md * price * 0.0001;
    expect(dv01(md, price)).toBeCloseTo(expected, 8);
  });
});

describe('annuityDuration', () => {
  it('returns positive duration for a standard annuity', () => {
    const d = annuityDuration(0.05, 20, 2);
    expect(d).toBeGreaterThan(0);
  });

  it('handles zero yield without throwing', () => {
    const d = annuityDuration(0, 10, 2);
    expect(d).toBeGreaterThan(0);
  });
});
