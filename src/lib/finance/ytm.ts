/**
 * Yield-to-Maturity (YTM) solvers.
 *
 * Three root-finding algorithms are implemented:
 *  1. Bisection      – robust, guaranteed convergence, O(log n) iterations.
 *  2. Newton-Raphson – quadratic convergence near the root using the
 *                      analytical price derivative.
 *  3. Brent's method – combines bisection, secant, and inverse quadratic
 *                      interpolation; superlinear convergence with robustness.
 *
 * Objective function: f(y) = P(y) − marketPrice = 0
 * where P(y) = Σ C/(1+y/freq)^t  +  F/(1+y/freq)^N
 */

import type { YTMInput, YTMMethod, YTMResult } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Compute the dirty price of a bond given a trial annual yield. */
function bondPrice(input: YTMInput, annualYield: number): number {
  const { couponRate, faceValue, frequency, periods } = input;
  if (periods === 0) return faceValue;
  const y = annualYield / frequency;
  const c = (couponRate * faceValue) / frequency;
  let price = 0;
  for (let t = 1; t <= periods; t++) {
    const df = Math.pow(1 + y, -t);
    price += t === periods ? (c + faceValue) * df : c * df;
  }
  return price;
}

/**
 * Analytical first derivative of bond price with respect to the periodic yield.
 * dP/dy_annual = (1/freq) × dP/dy_periodic
 *
 * dP/dy_periodic = Σ -t × CF_t / (1+y)^(t+1)
 */
function bondPriceDerivative(input: YTMInput, annualYield: number): number {
  const { couponRate, faceValue, frequency, periods } = input;
  if (periods === 0) return 0;
  const y = annualYield / frequency;
  const c = (couponRate * faceValue) / frequency;
  let dPdy = 0;
  for (let t = 1; t <= periods; t++) {
    const cf = t === periods ? c + faceValue : c;
    dPdy += (-t * cf) / Math.pow(1 + y, t + 1);
  }
  // Chain rule: dP/d(annualYield) = dP/dy_periodic × (1/frequency)
  return dPdy / frequency;
}

// ─────────────────────────────────────────────────────────────────────────────
// Bisection method
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Solve for YTM using the bisection method.
 *
 * Bisection brackets the root in [lo, hi] and repeatedly halves the interval.
 * Convergence is guaranteed whenever f(lo) and f(hi) have opposite signs.
 */
