/**
 * Shared TypeScript types and interfaces for the finance calculation library.
 */

// ─────────────────────────────────────────────────────────────────────────────
// General
// ─────────────────────────────────────────────────────────────────────────────

/** Day-count convention used for accrued-interest and period-length calculations. */
export type DayCountConvention =
  | "30/360"
  | "actual/actual"
  | "actual/360"
  | "actual/365";

/** Compounding frequency per year. */
export type CompoundingFrequency = 1 | 2 | 4 | 12 | 52 | 365;

// ─────────────────────────────────────────────────────────────────────────────
// Bond types
// ─────────────────────────────────────────────────────────────────────────────

export interface BondInput {
  /** Annual coupon rate as a decimal (e.g. 0.05 for 5%). */
  couponRate: number;
  /** Face / par value of the bond. */
  faceValue: number;
  /** Number of coupon payments per year (typically 1 or 2). */
  frequency: CompoundingFrequency;
  /** Total number of remaining coupon periods. */
  periods: number;
  /** Annual yield to maturity as a decimal. */
  ytm: number;
  /** Day-count convention for accrued-interest calculation. */
  dayCount?: DayCountConvention;
}

export interface BondCashFlow {
  period: number;
  /** Years from settlement to this cash flow. */
  time: number;
  cashFlow: number;
  presentValue: number;
  discountFactor: number;
}

export interface BondPriceResult {
  /** Full / dirty price (includes accrued interest). */
  dirtyPrice: number;
  /** Clean / flat price (excludes accrued interest). */
  cleanPrice: number;
  accruedInterest: number;
  /** Present-value breakdown by coupon period. */
  cashFlowTable: BondCashFlow[];
}

