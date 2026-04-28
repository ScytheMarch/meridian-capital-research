import { describe, it, expect } from 'vitest';
import {
  sma,
  ema,
  rsi,
  bollingerBands,
  macd,
  stochasticOscillator,
  atr,
  obv,
  vwap,
} from '@/lib/finance/technical-indicators';
import type { OHLCVBar } from '@/lib/finance/types';

// ─── Helper factories ────────────────────────────────────────────────────────

/** Create a flat OHLCV series where every bar has the same close price. */
function flatBars(close: number, count: number): OHLCVBar[] {
  return Array.from({ length: count }, () => ({
    open: close,
    high: close,
    low: close,
    close,
    volume: 1000,
  }));
}

/** Create an OHLCV series with ascending close prices. */
function ascendingBars(start: number, step: number, count: number): OHLCVBar[] {
  return Array.from({ length: count }, (_, i) => {
    const c = start + i * step;
    return { open: c, high: c + 1, low: c - 1, close: c, volume: 1000 };
  });
}

/** Create a realistic OHLCV series using a simple sine wave for prices. */
function sineBars(count: number): OHLCVBar[] {
  return Array.from({ length: count }, (_, i) => {
    const c = 100 + 20 * Math.sin((2 * Math.PI * i) / 30);
    return {
      open: c - 0.5,
      high: c + 2,
      low: c - 2,
      close: c,
      volume: 500 + 100 * Math.cos((2 * Math.PI * i) / 10),
    };
  });
}

const PERIOD = 20;
const BARS_FLAT_30 = flatBars(100, 30);
const BARS_ASC_50 = ascendingBars(50, 1, 50);
const BARS_SINE_100 = sineBars(100);

// ─── SMA ────────────────────────────────────────────────────────────────────

describe('sma', () => {
  it('returns null for the first (period - 1) bars', () => {
    const result = sma(BARS_FLAT_30, PERIOD);
    for (let i = 0; i < PERIOD - 1; i++) {
      expect(result[i]).toBeNull();
    }
  });

  it('SMA of a constant series equals that constant', () => {
    const result = sma(BARS_FLAT_30, PERIOD);
    const valid = result.filter((v): v is number => v !== null);
    valid.forEach((v) => {
      expect(v).toBeCloseTo(100, 8);
    });
  });

  it('returns the same length as the input', () => {
    const result = sma(BARS_FLAT_30, PERIOD);
    expect(result).toHaveLength(BARS_FLAT_30.length);
  });

  it('SMA of ascending prices increases monotonically', () => {
    const result = sma(BARS_ASC_50, 5);
    const valid = result.filter((v): v is number => v !== null);
    for (let i = 1; i < valid.length; i++) {
      expect(valid[i]).toBeGreaterThan(valid[i - 1]);
    }
  });

  it('throws for non-positive period', () => {
    expect(() => sma(BARS_FLAT_30, 0)).toThrow();
  });
});

// ─── EMA ────────────────────────────────────────────────────────────────────

describe('ema', () => {
  it('returns null for the first (period - 1) bars', () => {
    const result = ema(BARS_FLAT_30, PERIOD);
    for (let i = 0; i < PERIOD - 1; i++) {
      expect(result[i]).toBeNull();
    }
  });

  it('EMA of a constant series equals that constant', () => {
    const result = ema(BARS_FLAT_30, PERIOD);
    const valid = result.filter((v): v is number => v !== null);
    valid.forEach((v) => {
      expect(v).toBeCloseTo(100, 6);
    });
  });

  it('EMA responds more strongly to recent price changes than SMA', () => {
    // Sudden price spike at the end: EMA should be higher than SMA
    const bars: OHLCVBar[] = [
      ...flatBars(100, 30),
      // Large spike
      { open: 100, high: 200, low: 100, close: 200, volume: 1000 },
    ];
    const smaResult = sma(bars, 10);
    const emaResult = ema(bars, 10);
    const lastSMA = smaResult[smaResult.length - 1] as number;
    const lastEMA = emaResult[emaResult.length - 1] as number;
    expect(lastEMA).toBeGreaterThan(lastSMA);
  });

  it('returns array of same length as input', () => {
    const result = ema(BARS_FLAT_30, PERIOD);
    expect(result).toHaveLength(BARS_FLAT_30.length);
  });
});

