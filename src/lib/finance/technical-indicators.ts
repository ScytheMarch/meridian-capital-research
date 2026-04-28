/**
 * Technical indicators computed from OHLCV data arrays.
 *
 * All functions return arrays of the same length as the input, with `null`
 * for positions where not enough prior data is available (look-back period).
 *
 * Indicators implemented:
 *  - SMA   Simple Moving Average
 *  - EMA   Exponential Moving Average
 *  - RSI   Relative Strength Index (Wilder smoothing)
 *  - BB    Bollinger Bands (SMA ± k × std dev)
 *  - MACD  Moving Average Convergence Divergence
 *  - Stoch Stochastic Oscillator (%K, %D)
 *  - ATR   Average True Range (Wilder smoothing)
 *  - OBV   On-Balance Volume
 *  - VWAP  Volume Weighted Average Price (cumulative / intraday reset not modelled)
 */

import type {
  BollingerBandsResult,
  MACDResult,
  OHLCVBar,
  StochasticResult,
  TechnicalIndicatorsResult,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

function arrMean(arr: number[]): number {
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function arrStdDev(arr: number[], mu?: number): number {
  const m = mu ?? arrMean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / arr.length);
}

function closes(bars: OHLCVBar[]): number[] {
  return bars.map((b) => b.close);
}

// ─────────────────────────────────────────────────────────────────────────────
// SMA
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Simple Moving Average.
 *
 * SMA(t) = mean(close[t−period+1 … t])
 *
 * Returns null for the first (period−1) bars.
 */
export function sma(bars: OHLCVBar[], period: number): (number | null)[] {
  if (period <= 0) throw new Error("period must be positive");
  const c = closes(bars);
  return c.map((_, i) => {
    if (i < period - 1) return null;
    return arrMean(c.slice(i - period + 1, i + 1));
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// EMA
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Exponential Moving Average.
 *
 * EMA(t) = α × close(t) + (1−α) × EMA(t−1)
 * α = 2 / (period + 1)
 *
 * The first EMA value is seeded with the SMA of the first (period) closes.
 * Returns null for the first (period−1) bars.
 */
export function ema(bars: OHLCVBar[], period: number): (number | null)[] {
  if (period <= 0) throw new Error("period must be positive");
  const c = closes(bars);
  const alpha = 2 / (period + 1);
  const result: (number | null)[] = new Array(c.length).fill(null);

  if (c.length < period) return result;

  // Seed with SMA
  let prev = arrMean(c.slice(0, period));
  result[period - 1] = prev;

  for (let i = period; i < c.length; i++) {
    const val = alpha * c[i] + (1 - alpha) * prev;
    result[i] = val;
    prev = val;
  }

  return result;
}

/**
 * EMA of an arbitrary value series (used internally by MACD, etc.).
 * Seeds from index 0 (no null prefix).
 */
function emaOfSeries(values: number[], period: number): number[] {
  const alpha = 2 / (period + 1);
  const result: number[] = new Array(values.length).fill(0);
  result[0] = values[0];
  for (let i = 1; i < values.length; i++) {
    result[i] = alpha * values[i] + (1 - alpha) * result[i - 1];
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// RSI
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Relative Strength Index (Wilder, 1978).
 *
 * RS  = AvgGain / AvgLoss
 * RSI = 100 − 100 / (1 + RS)
 *
 * Wilder's smoothing: AvgGain(t) = (AvgGain(t−1)×(n−1) + Gain(t)) / n
 *
 * Returns null for the first (period) bars.
 */
export function rsi(bars: OHLCVBar[], period = 14): (number | null)[] {
  if (period <= 0) throw new Error("period must be positive");
  const c = closes(bars);
  const result: (number | null)[] = new Array(c.length).fill(null);

  if (c.length <= period) return result;

  // Compute gains and losses
  const gains: number[] = new Array(c.length).fill(0);
  const losses: number[] = new Array(c.length).fill(0);
  for (let i = 1; i < c.length; i++) {
    const diff = c[i] - c[i - 1];
    gains[i] = diff > 0 ? diff : 0;
    losses[i] = diff < 0 ? -diff : 0;
  }

  // Seed: simple average of first (period) gains/losses
  let avgGain = arrMean(gains.slice(1, period + 1));
  let avgLoss = arrMean(losses.slice(1, period + 1));

  const rs0 = avgLoss === 0 ? Infinity : avgGain / avgLoss;
  result[period] = 100 - 100 / (1 + rs0);

  for (let i = period + 1; i < c.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
    const rs = avgLoss === 0 ? Infinity : avgGain / avgLoss;
    result[i] = 100 - 100 / (1 + rs);
  }

  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// Bollinger Bands
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Bollinger Bands (John Bollinger, 1983).
 *
 * Middle = SMA(close, period)
 * Upper  = Middle + k × σ(close, period)
 * Lower  = Middle − k × σ(close, period)
 *
 * σ uses population std dev (divides by n, not n−1) as is conventional.
 *
 * @param period - Look-back window (default 20).
 * @param k      - Number of standard deviations (default 2).
 */
export function bollingerBands(
  bars: OHLCVBar[],
  period = 20,
  k = 2
): BollingerBandsResult {
  if (period <= 0) throw new Error("period must be positive");
  const c = closes(bars);

  const upper: (number | null)[] = [];
  const middle: (number | null)[] = [];
  const lower: (number | null)[] = [];
  const bandwidth: (number | null)[] = [];
  const percentB: (number | null)[] = [];

  for (let i = 0; i < c.length; i++) {
    if (i < period - 1) {
      upper.push(null);
      middle.push(null);
      lower.push(null);
      bandwidth.push(null);
      percentB.push(null);
    } else {
      const slice = c.slice(i - period + 1, i + 1);
      const mu = arrMean(slice);
      const sd = arrStdDev(slice, mu);
      const up = mu + k * sd;
      const lo = mu - k * sd;
      upper.push(up);
      middle.push(mu);
      lower.push(lo);
      bandwidth.push(mu === 0 ? 0 : (up - lo) / mu);
      percentB.push(up - lo === 0 ? 0.5 : (c[i] - lo) / (up - lo));
    }
  }

  return { upper, middle, lower, bandwidth, percentB };
}

// ─────────────────────────────────────────────────────────────────────────────
// MACD
// ─────────────────────────────────────────────────────────────────────────────

/**
 * MACD (Moving Average Convergence Divergence).
 *
 * MACD Line   = EMA(fast) − EMA(slow)
 * Signal Line = EMA(MACD Line, signal)
 * Histogram   = MACD Line − Signal Line
 *
 * Standard parameters: fast=12, slow=26, signal=9.
 *
 * Returns null in the first (slow−1) bars for the MACD line, and an
 * additional (signal−1) bars for the signal and histogram.
 */
export function macd(
  bars: OHLCVBar[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): MACDResult {
  if (fastPeriod >= slowPeriod) throw new Error("fastPeriod must be less than slowPeriod");
  const c = closes(bars);

  // Compute full EMAs (seeded from index 0)
  const fastEma = emaOfSeries(c, fastPeriod);
  const slowEma = emaOfSeries(c, slowPeriod);

  // MACD line is meaningful only after slow look-back
  const macdLine: (number | null)[] = c.map((_, i) =>
    i < slowPeriod - 1 ? null : fastEma[i] - slowEma[i]
  );

  // Signal line: EMA of the valid MACD values
  const validMacd = macdLine.filter((v): v is number => v !== null);
  const signalEmaFull = emaOfSeries(validMacd, signalPeriod);

  // Map back into the full array
  const firstValidIdx = slowPeriod - 1;
  const signalLine: (number | null)[] = new Array(c.length).fill(null);
  const histogram: (number | null)[] = new Array(c.length).fill(null);

  for (let i = 0; i < validMacd.length; i++) {
    const fullIdx = firstValidIdx + i;
    if (i < signalPeriod - 1) {
      // Signal not yet warm
      signalLine[fullIdx] = null;
      histogram[fullIdx] = null;
    } else {
      const sig = signalEmaFull[i];
      signalLine[fullIdx] = sig;
      histogram[fullIdx] = (macdLine[fullIdx] as number) - sig;
    }
  }

  return { macdLine, signalLine, histogram };
}

// ─────────────────────────────────────────────────────────────────────────────
// Stochastic Oscillator
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Stochastic Oscillator (Lane, 1950s).
 *
 * %K = 100 × (Close − Lowest Low_n) / (Highest High_n − Lowest Low_n)
 * %D = SMA(%K, dPeriod)
 *
 * @param kPeriod - Look-back for the %K line (default 14).
 * @param dPeriod - Smoothing for the %D line (default 3).
 * @param smooth  - If true, compute "slow stochastic" by smoothing %K first.
 */
export function stochasticOscillator(
  bars: OHLCVBar[],
  kPeriod = 14,
  dPeriod = 3,
  smooth = false
): StochasticResult {
  if (kPeriod <= 0) throw new Error("kPeriod must be positive");

  const percentK: (number | null)[] = new Array(bars.length).fill(null);
  const percentD: (number | null)[] = new Array(bars.length).fill(null);

  for (let i = kPeriod - 1; i < bars.length; i++) {
    const slice = bars.slice(i - kPeriod + 1, i + 1);
    const lowestLow = Math.min(...slice.map((b) => b.low));
    const highestHigh = Math.max(...slice.map((b) => b.high));
    const range = highestHigh - lowestLow;
    percentK[i] = range === 0 ? 50 : (100 * (bars[i].close - lowestLow)) / range;
  }

  // Optional slow stochastic: smooth %K first
  const workingK = smooth
    ? (() => {
        const smoothed: (number | null)[] = new Array(bars.length).fill(null);
        for (let i = kPeriod - 1 + dPeriod - 1; i < bars.length; i++) {
          const vals: number[] = [];
          for (let j = i - dPeriod + 1; j <= i; j++) {
            if (percentK[j] !== null) vals.push(percentK[j] as number);
          }
          if (vals.length === dPeriod) smoothed[i] = arrMean(vals);
        }
        return smoothed;
      })()
    : percentK;

  // %D = SMA(workingK, dPeriod)
  for (let i = 0; i < bars.length; i++) {
    const endIdx = i;
    const startIdx = i - dPeriod + 1;
    if (startIdx < 0) continue;
    const vals: number[] = [];
    for (let j = startIdx; j <= endIdx; j++) {
      if (workingK[j] !== null) vals.push(workingK[j] as number);
    }
    if (vals.length === dPeriod) percentD[i] = arrMean(vals);
  }

  return { percentK: workingK, percentD };
}

// ─────────────────────────────────────────────────────────────────────────────
// ATR
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Average True Range (Wilder, 1978).
 *
 * True Range(t) = max(High−Low, |High−PrevClose|, |Low−PrevClose|)
 * ATR(t) = (ATR(t−1)×(n−1) + TR(t)) / n    (Wilder smoothing)
 *
 * ATR[0] = average of first n TRs.
 * Returns null for the first (period−1) bars.
 */
export function atr(bars: OHLCVBar[], period = 14): (number | null)[] {
  if (period <= 0) throw new Error("period must be positive");
  if (bars.length === 0) return [];

  const tr: number[] = [bars[0].high - bars[0].low]; // first TR: no previous close
  for (let i = 1; i < bars.length; i++) {
    const hl = bars[i].high - bars[i].low;
    const hpc = Math.abs(bars[i].high - bars[i - 1].close);
    const lpc = Math.abs(bars[i].low - bars[i - 1].close);
    tr.push(Math.max(hl, hpc, lpc));
  }

  const result: (number | null)[] = new Array(bars.length).fill(null);
  if (bars.length < period) return result;

  // Seed
  let atrVal = arrMean(tr.slice(0, period));
  result[period - 1] = atrVal;

  for (let i = period; i < bars.length; i++) {
    atrVal = (atrVal * (period - 1) + tr[i]) / period;
    result[i] = atrVal;
  }

  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// OBV
// ─────────────────────────────────────────────────────────────────────────────

/**
 * On-Balance Volume (Granville, 1963).
 *
 * OBV(0) = volume[0]
 * OBV(t) = OBV(t−1) + volume[t]  if close[t] > close[t−1]
 *         = OBV(t−1) − volume[t]  if close[t] < close[t−1]
 *         = OBV(t−1)              if close[t] = close[t−1]
 *
 * Returns a value for every bar (no null prefix).
 */
export function obv(bars: OHLCVBar[]): number[] {
  if (bars.length === 0) return [];
  const result: number[] = [bars[0].volume];
  for (let i = 1; i < bars.length; i++) {
    const prev = result[i - 1];
    if (bars[i].close > bars[i - 1].close) {
      result.push(prev + bars[i].volume);
    } else if (bars[i].close < bars[i - 1].close) {
      result.push(prev - bars[i].volume);
    } else {
      result.push(prev);
    }
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// VWAP
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Volume Weighted Average Price (cumulative).
 *
 * VWAP(t) = Σ(TP_i × Vol_i) / Σ Vol_i    for i = 0 … t
 *
 * Typical Price TP = (High + Low + Close) / 3
 *
 * Note: this is the session-cumulative VWAP. For intraday reset semantics,
 * the caller must split the bars array at each session boundary.
 *
 * Returns null if cumulative volume is zero.
 */
export function vwap(bars: OHLCVBar[]): (number | null)[] {
  let cumTPV = 0; // Σ (TP × Vol)
  let cumVol = 0; // Σ Vol
  return bars.map((b) => {
    const tp = (b.high + b.low + b.close) / 3;
    cumTPV += tp * b.volume;
    cumVol += b.volume;
    return cumVol === 0 ? null : cumTPV / cumVol;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Compound convenience function
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute all technical indicators with default parameters.
 *
 * @param bars        - OHLCV bar array sorted chronologically.
 * @param smaPeriod   - SMA look-back (default 20).
 * @param emaPeriod   - EMA look-back (default 20).
 * @param rsiPeriod   - RSI look-back (default 14).
 * @param bbPeriod    - Bollinger look-back (default 20).
 * @param bbK         - Bollinger band width in σ (default 2).
 * @param macdFast    - MACD fast EMA (default 12).
 * @param macdSlow    - MACD slow EMA (default 26).
 * @param macdSignal  - MACD signal EMA (default 9).
 * @param stochK      - Stochastic %K period (default 14).
 * @param stochD      - Stochastic %D smoothing (default 3).
 * @param atrPeriod   - ATR period (default 14).
 */
export function computeAllIndicators(
  bars: OHLCVBar[],
  smaPeriod = 20,
  emaPeriod = 20,
  rsiPeriod = 14,
  bbPeriod = 20,
  bbK = 2,
  macdFast = 12,
  macdSlow = 26,
  macdSignal = 9,
  stochK = 14,
  stochD = 3,
  atrPeriod = 14
): TechnicalIndicatorsResult {
  return {
    sma: sma(bars, smaPeriod),
    ema: ema(bars, emaPeriod),
    rsi: rsi(bars, rsiPeriod),
    bollingerBands: bollingerBands(bars, bbPeriod, bbK),
    macd: macd(bars, macdFast, macdSlow, macdSignal),
    stochastic: stochasticOscillator(bars, stochK, stochD),
    atr: atr(bars, atrPeriod),
    obv: obv(bars),
    vwap: vwap(bars),
  };
}
