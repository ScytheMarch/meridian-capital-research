/**
 * Portfolio risk metrics.
 *
 * All return inputs are per-period decimals (e.g. daily returns).
 * Annualisation uses the supplied annualisationFactor (default 252 for daily).
 *
 * Metrics:
 *  - Beta & Alpha (OLS regression vs benchmark)
 *  - Annualised volatility (sample std dev × √N)
 *  - Annualised return (geometric)
 *  - Sharpe ratio  = (R_ann − R_f) / σ_ann
 *  - Sortino ratio = (R_ann − R_f) / σ_downside_ann
 *  - Max drawdown  = max peak-to-trough drawdown
 *  - Calmar ratio  = R_ann / |MaxDrawdown|
 *  - VaR (historical, 95% and 99%)
 *  - CVaR / Expected Shortfall (95% and 99%)
 *  - Correlation matrix for a set of return series
 */

import type {
  CorrelationMatrixResult,
  RiskMetricsInput,
  RiskMetricsResult,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Statistical helpers
// ─────────────────────────────────────────────────────────────────────────────

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function sampleVariance(arr: number[], mu?: number): number {
  if (arr.length < 2) return 0;
  const m = mu ?? mean(arr);
  return arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1);
}

function sampleStdDev(arr: number[], mu?: number): number {
  return Math.sqrt(sampleVariance(arr, mu));
}

function covariance(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length < 2) return 0;
  const ma = mean(a);
  const mb = mean(b);
  return a.reduce((s, v, i) => s + (v - ma) * (b[i] - mb), 0) / (a.length - 1);
}

function correlation(a: number[], b: number[]): number {
  const cov = covariance(a, b);
  const sa = sampleStdDev(a);
  const sb = sampleStdDev(b);
  if (sa === 0 || sb === 0) return 0;
  return cov / (sa * sb);
}

/** Sort ascending and return the p-th percentile (linear interpolation). */
function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return NaN;
  const idx = p * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] * (hi - idx) + sorted[hi] * (idx - lo);
}

// ─────────────────────────────────────────────────────────────────────────────
// Historical VaR & CVaR
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Historical Value at Risk.
 *
 * VaR_α = −q_α  where q_α is the α-quantile of the return distribution.
 * A positive VaR means a loss.
 *
 * @param returns         - Array of period returns.
 * @param confidenceLevel - e.g. 0.95 for 95% VaR.
 */
export function historicalVaR(returns: number[], confidenceLevel: number): number {
  if (returns.length === 0) return NaN;
  const sorted = [...returns].sort((a, b) => a - b);
  const alpha = 1 - confidenceLevel;
  return -percentile(sorted, alpha);
}

/**
 * Historical Conditional VaR (Expected Shortfall).
 *
 * CVaR_α = −E[R | R ≤ q_α]
 */
export function historicalCVaR(returns: number[], confidenceLevel: number): number {
  if (returns.length === 0) return NaN;
  const sorted = [...returns].sort((a, b) => a - b);
  const alpha = 1 - confidenceLevel;
  const cutoffIdx = Math.floor(alpha * sorted.length);
  if (cutoffIdx === 0) return -sorted[0];
  const tail = sorted.slice(0, cutoffIdx);
  return -mean(tail);
}

// ─────────────────────────────────────────────────────────────────────────────
// Drawdown
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute the maximum drawdown from a series of period returns.
 *
 * Converts returns to a cumulative wealth index, then finds the largest
 * peak-to-trough decline.
 *
 * @returns Max drawdown as a positive decimal (e.g. 0.25 = 25% drawdown).
 */
export function maxDrawdown(returns: number[]): number {
  if (returns.length === 0) return 0;

  // Build wealth index
  const wealth = [1.0];
  for (const r of returns) {
    wealth.push(wealth[wealth.length - 1] * (1 + r));
  }

  let peak = wealth[0];
  let maxDD = 0;

  for (const w of wealth) {
    if (w > peak) peak = w;
    const dd = (peak - w) / peak;
    if (dd > maxDD) maxDD = dd;
  }

  return maxDD;
}

// ─────────────────────────────────────────────────────────────────────────────
// Beta / Alpha (OLS)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute beta and alpha via OLS regression:
 *   R_portfolio = α + β × R_benchmark + ε
 *
 * β = Cov(R_p, R_b) / Var(R_b)
 * α = mean(R_p) − β × mean(R_b)   (per-period; annualise separately)
 */
export function betaAndAlpha(
  portfolioReturns: number[],
  benchmarkReturns: number[]
): { beta: number; alpha: number } {
  if (portfolioReturns.length !== benchmarkReturns.length) {
    throw new Error("portfolioReturns and benchmarkReturns must have the same length");
  }
  const varB = sampleVariance(benchmarkReturns);
  if (varB === 0) return { beta: 0, alpha: mean(portfolioReturns) };
  const beta = covariance(portfolioReturns, benchmarkReturns) / varB;
  const alpha = mean(portfolioReturns) - beta * mean(benchmarkReturns);
  return { beta, alpha };
}

