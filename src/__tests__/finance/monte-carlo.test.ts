import { describe, it, expect } from 'vitest';
import { runMonteCarlo, runMonteCarloLite, gbmAnalyticalStats } from '@/lib/finance/monte-carlo';
import type { MonteCarloInput } from '@/lib/finance/types';

// Use a fixed seed and a moderate number of paths for deterministic, fast tests
const baseInput: MonteCarloInput = {
  S0: 100,
  mu: 0.08,
  sigma: 0.20,
  T: 1,
  steps: 252,
  paths: 5000,
  seed: 42,
};

describe('runMonteCarlo', () => {
  it('returns the correct number of paths in simulatedPaths', () => {
    const result = runMonteCarlo(baseInput);
    expect(result.simulatedPaths).toHaveLength(baseInput.paths);
  });

  it('each path has steps + 1 price points', () => {
    const result = runMonteCarlo(baseInput);
    result.simulatedPaths.forEach((path) => {
      expect(path).toHaveLength(baseInput.steps + 1);
    });
  });

  it('each path starts at S0', () => {
    const result = runMonteCarlo(baseInput);
    result.simulatedPaths.forEach((path) => {
      expect(path[0]).toBe(baseInput.S0);
    });
  });

  it('returns the correct number of terminal prices', () => {
    const result = runMonteCarlo(baseInput);
    expect(result.terminalPrices).toHaveLength(baseInput.paths);
  });

  it('all terminal prices are positive', () => {
    const result = runMonteCarlo(baseInput);
    result.terminalPrices.forEach((p) => {
      expect(p).toBeGreaterThan(0);
    });
  });

  it('mean terminal price is close to analytical GBM expectation E[S_T] = S0*exp(mu*T)', () => {
    const analytical = gbmAnalyticalStats(
      baseInput.S0,
      baseInput.mu,
      baseInput.sigma,
      baseInput.T
    );
    const result = runMonteCarlo(baseInput);
    // Allow 5% relative tolerance given finite paths
    const relError = Math.abs(result.meanTerminal - analytical.mean) / analytical.mean;
    expect(relError).toBeLessThan(0.05);
  });

  it('percentiles are ordered: p1 < p5 < p10 < p25 < p50 < p75 < p90 < p95 < p99', () => {
    const result = runMonteCarlo(baseInput);
    const p = result.percentiles;
    expect(p.p1).toBeLessThan(p.p5);
    expect(p.p5).toBeLessThan(p.p10);
    expect(p.p10).toBeLessThan(p.p25);
    expect(p.p25).toBeLessThan(p.p50);
    expect(p.p50).toBeLessThan(p.p75);
    expect(p.p75).toBeLessThan(p.p90);
    expect(p.p90).toBeLessThan(p.p95);
    expect(p.p95).toBeLessThan(p.p99);
  });

  it('var95 > 0 (expressed as a dollar loss from S0)', () => {
    // With positive drift, there will still be some tail loss
    const result = runMonteCarlo(baseInput);
    expect(result.var95).toBeGreaterThanOrEqual(0);
  });

  it('var99 >= var95 (deeper tail is a larger loss)', () => {
    const result = runMonteCarlo(baseInput);
    expect(result.var99).toBeGreaterThanOrEqual(result.var95);
  });

  it('cvar95 >= var95', () => {
    const result = runMonteCarlo(baseInput);
    expect(result.cvar95).toBeGreaterThanOrEqual(result.var95);
  });

  it('dt = T / steps', () => {
    const result = runMonteCarlo(baseInput);
    expect(result.dt).toBeCloseTo(baseInput.T / baseInput.steps, 10);
  });

  it('probabilityOfTarget is null when targetPrice is not supplied', () => {
    const result = runMonteCarlo(baseInput);
    expect(result.probabilityOfTarget).toBeNull();
  });

  it('probabilityOfTarget is in [0,1] when targetPrice is supplied', () => {
    const result = runMonteCarlo({ ...baseInput, targetPrice: 110 });
    expect(result.probabilityOfTarget).not.toBeNull();
    expect(result.probabilityOfTarget!).toBeGreaterThanOrEqual(0);
    expect(result.probabilityOfTarget!).toBeLessThanOrEqual(1);
  });

  it('probability of target is higher for lower target price', () => {
    const lowTarget = runMonteCarlo({ ...baseInput, targetPrice: 80 });
    const highTarget = runMonteCarlo({ ...baseInput, targetPrice: 150 });
    expect(lowTarget.probabilityOfTarget!).toBeGreaterThan(highTarget.probabilityOfTarget!);
  });

  it('results are reproducible with the same seed', () => {
    const r1 = runMonteCarlo(baseInput);
    const r2 = runMonteCarlo(baseInput);
    expect(r1.meanTerminal).toBe(r2.meanTerminal);
    expect(r1.terminalPrices[0]).toBe(r2.terminalPrices[0]);
  });

  it('throws for non-positive S0', () => {
    expect(() => runMonteCarlo({ ...baseInput, S0: 0 })).toThrow();
  });

  it('throws for non-positive T', () => {
    expect(() => runMonteCarlo({ ...baseInput, T: 0 })).toThrow();
  });

  it('throws for non-positive paths', () => {
    expect(() => runMonteCarlo({ ...baseInput, paths: 0 })).toThrow();
  });
});

describe('runMonteCarloLite', () => {
  it('returns no simulatedPaths property', () => {
    const result = runMonteCarloLite(baseInput);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((result as any).simulatedPaths).toBeUndefined();
  });

  it('terminal prices count matches paths', () => {
    const result = runMonteCarloLite(baseInput);
    expect(result.terminalPrices).toHaveLength(baseInput.paths);
  });

  it('percentiles are ordered', () => {
    const result = runMonteCarloLite(baseInput);
    const p = result.percentiles;
    expect(p.p1).toBeLessThan(p.p50);
    expect(p.p50).toBeLessThan(p.p99);
  });

  it('mean terminal price is close to the full simulation result', () => {
    const full = runMonteCarlo(baseInput);
    const lite = runMonteCarloLite(baseInput);
    // Same seed → same result
    expect(lite.meanTerminal).toBeCloseTo(full.meanTerminal, 4);
  });
});

describe('gbmAnalyticalStats', () => {
  it('E[S_T] = S0 * exp(mu * T)', () => {
    const stats = gbmAnalyticalStats(100, 0.08, 0.20, 1);
    expect(stats.mean).toBeCloseTo(100 * Math.exp(0.08), 8);
  });

  it('median < mean (log-normal distribution)', () => {
    const stats = gbmAnalyticalStats(100, 0.08, 0.20, 1);
    expect(stats.median).toBeLessThan(stats.mean);
  });

  it('stdDev = sqrt(variance)', () => {
    const stats = gbmAnalyticalStats(100, 0.08, 0.20, 1);
    expect(stats.stdDev).toBeCloseTo(Math.sqrt(stats.variance), 8);
  });

  it('median = S0 * exp((mu - sigma^2/2) * T)', () => {
    const S0 = 100, mu = 0.08, sigma = 0.20, T = 1;
    const stats = gbmAnalyticalStats(S0, mu, sigma, T);
    const expected = S0 * Math.exp((mu - 0.5 * sigma ** 2) * T);
    expect(stats.median).toBeCloseTo(expected, 8);
  });
});