export function solveYTMBisection(
  input: YTMInput,
  tolerance = 1e-10,
  maxIterations = 200
): YTMResult {
  const { price } = input;
  const f = (y: number) => bondPrice(input, y) - price;

  // Initial bracket: bond yields are typically in (0, 2) i.e. 0 % – 200 %.
  let lo = -0.9999; // floor to avoid (1+y)^-t blowing up
  let hi = 20.0; // 2000 % upper bound

  // Sanity-check bracket
  if (f(lo) * f(hi) > 0) {
    // Widen hi
    hi = 100;
    if (f(lo) * f(hi) > 0) {
      return {
        ytm: NaN,
        iterations: 0,
        converged: false,
        method: "bisection",
        finalError: Infinity,
        convergenceData: [],
      };
    }
  }

  const convergenceData: [number, number, number][] = [];
  let mid = 0;

  for (let i = 1; i <= maxIterations; i++) {
    mid = (lo + hi) / 2;
    const fMid = f(mid);
    convergenceData.push([i, mid, Math.abs(fMid)]);

    if (Math.abs(fMid) < tolerance || (hi - lo) / 2 < tolerance) {
      return {
        ytm: mid,
        iterations: i,
        converged: true,
        method: "bisection",
        finalError: Math.abs(fMid),
        convergenceData,
      };
    }

    if (f(lo) * fMid < 0) {
      hi = mid;
    } else {
      lo = mid;
    }
  }

  return {
    ytm: mid,
    iterations: maxIterations,
    converged: false,
    method: "bisection",
    finalError: Math.abs(f(mid)),
    convergenceData,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Newton-Raphson method
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Solve for YTM using Newton-Raphson iteration.
 *
 * Update rule:  y_{n+1} = y_n  −  f(y_n) / f'(y_n)
 *
 * Requires a good initial guess to avoid divergence. We use the approximate
 * YTM formula as the starting point.
 */
export function solveYTMNewtonRaphson(
  input: YTMInput,
  tolerance = 1e-10,
  maxIterations = 100
): YTMResult {
  const { price, couponRate, faceValue, frequency, periods } = input;
  const f = (y: number) => bondPrice(input, y) - price;
  const df = (y: number) => bondPriceDerivative(input, y);

  // Approximate YTM as initial guess
  const coupon = (couponRate * faceValue) / frequency;
  const approxY =
    periods > 0
      ? (coupon + (faceValue - price) / periods) / ((faceValue + price) / 2)
      : 0;

  let y = Math.max(0.001, approxY); // keep positive
  const convergenceData: [number, number, number][] = [];

  for (let i = 1; i <= maxIterations; i++) {
    const fVal = f(y);
    const dfVal = df(y);
    convergenceData.push([i, y, Math.abs(fVal)]);

    if (Math.abs(fVal) < tolerance) {
      return {
        ytm: y,
        iterations: i,
        converged: true,
        method: "newton-raphson",
        finalError: Math.abs(fVal),
        convergenceData,
      };
    }

    if (Math.abs(dfVal) < 1e-15) {
      // Derivative is essentially zero – bail out
      break;
    }

    const yNew = y - fVal / dfVal;
    // Clamp to a valid range to prevent divergence
    y = Math.max(-0.9, Math.min(20, yNew));
  }

  return {
    ytm: y,
    iterations: maxIterations,
    converged: false,
    method: "newton-raphson",
    finalError: Math.abs(f(y)),
    convergenceData,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Brent's method
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Solve for YTM using Brent's method (Brent 1973).
 *
 * Brent's method combines the reliability of bisection with the fast
 * convergence of the secant method and inverse quadratic interpolation.
 * It always maintains a bracketing interval [a, b] and falls back to
 * bisection whenever the interpolation step would leave the bracket.
 */
export function solveYTMBrent(
  input: YTMInput,
  tolerance = 1e-10,
  maxIterations = 200
): YTMResult {
  const { price } = input;
  const f = (y: number) => bondPrice(input, y) - price;

  let a = -0.9999;
  let b = 20.0;
  let fa = f(a);
  let fb = f(b);

  if (fa * fb > 0) {
    b = 100;
    fb = f(b);
    if (fa * fb > 0) {
      return {
        ytm: NaN,
        iterations: 0,
        converged: false,
        method: "brent",
        finalError: Infinity,
        convergenceData: [],
      };
    }
  }

  // Ensure |f(a)| >= |f(b)| (b is the current best guess)
  if (Math.abs(fa) < Math.abs(fb)) {
    [a, b] = [b, a];
    [fa, fb] = [fb, fa];
  }

  let c = a;
  let fc = fa;
  let mflag = true;
  let s = 0;
  let d = 0;

  const convergenceData: [number, number, number][] = [];

  for (let i = 1; i <= maxIterations; i++) {
    if (Math.abs(fb) < tolerance || Math.abs(b - a) < tolerance) {
      convergenceData.push([i, b, Math.abs(fb)]);
      return {
        ytm: b,
        iterations: i,
        converged: true,
        method: "brent",
        finalError: Math.abs(fb),
        convergenceData,
      };
    }

    if (fa !== fc && fb !== fc) {
      // Inverse quadratic interpolation
      s =
        (a * fb * fc) / ((fa - fb) * (fa - fc)) +
        (b * fa * fc) / ((fb - fa) * (fb - fc)) +
        (c * fa * fb) / ((fc - fa) * (fc - fb));
    } else {
      // Secant method
      s = b - fb * ((b - a) / (fb - fa));
    }

    const cond1 = !((3 * a + b) / 4 < s && s < b) && !((3 * a + b) / 4 > s && s > b);
    const cond2 = mflag && Math.abs(s - b) >= Math.abs(b - c) / 2;
    const cond3 = !mflag && Math.abs(s - b) >= Math.abs(c - d) / 2;
    const cond4 = mflag && Math.abs(b - c) < tolerance;
    const cond5 = !mflag && Math.abs(c - d) < tolerance;

    if (cond1 || cond2 || cond3 || cond4 || cond5) {
      s = (a + b) / 2; // bisection
      mflag = true;
    } else {
      mflag = false;
    }

    const fs = f(s);
    convergenceData.push([i, s, Math.abs(fs)]);
    d = c;
    c = b;
    fc = fb;

    if (fa * fs < 0) {
      b = s;
      fb = fs;
    } else {
      a = s;
      fa = fs;
    }

    if (Math.abs(fa) < Math.abs(fb)) {
      [a, b] = [b, a];
      [fa, fb] = [fb, fa];
    }
  }

  return {
    ytm: b,
    iterations: maxIterations,
    converged: false,
    method: "brent",
    finalError: Math.abs(fb),
    convergenceData,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Unified entry point
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Solve for YTM using the specified method.
 *
 * @param input - Bond parameters and market price.
 * @param method - Root-finding algorithm to use.
 * @param tolerance - Convergence tolerance on price error.
 * @param maxIterations - Maximum number of iterations.
 */
export function solveYTM(
  input: YTMInput,
  method: YTMMethod = "brent",
  tolerance = 1e-10,
  maxIterations = 200
): YTMResult {
  switch (method) {
    case "bisection":
      return solveYTMBisection(input, tolerance, maxIterations);
    case "newton-raphson":
      return solveYTMNewtonRaphson(input, tolerance, maxIterations);
    case "brent":
      return solveYTMBrent(input, tolerance, maxIterations);
  }
}