// ─── RSI ────────────────────────────────────────────────────────────────────

describe('rsi', () => {
  it('returns null for the first (period) bars', () => {
    const result = rsi(BARS_SINE_100, 14);
    for (let i = 0; i < 14; i++) {
      expect(result[i]).toBeNull();
    }
  });

  it('all RSI values are between 0 and 100', () => {
    const result = rsi(BARS_SINE_100, 14);
    const valid = result.filter((v): v is number => v !== null);
    valid.forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    });
  });

  it('RSI is 100 for a perfectly monotonically increasing series', () => {
    const bars = ascendingBars(10, 1, 30);
    const result = rsi(bars, 14);
    const last = result[result.length - 1] as number;
    expect(last).toBeCloseTo(100, 0);
  });

  it('returns array of same length as input', () => {
    const result = rsi(BARS_SINE_100, 14);
    expect(result).toHaveLength(BARS_SINE_100.length);
  });
});

// ─── Bollinger Bands ─────────────────────────────────────────────────────────

describe('bollingerBands', () => {
  it('upper > middle > lower for a valid bar window', () => {
    const result = bollingerBands(BARS_SINE_100, 20, 2);
    for (let i = 19; i < BARS_SINE_100.length; i++) {
      const up = result.upper[i] as number;
      const mid = result.middle[i] as number;
      const lo = result.lower[i] as number;
      if (up !== null && mid !== null && lo !== null) {
        expect(up).toBeGreaterThanOrEqual(mid);
        expect(mid).toBeGreaterThanOrEqual(lo);
      }
    }
  });

  it('for a constant series, upper === lower === middle (no spread)', () => {
    const result = bollingerBands(BARS_FLAT_30, 20, 2);
    const lastUpper = result.upper[result.upper.length - 1] as number;
    const lastMiddle = result.middle[result.middle.length - 1] as number;
    const lastLower = result.lower[result.lower.length - 1] as number;
    expect(lastUpper).toBeCloseTo(lastMiddle, 6);
    expect(lastLower).toBeCloseTo(lastMiddle, 6);
  });

  it('returns null for the first (period - 1) bars in each band', () => {
    const result = bollingerBands(BARS_SINE_100, 20, 2);
    for (let i = 0; i < 19; i++) {
      expect(result.upper[i]).toBeNull();
      expect(result.middle[i]).toBeNull();
      expect(result.lower[i]).toBeNull();
    }
  });

  it('returns arrays of the same length as input', () => {
    const result = bollingerBands(BARS_SINE_100, 20, 2);
    expect(result.upper).toHaveLength(BARS_SINE_100.length);
    expect(result.middle).toHaveLength(BARS_SINE_100.length);
    expect(result.lower).toHaveLength(BARS_SINE_100.length);
  });
});

// ─── MACD ───────────────────────────────────────────────────────────────────

describe('macd', () => {
  it('histogram = MACD line - signal line for all non-null entries', () => {
    const result = macd(BARS_SINE_100, 12, 26, 9);
    for (let i = 0; i < BARS_SINE_100.length; i++) {
      const m = result.macdLine[i];
      const s = result.signalLine[i];
      const h = result.histogram[i];
      if (m !== null && s !== null && h !== null) {
        expect(h).toBeCloseTo(m - s, 8);
      }
    }
  });

  it('MACD line is null for the first (slowPeriod - 1) bars', () => {
    const slowPeriod = 26;
    const result = macd(BARS_SINE_100, 12, slowPeriod, 9);
    for (let i = 0; i < slowPeriod - 1; i++) {
      expect(result.macdLine[i]).toBeNull();
    }
  });

  it('returns arrays of same length as input', () => {
    const result = macd(BARS_SINE_100, 12, 26, 9);
    expect(result.macdLine).toHaveLength(BARS_SINE_100.length);
    expect(result.signalLine).toHaveLength(BARS_SINE_100.length);
    expect(result.histogram).toHaveLength(BARS_SINE_100.length);
  });

  it('throws when fastPeriod >= slowPeriod', () => {
    expect(() => macd(BARS_SINE_100, 26, 12, 9)).toThrow();
    expect(() => macd(BARS_SINE_100, 26, 26, 9)).toThrow();
  });
});

