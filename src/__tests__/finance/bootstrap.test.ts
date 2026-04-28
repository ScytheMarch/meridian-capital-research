import { describe, it, expect } from 'vitest';
import {
  bootstrapSpotRates,
  spotRatesToDiscountFactors,
  discountFactorsToContinuousSpotRates,
  interpolateYieldAt,
} from '@/lib/finance/bootstrap';
import type { ParYield, SpotRate } from '@/lib/finance/types';

// A simple upward-sloping par yield curve (annual, frequency=1 for simplicity)
const parYieldsAnnual: ParYield[] = [
  { maturity: 1, parYield: 0.03 },
  { maturity: 2, parYield: 0.035 },
  { maturity: 3, parYield: 0.04 },
  { maturity: 4, parYield: 0.045 },
  { maturity: 5, parYield: 0.05 },
];

const parYieldsSemiAnnual: ParYield[] = [
  { maturity: 0.5, parYield: 0.02 },
  { maturity: 1.0, parYield: 0.03 },
  { maturity: 1.5, parYield: 0.035 },
  { maturity: 2.0, parYield: 0.04 },
];

describe('bootstrapSpotRates (annual frequency)', () => {
  it('produces one spot rate per input par yield', () => {
    const result = bootstrapSpotRates(parYieldsAnnual, 1);
    expect(result.spotRates).toHaveLength(parYieldsAnnual.length);
  });

  it('first spot rate equals first par yield (for annual, 1-year bond)', () => {
    // For the first maturity with annual coupon and t=1: spot = par yield
    const result = bootstrapSpotRates(parYieldsAnnual, 1);
    expect(result.spotRates[0].spotRate).toBeCloseTo(parYieldsAnnual[0].parYield, 6);
  });

  it('spot rates for all maturities are positive', () => {
    const result = bootstrapSpotRates(parYieldsAnnual, 1);
    result.spotRates.forEach((sr) => {
      expect(sr.spotRate).toBeGreaterThan(0);
    });
  });

  it('discount factors are produced for all maturities', () => {
    const result = bootstrapSpotRates(parYieldsAnnual, 1);
    expect(result.discountFactors).toHaveLength(parYieldsAnnual.length);
  });

  it('discount factors are strictly between 0 and 1', () => {
    const result = bootstrapSpotRates(parYieldsAnnual, 1);
    result.discountFactors.forEach(({ discountFactor }) => {
      expect(discountFactor).toBeGreaterThan(0);
      expect(discountFactor).toBeLessThan(1);
    });
  });

  it('discount factors decrease with maturity (positive yield curve)', () => {
    const result = bootstrapSpotRates(parYieldsAnnual, 1);
    const dfs = result.discountFactors.map((d) => d.discountFactor);
    for (let i = 1; i < dfs.length; i++) {
      expect(dfs[i]).toBeLessThan(dfs[i - 1]);
    }
  });

  it('step explanations are non-empty strings', () => {
    const result = bootstrapSpotRates(parYieldsAnnual, 1);
    result.steps.forEach((step) => {
      expect(typeof step.explanation).toBe('string');
      expect(step.explanation.length).toBeGreaterThan(0);
    });
  });

  it('throws on empty input', () => {
    expect(() => bootstrapSpotRates([], 1)).toThrow();
  });
});

describe('bootstrapSpotRates (semi-annual frequency)', () => {
  it('produces spot rates for each input tenor', () => {
    const result = bootstrapSpotRates(parYieldsSemiAnnual, 2);
    expect(result.spotRates).toHaveLength(parYieldsSemiAnnual.length);
  });

  it('first spot rate closely matches first par yield (0.5 yr)', () => {
    // For the first tenor (0.5 yr, 1 period): direct inversion
    const result = bootstrapSpotRates(parYieldsSemiAnnual, 2);
    expect(result.spotRates[0].spotRate).toBeCloseTo(parYieldsSemiAnnual[0].parYield, 3);
  });

  it('discount factors strictly decrease with maturity', () => {
    const result = bootstrapSpotRates(parYieldsSemiAnnual, 2);
    const dfs = result.discountFactors.map((d) => d.discountFactor);
    for (let i = 1; i < dfs.length; i++) {
      expect(dfs[i]).toBeLessThan(dfs[i - 1]);
    }
  });
});

