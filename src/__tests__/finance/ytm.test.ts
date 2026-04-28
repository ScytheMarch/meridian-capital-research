import { describe, it, expect } from 'vitest';
import {
  solveYTMBisection,
  solveYTMNewtonRaphson,
  solveYTMBrent,
  solveYTM,
} from '@/lib/finance/ytm';
import { priceBond } from '@/lib/finance/bonds';
import type { YTMInput, BondInput } from '@/lib/finance/types';

// Helper: build a YTMInput given a known YTM by first pricing the bond
function makeYTMInput(couponRate: number, faceValue: number, frequency: 2, periods: number, trueYTM: number): YTMInput {
  const priceResult = priceBond({
    couponRate,
    faceValue,
    frequency,
    periods,
    ytm: trueYTM,
  } as BondInput);
  return {
    price: priceResult.dirtyPrice,
    couponRate,
    faceValue,
    frequency,
    periods,
  };
}

const standardInput: YTMInput = makeYTMInput(0.06, 1000, 2, 10, 0.06);

describe('solveYTMBisection', () => {
  it('converges for a standard semi-annual coupon bond', () => {
    const result = solveYTMBisection(standardInput);
    expect(result.converged).toBe(true);
  });

  it('recovers the YTM used to price the bond (round-trip)', () => {
    // Priced at par → YTM should recover 0.06
    const result = solveYTMBisection(standardInput);
    expect(result.ytm).toBeCloseTo(0.06, 6);
  });

  it('returns method = "bisection"', () => {
    const result = solveYTMBisection(standardInput);
    expect(result.method).toBe('bisection');
  });

  it('has a small final error', () => {
    const result = solveYTMBisection(standardInput);
    expect(result.finalError).toBeLessThan(1e-6);
  });

  it('tracks iteration count > 0 on convergence', () => {
    const result = solveYTMBisection(standardInput);
    expect(result.iterations).toBeGreaterThan(0);
  });

  it('includes convergence data array', () => {
    const result = solveYTMBisection(standardInput);
    expect(result.convergenceData.length).toBeGreaterThan(0);
  });
});

describe('solveYTMNewtonRaphson', () => {
  it('converges for a standard semi-annual coupon bond', () => {
    const result = solveYTMNewtonRaphson(standardInput);
    expect(result.converged).toBe(true);
  });

  it('recovers the YTM used to price the bond (round-trip)', () => {
    const result = solveYTMNewtonRaphson(standardInput);
    expect(result.ytm).toBeCloseTo(0.06, 6);
  });

  it('returns method = "newton-raphson"', () => {
    const result = solveYTMNewtonRaphson(standardInput);
    expect(result.method).toBe('newton-raphson');
  });

  it('converges faster than bisection (fewer iterations) for well-conditioned inputs', () => {
    const bisect = solveYTMBisection(standardInput);
    const nr = solveYTMNewtonRaphson(standardInput);
    // NR should typically need far fewer iterations; both are converged
    expect(bisect.converged).toBe(true);
    expect(nr.converged).toBe(true);
    expect(nr.iterations).toBeLessThan(bisect.iterations);
  });
});

describe('solveYTMBrent', () => {
  it('converges for a standard semi-annual coupon bond', () => {
    const result = solveYTMBrent(standardInput);
    expect(result.converged).toBe(true);
  });

  it('recovers the YTM used to price the bond (round-trip)', () => {
    const result = solveYTMBrent(standardInput);
    expect(result.ytm).toBeCloseTo(0.06, 6);
  });

  it('returns method = "brent"', () => {
    const result = solveYTMBrent(standardInput);
    expect(result.method).toBe('brent');
  });

  it('has a small final error', () => {
    const result = solveYTMBrent(standardInput);
    expect(result.finalError).toBeLessThan(1e-6);
  });
});

describe('all three methods agree on the result', () => {
  it('bisection, newton-raphson, and brent return the same YTM within 1e-6', () => {
    const input = makeYTMInput(0.05, 1000, 2, 20, 0.07);
    const bisect = solveYTMBisection(input);
    const nr = solveYTMNewtonRaphson(input);
    const brent = solveYTMBrent(input);

    expect(bisect.ytm).toBeCloseTo(brent.ytm, 6);
    expect(nr.ytm).toBeCloseTo(brent.ytm, 6);
  });
});

describe('solveYTM (unified entry point)', () => {
  it('defaults to brent method', () => {
    const result = solveYTM(standardInput);
    expect(result.method).toBe('brent');
    expect(result.converged).toBe(true);
  });

  it('accepts "bisection" method selector', () => {
    const result = solveYTM(standardInput, 'bisection');
    expect(result.method).toBe('bisection');
    expect(result.converged).toBe(true);
  });

  it('accepts "newton-raphson" method selector', () => {
    const result = solveYTM(standardInput, 'newton-raphson');
    expect(result.method).toBe('newton-raphson');
    expect(result.converged).toBe(true);
  });

  it('round-trips a premium bond (coupon > ytm)', () => {
    // Price a bond at 5% YTM when coupon is 8% → premium bond
    const input = makeYTMInput(0.08, 1000, 2, 10, 0.05);
    const result = solveYTM(input);
    expect(result.converged).toBe(true);
    expect(result.ytm).toBeCloseTo(0.05, 5);
  });

  it('round-trips a discount bond (coupon < ytm)', () => {
    // Price a bond at 9% YTM when coupon is 4% → discount bond
    const input = makeYTMInput(0.04, 1000, 2, 10, 0.09);
    const result = solveYTM(input);
    expect(result.converged).toBe(true);
    expect(result.ytm).toBeCloseTo(0.09, 5);
  });
});
