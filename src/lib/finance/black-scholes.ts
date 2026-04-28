/**
 * Black-Scholes-Merton option pricing model.
 *
 * Generalised BSM formula with continuous dividend yield q (Merton 1973):
 *
 *   C = S·e^{−qT}·N(d₁) − K·e^{−rT}·N(d₂)
 *   P = K·e^{−rT}·N(−d₂) − S·e^{−qT}·N(−d₁)
 *
 *   d₁ = [ln(S/K) + (r − q + σ²/2)T] / (σ√T)
 *   d₂ = d₁ − σ√T
 *
 * Greeks (all analytically derived):
 *   Delta  = ∂V/∂S
 *   Gamma  = ∂²V/∂S²
 *   Theta  = ∂V/∂T  (expressed per calendar day)
 *   Vega   = ∂V/∂σ  (per 1% change in vol)
 *   Rho    = ∂V/∂r  (per 1% change in r)
 *   Lambda = (∂V/∂S) × (S/V)   (elasticity / leverage)
 *   Vanna  = ∂²V/∂S∂σ
 *   Charm  = ∂²V/∂S∂T          (delta bleed)
 *
 * Implied volatility: solved via Newton-Raphson with Vega as the derivative,
 * with bisection fallback when Vega is near zero.
 *
 * Put-Call Parity:   C − P = S·e^{−qT} − K·e^{−rT}
 */

