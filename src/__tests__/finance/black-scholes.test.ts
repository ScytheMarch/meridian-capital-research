import { describe, it, expect } from 'vitest';
import {
  blackScholes,
  impliedVolatility,
  putCallParityCheck,
  normCDF,
  normPDF,
  callPrice,
  putPrice,
} from '@/lib/finance/black-scholes';
import type { BlackScholesInput } from '@/lib/finance/types';

// Standard test parameters
const S = 100;  // spot price
const K = 100;  // ATM strike
const T = 1;    // 1 year
const r = 0.05; // risk-free rate
const sigma = 0.20; // 20% vol
const q = 0;    // no dividend

const callInput: BlackScholesInput = { S, K, T, r, sigma, q, type: 'call' };
const putInput: BlackScholesInput = { S, K, T, r, sigma, q, type: 'put' };

describe('normCDF', () => {
  it('returns 0.5 for x = 0', () => {
    expect(normCDF(0)).toBeCloseTo(0.5, 6);
  });

  it('approaches 0 for large negative x', () => {
    expect(normCDF(-10)).toBe(0);
  });

  it('approaches 1 for large positive x', () => {
    expect(normCDF(10)).toBe(1);
  });

  it('is symmetric: N(-x) = 1 - N(x)', () => {
    const x = 1.645;
    expect(normCDF(-x)).toBeCloseTo(1 - normCDF(x), 6);
  });
});

describe('normPDF', () => {
  it('has maximum at x = 0: 1/sqrt(2π)', () => {
    expect(normPDF(0)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 8);
  });

  it('is symmetric: pdf(-x) = pdf(x)', () => {
    expect(normPDF(-1.5)).toBeCloseTo(normPDF(1.5), 8);
  });
});

describe('blackScholes – call option', () => {
  it('returns a positive price', () => {
    const result = blackScholes(callInput);
    expect(result.price).toBeGreaterThan(0);
  });

  it('ATM call delta is approximately 0.5 (for q=0)', () => {
    const result = blackScholes(callInput);
    // For ATM, d1 ≈ (r + σ²/2)*T / (σ√T); for short T and moderate σ delta ≈ N(d1) ≈ 0.5–0.6
    // We just verify it's in (0, 1) and close to 0.5
    expect(result.delta).toBeGreaterThan(0.4);
    expect(result.delta).toBeLessThan(0.7);
  });

  it('call delta is between 0 and 1', () => {
    const result = blackScholes(callInput);
    expect(result.delta).toBeGreaterThan(0);
    expect(result.delta).toBeLessThan(1);
  });

  it('deep in-the-money call price approaches S - K*exp(-rT)', () => {
    // Deep ITM: S >> K
    const deepITM: BlackScholesInput = { S: 200, K: 100, T: 1, r, sigma, q, type: 'call' };
    const result = blackScholes(deepITM);
    const parity = 200 - 100 * Math.exp(-r * 1);
    expect(result.price).toBeCloseTo(parity, 0); // within $1
  });

  it('deep out-of-the-money call price is near zero', () => {
    const deepOTM: BlackScholesInput = { S: 50, K: 100, T: 1, r, sigma, q, type: 'call' };
    const result = blackScholes(deepOTM);
    expect(result.price).toBeLessThan(1);
  });

  it('gamma is positive for calls', () => {
    expect(blackScholes(callInput).gamma).toBeGreaterThan(0);
  });

  it('vega is positive (higher vol increases option value)', () => {
    expect(blackScholes(callInput).vega).toBeGreaterThan(0);
  });

  it('call price increases with higher spot price', () => {
    const c1 = blackScholes({ ...callInput, S: 95 }).price;
    const c2 = blackScholes({ ...callInput, S: 105 }).price;
    expect(c2).toBeGreaterThan(c1);
  });

  it('call price decreases with higher strike', () => {
    const c1 = blackScholes({ ...callInput, K: 95 }).price;
    const c2 = blackScholes({ ...callInput, K: 105 }).price;
    expect(c2).toBeLessThan(c1);
  });

  it('theta is negative (option value erodes over time)', () => {
    // Theta per day should be negative for vanilla options
    expect(blackScholes(callInput).theta).toBeLessThan(0);
  });

  it('rho is positive for a call (benefits from higher rates)', () => {
    expect(blackScholes(callInput).rho).toBeGreaterThan(0);
  });
});