describe('spotRatesToDiscountFactors', () => {
  it('returns D(t) = 1/(1+s)^t for each spot rate', () => {
    const spotRates = [
      { maturity: 1, spotRate: 0.05 },
      { maturity: 2, spotRate: 0.06 },
    ];
    const dfs = spotRatesToDiscountFactors(spotRates);
    expect(dfs[0].discountFactor).toBeCloseTo(1 / Math.pow(1.05, 1), 8);
    expect(dfs[1].discountFactor).toBeCloseTo(1 / Math.pow(1.06, 2), 8);
  });
});

describe('discountFactorsToContinuousSpotRates', () => {
  it('inverts discount factors to continuous spot rates correctly', () => {
    // D(t) = exp(-r_cc * t)  →  r_cc = -ln(D) / t
    const dfs = [
      { maturity: 1, discountFactor: Math.exp(-0.04) },
      { maturity: 2, discountFactor: Math.exp(-0.05 * 2) },
    ];
    const rates = discountFactorsToContinuousSpotRates(dfs);
    expect(rates[0].spotRate).toBeCloseTo(0.04, 8);
    expect(rates[1].spotRate).toBeCloseTo(0.05, 8);
  });

  it('throws for a non-positive discount factor', () => {
    expect(() =>
      discountFactorsToContinuousSpotRates([{ maturity: 1, discountFactor: 0 }])
    ).toThrow();
  });
});

describe('interpolateYieldAt', () => {
  // A monotone, upward-sloping spot curve. Annually compounded, matching the
  // bootstrap output convention so we can round-trip through DFs cleanly.
  const spots: SpotRate[] = [
    { maturity: 2, spotRate: 0.030 },
    { maturity: 5, spotRate: 0.040 },
    { maturity: 10, spotRate: 0.045 },
    { maturity: 30, spotRate: 0.050 },
  ];

  it('returns the exact node yield when the requested maturity equals a node', () => {
    const result = interpolateYieldAt(5, spots);
    expect(result.bracketed).toBe(true);
    expect(result.yield).toBeCloseTo(0.04, 8);
    // Should bracket 5 by 5 (alpha 0) — the loop hits the [2, 5] window first
    // and finds 5 inside it, returning alpha=1 from that bracket.
    expect(result.bracketLow?.maturity).toBe(2);
    expect(result.bracketHigh?.maturity).toBe(5);
    expect(result.alpha).toBeCloseTo(1, 8);
  });

  it('returns a yield strictly between bracketing nodes for a midpoint', () => {
    const result = interpolateYieldAt(7.5, spots);
    expect(result.bracketed).toBe(true);
    expect(result.bracketLow?.maturity).toBe(5);
    expect(result.bracketHigh?.maturity).toBe(10);
    expect(result.alpha).toBeCloseTo(0.5, 8);
    expect(result.yield).toBeGreaterThan(0.040);
    expect(result.yield).toBeLessThan(0.045);
    // Round-trip: yield → DF → back to yield should match.
    const dfBack = Math.pow(1 + result.yield, -7.5);
    expect(dfBack).toBeCloseTo(result.discountFactor, 10);
  });

  it('flags extrapolation below and above the curve range', () => {
    const below = interpolateYieldAt(0.5, spots);
    expect(below.bracketed).toBe(false);
    expect(below.yield).toBeGreaterThan(0);

    const above = interpolateYieldAt(40, spots);
    expect(above.bracketed).toBe(false);
    expect(above.yield).toBeGreaterThan(0);
  });

  it('throws on invalid maturity or empty curve', () => {
    expect(() => interpolateYieldAt(0, spots)).toThrow();
    expect(() => interpolateYieldAt(-1, spots)).toThrow();
    expect(() => interpolateYieldAt(NaN, spots)).toThrow();
    expect(() => interpolateYieldAt(5, [])).toThrow();
  });
});
