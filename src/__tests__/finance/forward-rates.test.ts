import { describe, it, expect } from 'vitest';
import {
  forwardRate,
  continuousForwardRate,
  forwardRateCurve,
  multiPeriodForwardRates,
  spotRatesToParYields,
} from '@/lib/finance/forward-rates';
import type { SpotRate } from '@/lib/finance/types';

const spotCurve: SpotRate[] = [
  { maturity: 1, spotRate: 0.03 },
  { maturity: 2, spotRate: 0.04 },
  { maturity: 3, spotRate: 0.05 },
];

describe('forwardRate', () => {
  it('computes the correct implied forward rate from two spot rates', () => {
    // (1+s2)^2 = (1+s1)(1+f12)
    // (1.04)^2 / (1.03) - 1 ≈ 0.05009709
    const s1 = 0.03;
    const s2 = 0.04;
    const expected = Math.pow((1 + s2) ** 2 / (1 + s1), 1 / 1) - 1;
    const result = forwardRate(s1, s2, 1, 2);
    expect(result.forwardRate).toBeCloseTo(expected, 8);
  });

  it('arbitrage consistency: (1+s2)^T2 = (1+s1)^T1 * (1+f12)^(T2-T1)', () => {
    const s1 = 0.03;
    const s2 = 0.04;
    const T1 = 1;
    const T2 = 2;
    const result = forwardRate(s1, s2, T1, T2);
    const lhs = Math.pow(1 + s2, T2);
    const rhs = Math.pow(1 + s1, T1) * Math.pow(1 + result.forwardRate, T2 - T1);
    expect(lhs).toBeCloseTo(rhs, 8);
  });

  it('forward discount factor is the ratio of accumulation factors', () => {
    const result = forwardRate(0.03, 0.04, 1, 2);
    const expectedFDF = Math.pow(1.03, 1) / Math.pow(1.04, 2);
    expect(result.forwardDiscountFactor).toBeCloseTo(expectedFDF, 8);
  });

  it('startMaturity and endMaturity are set correctly', () => {
    const result = forwardRate(0.03, 0.04, 1, 2);
    expect(result.startMaturity).toBe(1);
    expect(result.endMaturity).toBe(2);
  });

  it('throws when T2 <= T1', () => {
    expect(() => forwardRate(0.03, 0.04, 2, 2)).toThrow();
    expect(() => forwardRate(0.03, 0.04, 3, 2)).toThrow();
  });

  it('throws when T1 is negative', () => {
    expect(() => forwardRate(0.03, 0.04, -1, 0)).toThrow();
  });
});

describe('continuousForwardRate', () => {
  it('computes the correct continuously-compounded forward rate', () => {
    // f_cc(T1,T2) = (r2*T2 - r1*T1) / (T2 - T1)
    const r1 = 0.04;
    const r2 = 0.05;
    const T1 = 1;
    const T2 = 2;
    const expected = (r2 * T2 - r1 * T1) / (T2 - T1);
    expect(continuousForwardRate(r1, r2, T1, T2)).toBeCloseTo(expected, 8);
  });

  it('throws when T2 <= T1', () => {
    expect(() => continuousForwardRate(0.04, 0.05, 2, 1)).toThrow();
  });
});

describe('forwardRateCurve', () => {
  it('returns one forward rate per spot rate', () => {
    const result = forwardRateCurve(spotCurve);
    // Includes origin-to-first-tenor, so length = spotCurve.length
    expect(result).toHaveLength(spotCurve.length);
  });

  it('first entry is the forward rate from 0 to T1, which equals the spot rate', () => {
    const result = forwardRateCurve(spotCurve);
    expect(result[0].startMaturity).toBe(0);
    expect(result[0].endMaturity).toBe(spotCurve[0].maturity);
    expect(result[0].forwardRate).toBeCloseTo(spotCurve[0].spotRate, 8);
  });

  it('each consecutive forward rate satisfies arbitrage consistency', () => {
    const result = forwardRateCurve(spotCurve);
    // For each consecutive pair, verify: (1+s_end)^T_end = (1+s_start)^T_start * (1+f)^(T_end-T_start)
    // Using the original spot rates
    const withOrigin: SpotRate[] = [{ maturity: 0, spotRate: 0 }, ...spotCurve];
    for (let i = 1; i < withOrigin.length; i++) {
      const prev = withOrigin[i - 1];
      const curr = withOrigin[i];
      const fr = result[i - 1];
      const lhs = Math.pow(1 + curr.spotRate, curr.maturity);
      const rhs =
        Math.pow(1 + prev.spotRate, prev.maturity) *
        Math.pow(1 + fr.forwardRate, curr.maturity - prev.maturity);
      expect(lhs).toBeCloseTo(rhs, 6);
    }
  });

  it('throws with fewer than two spot rates', () => {
    expect(() => forwardRateCurve([{ maturity: 1, spotRate: 0.03 }])).toThrow();
  });
});

describe('multiPeriodForwardRates', () => {
  it('computes forward rates from startMaturity = 0', () => {
    const result = multiPeriodForwardRates(spotCurve, 0);
    // All three spots have maturity > 0, so all three are returned
    expect(result).toHaveLength(spotCurve.length);
  });

  it('each forward rate from 0 equals the corresponding spot rate', () => {
    const result = multiPeriodForwardRates(spotCurve, 0);
    spotCurve.forEach((sr, i) => {
      expect(result[i].forwardRate).toBeCloseTo(sr.spotRate, 8);
    });
  });

  it('computes forward rates starting from a specific tenor', () => {
    const result = multiPeriodForwardRates(spotCurve, 1);
    // Only maturities > 1 are included: 2 and 3
    expect(result).toHaveLength(2);
    expect(result[0].startMaturity).toBe(1);
    expect(result[0].endMaturity).toBe(2);
  });

  it('throws when startMaturity is not found in spot rates (and > 0)', () => {
    expect(() => multiPeriodForwardRates(spotCurve, 1.5)).toThrow();
  });
});

describe('spotRatesToParYields', () => {
  it('returns one par yield per spot rate', () => {
    const result = spotRatesToParYields(spotCurve, 1);
    expect(result).toHaveLength(spotCurve.length);
  });

  it('par yields are positive', () => {
    const result = spotRatesToParYields(spotCurve, 1);
    result.forEach(({ parYield }) => {
      expect(parYield).toBeGreaterThan(0);
    });
  });
});