// ─── Stochastic Oscillator ───────────────────────────────────────────────────

describe('stochasticOscillator', () => {
  it('all valid %K values are between 0 and 100', () => {
    const result = stochasticOscillator(BARS_SINE_100, 14, 3);
    const valid = result.percentK.filter((v): v is number => v !== null);
    valid.forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    });
  });

  it('all valid %D values are between 0 and 100', () => {
    const result = stochasticOscillator(BARS_SINE_100, 14, 3);
    const valid = result.percentD.filter((v): v is number => v !== null);
    valid.forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    });
  });

  it('returns arrays of same length as input', () => {
    const result = stochasticOscillator(BARS_SINE_100, 14, 3);
    expect(result.percentK).toHaveLength(BARS_SINE_100.length);
    expect(result.percentD).toHaveLength(BARS_SINE_100.length);
  });
});

// ─── ATR ────────────────────────────────────────────────────────────────────

describe('atr', () => {
  it('all valid ATR values are non-negative', () => {
    const result = atr(BARS_SINE_100, 14);
    const valid = result.filter((v): v is number => v !== null);
    valid.forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(0);
    });
  });

  it('ATR is zero for a flat series (no true range)', () => {
    const bars = flatBars(100, 30);
    const result = atr(bars, 14);
    const last = result[result.length - 1] as number;
    expect(last).toBeCloseTo(0, 6);
  });

  it('returns array of same length as input', () => {
    const result = atr(BARS_SINE_100, 14);
    expect(result).toHaveLength(BARS_SINE_100.length);
  });
});

// ─── OBV ────────────────────────────────────────────────────────────────────

describe('obv', () => {
  it('returns an array of the same length as input (no nulls)', () => {
    const result = obv(BARS_SINE_100);
    expect(result).toHaveLength(BARS_SINE_100.length);
    result.forEach((v) => expect(typeof v).toBe('number'));
  });

  it('starts with the first bar volume', () => {
    const result = obv(BARS_SINE_100);
    expect(result[0]).toBe(BARS_SINE_100[0].volume);
  });

  it('OBV increases when close is up', () => {
    const bars: OHLCVBar[] = [
      { open: 100, high: 101, low: 99, close: 100, volume: 1000 },
      { open: 100, high: 102, low: 100, close: 102, volume: 500 },
    ];
    const result = obv(bars);
    expect(result[1]).toBe(result[0] + 500);
  });

  it('OBV decreases when close is down', () => {
    const bars: OHLCVBar[] = [
      { open: 100, high: 101, low: 99, close: 100, volume: 1000 },
      { open: 100, high: 101, low: 97, close: 98, volume: 700 },
    ];
    const result = obv(bars);
    expect(result[1]).toBe(result[0] - 700);
  });

  it('returns empty array for empty input', () => {
    expect(obv([])).toHaveLength(0);
  });
});

// ─── VWAP ───────────────────────────────────────────────────────────────────

describe('vwap', () => {
  it('returns array of same length as input', () => {
    const result = vwap(BARS_SINE_100);
    expect(result).toHaveLength(BARS_SINE_100.length);
  });

  it('VWAP of a flat series equals the typical price', () => {
    // flat bars: high = low = close = 100 → TP = 100
    const result = vwap(BARS_FLAT_30);
    const valid = result.filter((v): v is number => v !== null);
    valid.forEach((v) => {
      expect(v).toBeCloseTo(100, 6);
    });
  });

  it('all VWAP values are non-null when volume > 0', () => {
    const result = vwap(BARS_FLAT_30);
    result.forEach((v) => {
      expect(v).not.toBeNull();
    });
  });

  it('returns null when cumulative volume is zero', () => {
    const zeroBars: OHLCVBar[] = [
      { open: 100, high: 101, low: 99, close: 100, volume: 0 },
    ];
    const result = vwap(zeroBars);
    expect(result[0]).toBeNull();
  });
});