export interface AccruedInterestInput {
  couponRate: number;
  faceValue: number;
  frequency: CompoundingFrequency;
  /** Days since last coupon date. */
  daysSinceLastCoupon: number;
  /** Days in the coupon period. */
  daysInCouponPeriod: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// YTM solver types
// ─────────────────────────────────────────────────────────────────────────────

export type YTMMethod = "bisection" | "newton-raphson" | "brent";

export interface YTMInput {
  price: number;
  couponRate: number;
  faceValue: number;
  frequency: CompoundingFrequency;
  periods: number;
}

export interface YTMResult {
  ytm: number;
  iterations: number;
  converged: boolean;
  method: YTMMethod;
  /** Absolute price error at convergence. */
  finalError: number;
  /** Iteration history: [iteration, ytm estimate, price error] tuples. */
  convergenceData: [number, number, number][];
}

// ─────────────────────────────────────────────────────────────────────────────
// Spot-rate bootstrapping
// ─────────────────────────────────────────────────────────────────────────────

export interface ParYield {
  /** Maturity in years. */
  maturity: number;
  /** Par yield as a decimal. */
  parYield: number;
}

export interface SpotRate {
  maturity: number;
  spotRate: number;
}

export interface BootstrapStep {
  maturity: number;
  parYield: number;
  spotRate: number;
  discountFactor: number;
  /** Human-readable explanation of the bootstrapping step. */
  explanation: string;
}

export interface BootstrapResult {
  spotRates: SpotRate[];
  discountFactors: { maturity: number; discountFactor: number }[];
  steps: BootstrapStep[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Forward rates
// ─────────────────────────────────────────────────────────────────────────────

export interface ForwardRate {
  /** Start of the forward period (years). */
  startMaturity: number;
  /** End of the forward period (years). */
  endMaturity: number;
  /** The implied forward rate as a decimal. */
  forwardRate: number;
  /** Discount factor over the forward period. */
  forwardDiscountFactor: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Duration / convexity
// ─────────────────────────────────────────────────────────────────────────────

export interface DurationInput {
  cashFlows: number[];
  /** Times (in years) corresponding to each cash flow. */
  times: number[];
  /** Yield used for discounting (annual, as a decimal). */
  yield: number;
  /** Compounding frequency per year. */
  frequency: CompoundingFrequency;
  price?: number;
}

export interface DurationResult {
  macaulayDuration: number;
  modifiedDuration: number;
  /** Dollar duration = modified duration × price. */
  dollarDuration: number;
  convexity: number;
  price: number;
}

export interface PriceApproximation {
  /** Estimated price from duration alone. */
  durationApproximation: number;
  /** Estimated price from duration + convexity correction. */
  durationConvexityApproximation: number;
  /** Actual recomputed price (requires full repricing). */
  exactPrice?: number;
  yieldChange: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// DCF / valuation
// ─────────────────────────────────────────────────────────────────────────────

export interface WACCInput {
  /** Market value of equity. */
  equityValue: number;
  /** Market value of debt. */
  debtValue: number;
  /** Cost of equity as a decimal (e.g. from CAPM). */
  costOfEquity: number;
  /** Pre-tax cost of debt as a decimal. */
  costOfDebt: number;
  /** Marginal tax rate as a decimal. */
  taxRate: number;
}

export interface FCFProjection {
  year: number;
  revenue: number;
  ebitda: number;
  ebit: number;
  nopat: number;
  /** Capital expenditures (positive = outflow). */
  capex: number;
  /** Change in net working capital (positive = use of cash). */
  deltaWorkingCapital: number;
  /** Depreciation & amortization. */
  da: number;
  freeCashFlow: number;
  discountFactor: number;
  presentValue: number;
}

export interface TerminalValueInput {
  /** Final projected FCF. */
  finalFCF: number;
  wacc: number;
  /** Long-run growth rate for Gordon Growth model. */
  terminalGrowthRate?: number;
  /** EV/EBITDA exit multiple. */
  exitMultiple?: number;
  /** EBITDA in terminal year (required if using exit multiple). */
  terminalEBITDA?: number;
}

export interface TerminalValueResult {
  perpetuityGrowthTV: number | null;
  exitMultipleTV: number | null;
}

export interface DCFInput {
  wacc: WACCInput;
  /** Base-year revenue. */
  baseRevenue: number;
  /** Revenue growth rates by year (as decimals). */
  revenueGrowthRates: number[];
  /** EBITDA margin by year (as decimals). */
  ebitdaMargins: number[];
  /** D&A as % of revenue by year. */
  daPercentOfRevenue: number[];
  /** Capex as % of revenue by year. */
  capexPercentOfRevenue: number[];
  /** Delta NWC as % of revenue by year. */
  nwcPercentOfRevenue: number[];
  taxRate: number;
  terminalGrowthRate: number;
  exitMultiple?: number;
  /** Net debt (debt minus cash) to get from enterprise value to equity value. */
  netDebt: number;
  /** Shares outstanding for per-share calculation. */
  sharesOutstanding?: number;
}

export interface DCFResult {
  wacc: number;
  projections: FCFProjection[];
  pvOfFCFs: number;
  terminalValue: TerminalValueResult;
  pvTerminalValuePerpetuity: number | null;
  pvTerminalValueExitMultiple: number | null;
  enterpriseValuePerpetuity: number | null;
  enterpriseValueExitMultiple: number | null;
  equityValuePerpetuity: number | null;
  equityValueExitMultiple: number | null;
  impliedSharePricePerpetuity: number | null;
  impliedSharePriceExitMultiple: number | null;
  /** Sensitivity: rows = WACC values, cols = growth-rate or exit-multiple values. */
  sensitivityMatrix: SensitivityMatrix;
}

export interface SensitivityMatrix {
  rowLabel: string;
  colLabel: string;
  rowValues: number[];
  colValues: number[];
  /** values[i][j] = implied share price at rowValues[i], colValues[j]. */
  values: number[][];
}

// ─────────────────────────────────────────────────────────────────────────────
// Risk metrics
// ─────────────────────────────────────────────────────────────────────────────

export interface RiskMetricsInput {
  /** Array of portfolio period returns (as decimals). */
  portfolioReturns: number[];
  /** Array of benchmark period returns (as decimals). */
  benchmarkReturns?: number[];
  /** Risk-free rate per period (as a decimal). */
  riskFreeRate?: number;
  /** Annualisation factor (e.g. 252 for daily, 12 for monthly). */
  annualisationFactor?: number;
}

export interface RiskMetricsResult {
  beta: number | null;
  alpha: number | null;
  annualisedVolatility: number;
  annualisedReturn: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdown: number;
  calmarRatio: number;
  /** Value at Risk at the given confidence level (positive = loss). */
  var95: number;
  var99: number;
  /** Conditional VaR / Expected Shortfall. */
  cvar95: number;
  cvar99: number;
  correlationWithBenchmark: number | null;
}

export interface CorrelationMatrixResult {
  assets: string[];
  /** Symmetric correlation matrix. */
  matrix: number[][];
}

// ─────────────────────────────────────────────────────────────────────────────
// Monte Carlo
// ─────────────────────────────────────────────────────────────────────────────

export interface MonteCarloInput {
  /** Initial asset price. */
  S0: number;
  /** Annual drift / expected return (as a decimal). */
  mu: number;
  /** Annual volatility (as a decimal). */
  sigma: number;
  /** Time horizon in years. */
  T: number;
  /** Number of time steps. */
  steps: number;
  /** Number of simulation paths. */
  paths: number;
  /** Optional seed for reproducible results. */
  seed?: number;
  /** Target price level for probability calculation. */
  targetPrice?: number;
}

export interface MonteCarloResult {
  /** paths × (steps+1) matrix of simulated prices. */
  simulatedPaths: number[][];
  /** Terminal prices across all paths. */
  terminalPrices: number[];
  percentiles: {
    p1: number;
    p5: number;
    p10: number;
    p25: number;
    p50: number;
    p75: number;
    p90: number;
    p95: number;
    p99: number;
  };
  /** Mean terminal price. */
  meanTerminal: number;
  /** Standard deviation of terminal prices. */
  stdTerminal: number;
  /** VaR of terminal return at 95% confidence (positive = loss from S0). */
  var95: number;
  var99: number;
  /** CVaR of terminal return at 95% confidence. */
  cvar95: number;
  cvar99: number;
  /** Probability that terminal price >= targetPrice. */
  probabilityOfTarget: number | null;
  /** Time step size in years. */
  dt: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Black-Scholes
// ─────────────────────────────────────────────────────────────────────────────

export type OptionType = "call" | "put";

export interface BlackScholesInput {
  /** Current underlying price. */
  S: number;
  /** Strike price. */
  K: number;
  /** Time to expiration in years. */
  T: number;
  /** Risk-free rate (continuous, as a decimal). */
  r: number;
  /** Annual volatility (as a decimal). */
  sigma: number;
  /** Continuous dividend yield (as a decimal). */
  q?: number;
  type: OptionType;
}

export interface BlackScholesResult {
  price: number;
  d1: number;
  d2: number;
  delta: number;
  gamma: number;
  /** Theta expressed per calendar day. */
  theta: number;
  vega: number;
  rho: number;
  /** Lambda (leverage / elasticity). */
  lambda: number;
  /** Vanna = dDelta/dVol. */
  vanna: number;
  /** Charm = dDelta/dT (delta bleed). */
  charm: number;
}

export interface ImpliedVolatilityResult {
  impliedVolatility: number | null;
  iterations: number;
  converged: boolean;
  finalError: number;
}

export interface PutCallParityCheck {
  callPrice: number;
  putPrice: number;
  /** Theoretical parity difference: C - P - S*exp(-qT) + K*exp(-rT). Should be ~0. */
  parityDifference: number;
  parityHolds: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// OHLCV / technical indicators
// ─────────────────────────────────────────────────────────────────────────────

export interface OHLCVBar {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface BollingerBandsResult {
  upper: (number | null)[];
  middle: (number | null)[];
  lower: (number | null)[];
  /** Bandwidth = (upper - lower) / middle. */
  bandwidth: (number | null)[];
  /** %B = (close - lower) / (upper - lower). */
  percentB: (number | null)[];
}

export interface MACDResult {
  macdLine: (number | null)[];
  signalLine: (number | null)[];
  histogram: (number | null)[];
}

export interface StochasticResult {
  /** %K line. */
  percentK: (number | null)[];
  /** %D line (smoothed %K). */
  percentD: (number | null)[];
}

export interface TechnicalIndicatorsResult {
  sma: (number | null)[];
  ema: (number | null)[];
  rsi: (number | null)[];
  bollingerBands: BollingerBandsResult;
  macd: MACDResult;
  stochastic: StochasticResult;
  atr: (number | null)[];
  obv: number[];
  vwap: (number | null)[];
}