import type {
  BlackScholesInput,
  BlackScholesResult,
  ImpliedVolatilityResult,
  OptionType,
  PutCallParityCheck,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Standard normal distribution helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Standard normal CDF using the Abramowitz & Stegun rational approximation.
 * Maximum absolute error: 7.5×10⁻⁸.
 */
export function normCDF(x: number): number {
  if (x < -10) return 0;
  if (x > 10) return 1;
  const isNeg = x < 0;
  const absX = Math.abs(x);
  const t = 1 / (1 + 0.2316419 * absX);
  const poly =
    t *
    (0.319381530 +
      t *
        (-0.356563782 +
          t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const pdf = Math.exp(-0.5 * absX * absX) / Math.sqrt(2 * Math.PI);
  const cdf = 1 - pdf * poly;
  return isNeg ? 1 - cdf : cdf;
}

/** Standard normal PDF. */
export function normPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

// ─────────────────────────────────────────────────────────────────────────────
// d₁ and d₂
// ─────────────────────────────────────────────────────────────────────────────

function computeD1D2(
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  q: number
): { d1: number; d2: number } {
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  return { d1, d2 };
}

// ─────────────────────────────────────────────────────────────────────────────
// Pricing and Greeks
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Price a European call or put option using the Black-Scholes-Merton formula
 * and compute all standard Greeks.
 *
 * @param input - Option parameters (see BlackScholesInput).
 */
export function blackScholes(input: BlackScholesInput): BlackScholesResult {
  const { S, K, T, r, sigma, q = 0, type } = input;

  if (S <= 0) throw new Error("S (underlying price) must be positive");
  if (K <= 0) throw new Error("K (strike) must be positive");
  if (T < 0) throw new Error("T (time to expiry) must be non-negative");
  if (sigma < 0) throw new Error("sigma (volatility) must be non-negative");

  // Handle expired or zero-vol option
  if (T === 0 || sigma === 0) {
    const intrinsic =
      type === "call" ? Math.max(0, S - K) : Math.max(0, K - S);
    return {
      price: intrinsic,
      d1: 0,
      d2: 0,
      delta: type === "call" ? (S > K ? 1 : 0) : S > K ? 0 : -1,
      gamma: 0,
      theta: 0,
      vega: 0,
      rho: 0,
      lambda: 0,
      vanna: 0,
      charm: 0,
    };
  }

  const { d1, d2 } = computeD1D2(S, K, T, r, sigma, q);
  const sqrtT = Math.sqrt(T);
  const eqT = Math.exp(-q * T);
  const erT = Math.exp(-r * T);
  const Nd1 = normCDF(d1);
  const Nd2 = normCDF(d2);
  const Nnd1 = normCDF(-d1);
  const Nnd2 = normCDF(-d2);
  const nd1 = normPDF(d1);

  let price: number;
  let delta: number;
  let rho: number;

  if (type === "call") {
    price = S * eqT * Nd1 - K * erT * Nd2;
    delta = eqT * Nd1;
    rho = K * T * erT * Nd2 * 0.01; // per 1% change in r
  } else {
    price = K * erT * Nnd2 - S * eqT * Nnd1;
    delta = -eqT * Nnd1;
    rho = -K * T * erT * Nnd2 * 0.01;
  }

  // Gamma (same for calls and puts)
  const gamma = (eqT * nd1) / (S * sigma * sqrtT);

  // Theta (per calendar day = per year / 365)
  let theta: number;
  const thetaCommon = -(S * eqT * nd1 * sigma) / (2 * sqrtT);
  if (type === "call") {
    theta = (thetaCommon - r * K * erT * Nd2 + q * S * eqT * Nd1) / 365;
  } else {
    theta = (thetaCommon + r * K * erT * Nnd2 - q * S * eqT * Nnd1) / 365;
  }

  // Vega (per 1% change in sigma)
  const vega = S * eqT * nd1 * sqrtT * 0.01;

  // Lambda (leverage / elasticity)
  const lambda = price > 1e-12 ? delta * (S / price) : 0;

  // Vanna = d(Delta)/d(sigma) = -eqT × nd1 × d2 / sigma
  const vanna = -eqT * nd1 * (d2 / sigma);

  // Charm = d(Delta)/dT
  // For call: e^{-qT} × [q×N(d1) − nd1 × (2(r-q)T − d2×sigma√T) / (2T×sigma√T)]
  let charm: number;
  if (type === "call") {
    charm =
      -eqT *
      (q * Nd1 -
        (nd1 * (2 * (r - q) * T - d2 * sigma * sqrtT)) / (2 * T * sigma * sqrtT));
  } else {
    charm =
      eqT *
      (q * Nnd1 +
        (nd1 * (2 * (r - q) * T - d2 * sigma * sqrtT)) / (2 * T * sigma * sqrtT));
  }

  return { price, d1, d2, delta, gamma, theta, vega, rho, lambda, vanna, charm };
}

// ─────────────────────────────────────────────────────────────────────────────
// Implied volatility
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute the implied volatility that makes the BSM price equal to
 * the observed market price.
 *
 * Algorithm: Newton-Raphson using vega as the derivative. Falls back to
 * bisection if the NR step diverges or vega is too small.
 *
 * @param marketPrice - Observed option price.
 * @param optionType  - "call" or "put".
 * @param S, K, T, r, q - Standard BSM parameters (sigma omitted; that's what we solve for).
 * @param tolerance   - Convergence tolerance on price error.
 * @param maxIter     - Maximum number of NR iterations.
 */
export function impliedVolatility(
  marketPrice: number,
  optionType: OptionType,
  S: number,
  K: number,
  T: number,
  r: number,
  q = 0,
  tolerance = 1e-8,
  maxIter = 100
): ImpliedVolatilityResult {
  if (marketPrice <= 0) {
    return { impliedVolatility: null, iterations: 0, converged: false, finalError: Infinity };
  }

  // Intrinsic value bounds check
  const forward = S * Math.exp((r - q) * T);
  const intrinsic =
    optionType === "call"
      ? Math.max(0, S * Math.exp(-q * T) - K * Math.exp(-r * T))
      : Math.max(0, K * Math.exp(-r * T) - S * Math.exp(-q * T));

  if (marketPrice < intrinsic - tolerance) {
    return { impliedVolatility: null, iterations: 0, converged: false, finalError: Infinity };
  }

  const bsmPrice = (sigma: number) =>
    blackScholes({ S, K, T, r, sigma, q, type: optionType }).price;

  const bsmVega = (sigma: number) =>
    // Vega in $ per unit sigma (not per 1%), so multiply by 100
    blackScholes({ S, K, T, r, sigma, q, type: optionType }).vega * 100;

  // Initial guess: Brenner-Subrahmanyam approximation
  // σ ≈ √(2π/T) × (C/S) for ATM; more generally use Corrado-Miller
  const atmApprox = Math.sqrt((2 * Math.PI) / T) * (marketPrice / S);
  let sigma = Math.max(0.001, Math.min(5, atmApprox));

  let finalError = Infinity;
  let iterations = 0;

  // Newton-Raphson
  for (let i = 1; i <= maxIter; i++) {
    iterations = i;
    const price = bsmPrice(sigma);
    const error = price - marketPrice;
    finalError = Math.abs(error);

    if (finalError < tolerance) {
      return { impliedVolatility: sigma, iterations, converged: true, finalError };
    }

    const vega = bsmVega(sigma);
    if (Math.abs(vega) < 1e-10) break; // vega too small for NR

    const step = error / vega;
    const sigmaNew = sigma - step;

    if (sigmaNew <= 0 || sigmaNew > 10) {
      // Step went out of bounds; fall through to bisection
      break;
    }
    sigma = sigmaNew;
  }

  // Bisection fallback
  let lo = 1e-6;
  let hi = 10;
  const fLo = bsmPrice(lo) - marketPrice;
  const fHi = bsmPrice(hi) - marketPrice;

  if (fLo * fHi > 0) {
    // Price is not bracketed – IV might not exist (deep ITM/OTM extreme)
    return { impliedVolatility: null, iterations, converged: false, finalError };
  }

  for (let i = 0; i < 200; i++) {
    iterations++;
    const mid = (lo + hi) / 2;
    const fMid = bsmPrice(mid) - marketPrice;
    finalError = Math.abs(fMid);

    if (finalError < tolerance || (hi - lo) / 2 < 1e-10) {
      return { impliedVolatility: mid, iterations, converged: true, finalError };
    }

    if (fLo * fMid < 0) hi = mid;
    else lo = mid;
  }

  return {
    impliedVolatility: (lo + hi) / 2,
    iterations,
    converged: false,
    finalError,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Put-Call Parity
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Check put-call parity for European options.
 *
 * C − P = S·e^{−qT} − K·e^{−rT}
 *
 * The parity difference should be ≈ 0 for European options priced under BSM.
 *
 * @param callPrice - Market or BSM call price.
 * @param putPrice  - Market or BSM put price.
 * @param tolerance - Acceptable absolute deviation from zero.
 */
export function putCallParityCheck(
  callPrice: number,
  putPrice: number,
  S: number,
  K: number,
  T: number,
  r: number,
  q = 0,
  tolerance = 1e-6
): PutCallParityCheck {
  const lhs = callPrice - putPrice;
  const rhs = S * Math.exp(-q * T) - K * Math.exp(-r * T);
  const parityDifference = lhs - rhs;
  return {
    callPrice,
    putPrice,
    parityDifference,
    parityHolds: Math.abs(parityDifference) < tolerance,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Convenience re-exports
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Price a European call option.
 */
export function callPrice(
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  q = 0
): number {
  return blackScholes({ S, K, T, r, sigma, q, type: "call" }).price;
}

/**
 * Price a European put option.
 */
export function putPrice(
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  q = 0
): number {
  return blackScholes({ S, K, T, r, sigma, q, type: "put" }).price;
}
