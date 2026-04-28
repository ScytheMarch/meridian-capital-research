/**
 * Finance calculation library — barrel export.
 *
 * Import anything from this module:
 *   import { priceBond, solveYTM, blackScholes, runMonteCarlo } from "@/lib/finance";
 */

// ─── Types ────────────────────────────────────────────────────────────────────
export type {
  // General
  DayCountConvention,
  CompoundingFrequency,

  // Bonds
  BondInput,
  BondCashFlow,
  BondPriceResult,
  AccruedInterestInput,

  // YTM
  YTMMethod,
  YTMInput,
  YTMResult,

  // Bootstrap
  ParYield,
  SpotRate,
  BootstrapStep,
  BootstrapResult,

  // Forward rates
  ForwardRate,

  // Duration
  DurationInput,
  DurationResult,
  PriceApproximation,

  // DCF
  WACCInput,
  FCFProjection,
  TerminalValueInput,
  TerminalValueResult,
  DCFInput,
  DCFResult,
  SensitivityMatrix,

  // Risk
  RiskMetricsInput,
  RiskMetricsResult,
  CorrelationMatrixResult,

  // Monte Carlo
  MonteCarloInput,
  MonteCarloResult,

  // Black-Scholes
  OptionType,
  BlackScholesInput,
  BlackScholesResult,
  ImpliedVolatilityResult,
  PutCallParityCheck,

  // Technical indicators
  OHLCVBar,
  BollingerBandsResult,
  MACDResult,
  StochasticResult,
  TechnicalIndicatorsResult,
} from "./types";

// ─── Bonds ────────────────────────────────────────────────────────────────────
export {
  accruedInterest,
  priceBond,
  pvCashFlows,
  pvCashFlowTable,
  priceZeroCoupon,
  currentYield,
  approximateYTM,
} from "./bonds";

// ─── YTM solvers ──────────────────────────────────────────────────────────────
export {
  solveYTM,
  solveYTMBisection,
  solveYTMNewtonRaphson,
  solveYTMBrent,
} from "./ytm";

// ─── Spot-rate bootstrapping ──────────────────────────────────────────────────
export {
  bootstrapSpotRates,
  spotRatesToDiscountFactors,
  discountFactorsToContinuousSpotRates,
  interpolateYieldAt,
} from "./bootstrap";
export type { InterpolatedYield } from "./bootstrap";

// ─── Forward rates ────────────────────────────────────────────────────────────
export {
  forwardRate,
  continuousForwardRate,
  forwardRateCurve,
  multiPeriodForwardRates,
  spotRatesToParYields,
} from "./forward-rates";

// ─── Duration & convexity ─────────────────────────────────────────────────────
export {
  computeDuration,
  priceApproximation,
  effectiveDuration,
  effectiveConvexity,
  dv01,
  annuityDuration,
  bondDuration,
} from "./duration";

// ─── DCF ─────────────────────────────────────────────────────────────────────
export {
  computeWACC,
  projectFCFs,
  computeTerminalValue,
  runDCF,
} from "./dcf";

// ─── Risk metrics ─────────────────────────────────────────────────────────────
export {
  historicalVaR,
  historicalCVaR,
  maxDrawdown,
  betaAndAlpha,
  computeRiskMetrics,
  correlationMatrix,
  sharpeRatio,
  portfolioVolatility,
} from "./risk";

// ─── Monte Carlo ──────────────────────────────────────────────────────────────
export {
  runMonteCarlo,
  runMonteCarloLite,
  gbmAnalyticalStats,
} from "./monte-carlo";

// ─── Black-Scholes ────────────────────────────────────────────────────────────
export {
  normCDF,
  normPDF,
  blackScholes,
  impliedVolatility,
  putCallParityCheck,
  callPrice,
  putPrice,
} from "./black-scholes";

// ─── Technical indicators ─────────────────────────────────────────────────────
export {
  sma,
  ema,
  rsi,
  bollingerBands,
  macd,
  stochasticOscillator,
  atr,
  obv,
  vwap,
  computeAllIndicators,
} from "./technical-indicators";