describe('blackScholes – put option', () => {
  it('returns a positive price', () => {
    const result = blackScholes(putInput);
    expect(result.price).toBeGreaterThan(0);
  });

  it('put delta is between -1 and 0', () => {
    const result = blackScholes(putInput);
    expect(result.delta).toBeLessThan(0);
    expect(result.delta).toBeGreaterThan(-1);
  });

  it('ATM put delta is approximately -0.5', () => {
    const result = blackScholes(putInput);
    expect(result.delta).toBeGreaterThan(-0.7);
    expect(result.delta).toBeLessThan(-0.3);
  });

  it('put price increases with higher strike', () => {
    const p1 = blackScholes({ ...putInput, K: 95 }).price;
    const p2 = blackScholes({ ...putInput, K: 105 }).price;
    expect(p2).toBeGreaterThan(p1);
  });

  it('rho is negative for a put (hurt by higher rates)', () => {
    expect(blackScholes(putInput).rho).toBeLessThan(0);
  });
});

describe('put-call parity', () => {
  it('holds for BSM prices: C - P = S*exp(-qT) - K*exp(-rT)', () => {
    const call = blackScholes(callInput);
    const put = blackScholes(putInput);
    const result = putCallParityCheck(call.price, put.price, S, K, T, r, q);
    expect(result.parityHolds).toBe(true);
    expect(result.parityDifference).toBeCloseTo(0, 5);
  });

  it('call - put = S - K*exp(-rT) when q = 0', () => {
    const call = blackScholes(callInput);
    const put = blackScholes(putInput);
    const lhs = call.price - put.price;
    const rhs = S - K * Math.exp(-r * T);
    expect(lhs).toBeCloseTo(rhs, 4);
  });

  it('stores call and put prices in the result', () => {
    const call = blackScholes(callInput);
    const put = blackScholes(putInput);
    const result = putCallParityCheck(call.price, put.price, S, K, T, r, q);
    expect(result.callPrice).toBeCloseTo(call.price, 8);
    expect(result.putPrice).toBeCloseTo(put.price, 8);
  });
});

describe('callPrice / putPrice convenience wrappers', () => {
  it('callPrice matches blackScholes call price', () => {
    const expected = blackScholes(callInput).price;
    expect(callPrice(S, K, T, r, sigma, q)).toBeCloseTo(expected, 8);
  });

  it('putPrice matches blackScholes put price', () => {
    const expected = blackScholes(putInput).price;
    expect(putPrice(S, K, T, r, sigma, q)).toBeCloseTo(expected, 8);
  });
});

describe('impliedVolatility', () => {
  it('recovers the original volatility from a BSM-priced call', () => {
    const bsmCall = blackScholes(callInput);
    const result = impliedVolatility(bsmCall.price, 'call', S, K, T, r, q);
    expect(result.converged).toBe(true);
    expect(result.impliedVolatility).not.toBeNull();
    expect(result.impliedVolatility!).toBeCloseTo(sigma, 4);
  });

  it('recovers the original volatility from a BSM-priced put', () => {
    const bsmPut = blackScholes(putInput);
    const result = impliedVolatility(bsmPut.price, 'put', S, K, T, r, q);
    expect(result.converged).toBe(true);
    expect(result.impliedVolatility!).toBeCloseTo(sigma, 4);
  });

  it('returns a null IV for a market price of zero', () => {
    const result = impliedVolatility(0, 'call', S, K, T, r, q);
    expect(result.impliedVolatility).toBeNull();
    expect(result.converged).toBe(false);
  });

  it('implied vol is between 0 and 5 for a reasonable market price', () => {
    const marketPrice = 10;
    const result = impliedVolatility(marketPrice, 'call', S, K, T, r, q);
    if (result.impliedVolatility !== null) {
      expect(result.impliedVolatility).toBeGreaterThan(0);
      expect(result.impliedVolatility).toBeLessThan(5);
    }
  });

  it('final error is very small on convergence', () => {
    const bsmCall = blackScholes(callInput);
    const result = impliedVolatility(bsmCall.price, 'call', S, K, T, r, q);
    expect(result.finalError).toBeLessThan(1e-5);
  });
});

describe('boundary / edge cases', () => {
  it('returns intrinsic value when T = 0 (expired call)', () => {
    const expiredITM: BlackScholesInput = { S: 110, K: 100, T: 0, r, sigma, q, type: 'call' };
    expect(blackScholes(expiredITM).price).toBe(10);
  });

  it('returns 0 for an expired OTM call', () => {
    const expiredOTM: BlackScholesInput = { S: 90, K: 100, T: 0, r, sigma, q, type: 'call' };
    expect(blackScholes(expiredOTM).price).toBe(0);
  });

  it('throws for non-positive S', () => {
    expect(() => blackScholes({ ...callInput, S: 0 })).toThrow();
  });

  it('throws for non-positive K', () => {
    expect(() => blackScholes({ ...callInput, K: 0 })).toThrow();
  });

  it('throws for negative T', () => {
    expect(() => blackScholes({ ...callInput, T: -1 })).toThrow();
  });
});