// ─────────────────────────────────────────────────────────────────────────────
// Main risk-metrics function
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute a comprehensive set of risk metrics for a portfolio.
 */
export function computeRiskMetrics(input: RiskMetricsInput): RiskMetricsResult {
  const {
    portfolioReturns,
    benchmarkReturns,
    riskFreeRate = 0,
    annualisationFactor = 252,
  } = input;

  if (portfolioReturns.length === 0) {
    throw new Error("portfolioReturns must not be empty");
  }

  // Annualised return (geometric)
  const periodicMean = mean(portfolioReturns);
  const annualisedReturn = Math.pow(1 + periodicMean, annualisationFactor) - 1;

  // Annualised volatility
  const periodicVol = sampleStdDev(portfolioReturns, periodicMean);
  const annualisedVolatility = periodicVol * Math.sqrt(annualisationFactor);

  // Annualised risk-free rate converted back to periodic for Sortino downside
  const periodicRF = Math.pow(1 + riskFreeRate, 1 / annualisationFactor) - 1;

  // Sharpe ratio (annualised)
  const sharpeRatio =
    annualisedVolatility === 0
      ? 0
      : (annualisedReturn - riskFreeRate) / annualisedVolatility;

  // Sortino ratio – downside deviation below the periodic risk-free rate
  const downsideReturns = portfolioReturns.filter((r) => r < periodicRF);
  const downsideVar =
    downsideReturns.length < 2
      ? 0
      : downsideReturns.reduce((s, r) => s + (r - periodicRF) ** 2, 0) /
        (downsideReturns.length - 1);
  const annualisedDownsideVol = Math.sqrt(downsideVar * annualisationFactor);
  const sortinoRatio =
    annualisedDownsideVol === 0
      ? 0
      : (annualisedReturn - riskFreeRate) / annualisedDownsideVol;

  // Max drawdown
  const maxDD = maxDrawdown(portfolioReturns);

  // Calmar ratio
  const calmarRatio = maxDD === 0 ? 0 : annualisedReturn / maxDD;

  // VaR & CVaR (historical, on period returns, then express as loss relative to initial value)
  const var95 = historicalVaR(portfolioReturns, 0.95);
  const var99 = historicalVaR(portfolioReturns, 0.99);
  const cvar95 = historicalCVaR(portfolioReturns, 0.95);
  const cvar99 = historicalCVaR(portfolioReturns, 0.99);

  // Beta & Alpha vs benchmark
  let beta: number | null = null;
  let alpha: number | null = null;
  let correlationWithBenchmark: number | null = null;

  if (benchmarkReturns && benchmarkReturns.length === portfolioReturns.length) {
    const ba = betaAndAlpha(portfolioReturns, benchmarkReturns);
    beta = ba.beta;
    alpha = ba.alpha * annualisationFactor; // annualise the per-period alpha
    correlationWithBenchmark = correlation(portfolioReturns, benchmarkReturns);
  }

  return {
    beta,
    alpha,
    annualisedVolatility,
    annualisedReturn,
    sharpeRatio,
    sortinoRatio,
    maxDrawdown: maxDD,
    calmarRatio,
    var95,
    var99,
    cvar95,
    cvar99,
    correlationWithBenchmark,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Correlation matrix
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute a pairwise Pearson correlation matrix for multiple return series.
 *
 * @param returnSeries - Object mapping asset name → array of period returns.
 *                       All arrays must have the same length.
 */
export function correlationMatrix(
  returnSeries: Record<string, number[]>
): CorrelationMatrixResult {
  const assets = Object.keys(returnSeries);
  if (assets.length === 0) throw new Error("returnSeries must not be empty");

  const n = assets.length;
  const matrix: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    matrix[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const rho = correlation(returnSeries[assets[i]], returnSeries[assets[j]]);
      matrix[i][j] = rho;
      matrix[j][i] = rho;
    }
  }

  return { assets, matrix };
}

/**
 * Compute the annualised Sharpe ratio given pre-computed statistics.
 */
export function sharpeRatio(
  annualisedReturn: number,
  annualisedVolatility: number,
  riskFreeRate: number
): number {
  if (annualisedVolatility === 0) return 0;
  return (annualisedReturn - riskFreeRate) / annualisedVolatility;
}

/**
 * Compute portfolio-level volatility given weights, individual vols, and correlation matrix.
 *
 *   σ_p = sqrt(wᵀ Σ w)
 *
 * where Σᵢⱼ = ρᵢⱼ × σᵢ × σⱼ
 */
export function portfolioVolatility(
  weights: number[],
  vols: number[],
  corrMatrix: number[][]
): number {
  const n = weights.length;
  if (vols.length !== n || corrMatrix.length !== n) {
    throw new Error("weights, vols, and corrMatrix must have consistent dimensions");
  }
  let variance = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      variance += weights[i] * weights[j] * vols[i] * vols[j] * corrMatrix[i][j];
    }
  }
  return Math.sqrt(Math.max(0, variance));
}
