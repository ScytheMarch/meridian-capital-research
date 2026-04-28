/**
 * SEC ticker → CIK lookup.
 *
 * SEC EDGAR indexes filings by 10-digit zero-padded CIK numbers, not tickers.
 * This module loads SEC's free company_tickers.json index once per server
 * process and exposes a fast in-memory map from ticker symbol → padded CIK.
 *
 * The index is ~2 MB, updated daily by the SEC. Since tickers → CIKs are
 * effectively permanent (companies don't change their CIK), loading this once
 * at first use and keeping it in memory for the process lifetime is safe.
 *
 * A promise-level singleton ensures concurrent cold-start requests share one
 * upstream fetch instead of each firing their own.
 */
import { fetchSec } from "./edgar-client";

// SEC's public registry of all ticker ↔ CIK mappings. Format:
// { "0": { cik_str: 320193, ticker: "AAPL", title: "Apple Inc." }, ... }
const TICKER_INDEX_URL = "https://www.sec.gov/files/company_tickers.json";

interface TickerRow {
  cik_str: number;
  ticker: string;
  title: string;
}

type TickerIndex = Record<string, TickerRow>;

// ─────────────────────────────────────────────────────────────────────────────
// Singleton map
// ─────────────────────────────────────────────────────────────────────────────

/** ticker (uppercase) → 10-digit zero-padded CIK string */
let _tickerToCik: Map<string, string> | null = null;
/** In-flight promise so concurrent callers share one fetch. */
let _loading: Promise<Map<string, string>> | null = null;

async function loadTickerMap(): Promise<Map<string, string>> {
  const raw = await fetchSec<TickerIndex>(TICKER_INDEX_URL);
  const map = new Map<string, string>();
  for (const row of Object.values(raw)) {
    if (!row?.ticker || typeof row.cik_str !== "number") continue;
    map.set(row.ticker.toUpperCase(), String(row.cik_str).padStart(10, "0"));
  }
  return map;
}

/**
 * Return the 10-digit zero-padded CIK for a ticker, or null if not found.
 * Loads and caches the SEC ticker index on first call.
 */
export async function getCikForTicker(ticker: string): Promise<string | null> {
  if (!_tickerToCik) {
    if (!_loading) {
      _loading = loadTickerMap().then((m) => {
        _tickerToCik = m;
        _loading = null;
        return m;
      });
    }
    await _loading;
  }
  return _tickerToCik?.get(ticker.trim().toUpperCase()) ?? null;
}

/** Test/debug helper — force a reload on next call. */
export function resetCikMap(): void {
  _tickerToCik = null;
  _loading = null;
}
