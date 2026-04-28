/**
 * Monte Carlo simulation engine using Geometric Brownian Motion (GBM).
 *
 * GBM dynamics (risk-neutral / real-world):
 *   dS = μ S dt + σ S dW
 *
 * Discrete-time exact solution (Euler-Maruyama on log-price):
 *   S(t+dt) = S(t) × exp[(μ − σ²/2)dt + σ√dt × Z]
 *   where Z ~ N(0,1)
 *
 * This form avoids discretisation bias by simulating the log-price exactly.
 *
 * Seeded randomness: uses a simple mulberry32 PRNG so that runs with the
 * same seed are reproducible across environments (no Math.random() calls
 * when a seed is provided).
 */

import type { MonteCarloInput, MonteCarloResult } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Seeded PRNG – Mulberry32
// ─────────────────────────────────────────────────────────────────────────────

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return (): number => {
    s += 0x6d2b79f5;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Box-Muller transform: convert two uniform [0,1) samples to N(0,1).
 * Returns a pair of independent standard normal variates.
 */
function boxMuller(u1: number, u2: number): [number, number] {
  // Guard against log(0)
  const safeU1 = Math.max(u1, 1e-15);
  const r = Math.sqrt(-2 * Math.log(safeU1));
  const theta = 2 * Math.PI * u2;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

// ─────────────────────────────────────────────────────────────────────────────
// Statistical helpers
// ─────────────────────────────────────────────────────────────────────────────

function sortedCopy(arr: number[]): number[] {
  return [...arr].sort((a, b) => a - b);
}

function mean(arr: number[]): number {
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stdDev(arr: number[], mu?: number): number {
  const m = mu ?? mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / arr.length);
}

/** p-th percentile of a sorted array (linear interpolation). */
function percentileFromSorted(sorted: number[], p: number): number {
  const idx = p * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] * (hi - idx) + sorted[hi] * (idx - lo);
}

// ─────────────────────────────────────────────────────────────────────────────
// Core simulation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Run a GBM Monte Carlo simulation.
 *
 * @param input - Simulation parameters (see MonteCarloInput).
 * @returns Full simulation result including paths, percentiles, VaR, CVaR,
 *          and the probability of reaching the target price.
 *
 * Memory note: storing all paths uses paths × (steps+1) doubles. For large
 * simulations (paths > 10 000, steps > 252) this can be several hundred MB.
 * Consider reducing paths or steps if memory is a constraint.
 */
export function runMonteCarlo(input: MonteCarloInput): MonteCarloResult {
  const {
    S0,
    mu,
    sigma,
    T,
    steps,
    paths,
    seed,
    targetPrice,
  } = input;

  if (S0 <= 0) throw new Error("S0 must be positive");
  if (sigma < 0) throw new Error("sigma must be non-negative");
  if (T <= 0) throw new Error("T must be positive");
  if (steps <= 0) throw new Error("steps must be positive");
  if (paths <= 0) throw new Error("paths must be positive");

  const dt = T / steps;
  const drift = (mu - 0.5 * sigma * sigma) * dt;
  const diffusion = sigma * Math.sqrt(dt);

  // Choose random source
  const rand = seed !== undefined ? mulberry32(seed) : Math.random.bind(Math);

  // Allocate paths matrix: paths × (steps+1)
  const simulatedPaths: number[][] = Array.from({ length: paths }, () =>
    new Array(steps + 1).fill(0)
  );

  for (let p = 0; p < paths; p++) {
    simulatedPaths[p][0] = S0;
    for (let t = 1; t <= steps; t++) {
      const u1 = rand();
      const u2 = rand();
      const [z] = boxMuller(u1, u2);
      simulatedPaths[p][t] = simulatedPaths[p][t - 1] * Math.exp(drift + diffusion * z);
    }
  }

  // Extract terminal prices
  const terminalPrices = simulatedPaths.map((path) => path[steps]);

  // Statistics on terminal prices
  const sorted = sortedCopy(terminalPrices);
  const mu_T = mean(terminalPrices);
  const sigma_T = stdDev(terminalPrices, mu_T);

  const percentiles = {
    p1: percentileFromSorted(sorted, 0.01),
    p5: percentileFromSorted(sorted, 0.05),
    p10: percentileFromSorted(sorted, 0.10),
    p25: percentileFromSorted(sorted, 0.25),
    p50: percentileFromSorted(sorted, 0.50),
    p75: percentileFromSorted(sorted, 0.75),
    p90: percentileFromSorted(sorted, 0.90),
    p95: percentileFromSorted(sorted, 0.95),
    p99: percentileFromSorted(sorted, 0.99),
  };

  // VaR & CVaR expressed as loss from S0 (positive = loss)
  // Convert terminal prices to returns relative to S0
  const terminalReturns = terminalPrices.map((p) => (p - S0) / S0);
  const sortedReturns = sortedCopy(terminalReturns);

  const var95Return = -percentileFromSorted(sortedReturns, 0.05);
  const var99Return = -percentileFromSorted(sortedReturns, 0.01);

  const cutoff95 = Math.floor(0.05 * sortedReturns.length);
  const cutoff99 = Math.floor(0.01 * sortedReturns.length);

  const cvar95Return =
    cutoff95 === 0
      ? -sortedReturns[0]
      : -sortedReturns.slice(0, cutoff95).reduce((a, b) => a + b, 0) / cutoff95;

  const cvar99Return =
    cutoff99 === 0
      ? -sortedReturns[0]
      : -sortedReturns.slice(0, cutoff99).reduce((a, b) => a + b, 0) / cutoff99;

  // Probability that terminal price >= targetPrice
  let probabilityOfTarget: number | null = null;
  if (targetPrice !== undefined) {
    const above = terminalPrices.filter((p) => p >= targetPrice).length;
    probabilityOfTarget = above / paths;
  }

  return {
    simulatedPaths,
    terminalPrices,
    percentiles,
    meanTerminal: mu_T,
    stdTerminal: sigma_T,
    var95: var95Return * S0,   // express as dollar loss from S0
    var99: var99Return * S0,
    cvar95: cvar95Return * S0,
    cvar99: cvar99Return * S0,
    probabilityOfTarget,
    dt,
  };
}

/**
 * Run a memory-efficient Monte Carlo that does NOT store all paths.
 *
 * Useful for large simulations where only the terminal distribution matters.
 * Returns a reduced result without the simulatedPaths matrix.
 */
export function runMonteCarloLite(
  input: MonteCarloInput
): Omit<MonteCarloResult, "simulatedPaths"> {
  const { S0, mu, sigma, T, steps, paths, seed, targetPrice } = input;

  if (S0 <= 0) throw new Error("S0 must be positive");
  if (sigma < 0) throw new Error("sigma must be non-negative");
  if (T <= 0) throw new Error("T must be positive");
  if (steps <= 0) throw new Error("steps must be positive");
  if (paths <= 0) throw new Error("paths must be positive");

  const dt = T / steps;
  const drift = (mu - 0.5 * sigma * sigma) * dt;
  const diffusion = sigma * Math.sqrt(dt);
  const rand = seed !== undefined ? mulberry32(seed) : Math.random.bind(Math);

  const terminalPrices: number[] = new Array(paths);

  for (let p = 0; p < paths; p++) {
    let S = S0;
    for (let t = 0; t < steps; t++) {
      const u1 = rand();
      const u2 = rand();
      const [z] = boxMuller(u1, u2);
      S = S * Math.exp(drift + diffusion * z);
    }
    terminalPrices[p] = S;
  }

  const sorted = sortedCopy(terminalPrices);
  const mu_T = mean(terminalPrices);
  const sigma_T = stdDev(terminalPrices, mu_T);

  const percentiles = {
    p1: percentileFromSorted(sorted, 0.01),
    p5: percentileFromSorted(sorted, 0.05),
    p10: percentileFromSorted(sorted, 0.10),
    p25: percentileFromSorted(sorted, 0.25),
    p50: percentileFromSorted(sorted, 0.50),
    p75: percentileFromSorted(sorted, 0.75),
    p90: percentileFromSorted(sorted, 0.90),
    p95: percentileFromSorted(sorted, 0.95),
    p99: percentileFromSorted(sorted, 0.99),
  };

  const terminalReturns = terminalPrices.map((p) => (p - S0) / S0);
  const sortedReturns = sortedCopy(terminalReturns);

  const var95Return = -percentileFromSorted(sortedReturns, 0.05);
  const var99Return = -percentileFromSorted(sortedReturns, 0.01);

  const cutoff95 = Math.max(1, Math.floor(0.05 * sortedReturns.length));
  const cutoff99 = Math.max(1, Math.floor(0.01 * sortedReturns.length));

  const cvar95Return =
    -sortedReturns.slice(0, cutoff95).reduce((a, b) => a + b, 0) / cutoff95;
  const cvar99Return =
    -sortedReturns.slice(0, cutoff99).reduce((a, b) => a + b, 0) / cutoff99;

  let probabilityOfTarget: number | null = null;
  if (targetPrice !== undefined) {
    probabilityOfTarget =
      terminalPrices.filter((p) => p >= targetPrice).length / paths;
  }

  return {
    terminalPrices,
    percentiles,
    meanTerminal: mu_T,
    stdTerminal: sigma_T,
    var95: var95Return * S0,
    var99: var99Return * S0,
    cvar95: cvar95Return * S0,
    cvar99: cvar99Return * S0,
    probabilityOfTarget,
    dt,
  };
}

/**
 * Analytical GBM terminal statistics (closed-form for comparison with MC).
 *
 * E[S_T]       = S0 × exp(μT)
 * Var[S_T]     = S0² × exp(2μT) × (exp(σ²T) − 1)
 * Median[S_T]  = S0 × exp((μ − σ²/2)T)
 */
export function gbmAnalyticalStats(
  S0: number,
  mu: number,
  sigma: number,
  T: number
): { mean: number; variance: number; stdDev: number; median: number } {
  const meanS = S0 * Math.exp(mu * T);
  const varS = S0 ** 2 * Math.exp(2 * mu * T) * (Math.exp(sigma ** 2 * T) - 1);
  const medianS = S0 * Math.exp((mu - 0.5 * sigma ** 2) * T);
  return {
    mean: meanS,
    variance: varS,
    stdDev: Math.sqrt(varS),
    median: medianS,
  };
}
