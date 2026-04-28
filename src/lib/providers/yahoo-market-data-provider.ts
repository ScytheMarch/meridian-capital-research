/**
 * YahooMarketDataProvider
 *
 * Live implementation of `MarketDataProvider` — every method hits a Next.js API
 * route under `/api/market/*` which in turn calls `yahoo-finance2` server-side.
 *
 * Design rules:
 *   • Every method either returns real data, `null` (for methods that return
 *     `T | null` when the route answers 404), or throws
 *     `MarketDataUnavailableError`. There is **no** silent fallback to sample
 *     data at runtime — when the feed is flaky the UI surfaces that honestly
 *     via a <DataUnavailable /> card.
 *   • Three methods (`getTreasuryYields`, `getEconomicCalendar`,
 *     `getEarningsCalendar`) delegate to the bundled sample data because there
 *     is no reliable free source for them; the Treasury page already has its
 *     own FRED integration on a separate provider chain.
 *   • Relative fetch URLs work from client components (the hot path —
 *     everything goes through TanStack Query in `'use client'` components).
 *     For server-side rendering we fall back to an absolute URL built from
 *     `NEXT_PUBLIC_SITE_URL` or `headers().get('host')`.
 */

import type {
  MarketSummary,
  StockQuote,
  StockProfile,
  HistoricalPrice,
  FinancialStatement,
  BalanceSheetItem,
  CashFlowItem,
  EarningsData,
  AnalystRating,
  NewsItem,
  ScreenerResult,
  ScreenerFilter,
  TreasuryYield,
  CommodityPrice,
  ForexRate,
  CryptoPrice,
  SectorPerformance,
  OptionsChain,
  EconomicEvent,
  EarningsCalendarEntry,
  SearchResult,
} from "./types";
import type { MarketDataProvider } from "./market-data-provider";
import {
  treasuryYields as sampleTreasuryYields,
  economicCalendar as sampleEconomicCalendar,
  earningsCalendar as sampleEarningsCalendar,
} from "./sample-market-data";

// ─────────────────────────────────────────────────────────────────────────────
// Error class — every provider failure throws this so TanStack Query's
// `isError` fires cleanly and components can render <DataUnavailable />.
// ─────────────────────────────────────────────────────────────────────────────

export class MarketDataUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MarketDataUnavailableError";
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// URL helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build a URL for a /api/market/* endpoint.
 * - Browser → relative path (fetch resolves against window.location)
 * - Node/SSR → absolute URL from NEXT_PUBLIC_SITE_URL or sensible localhost default
 */
function apiUrl(path: string): string {
  if (typeof window !== "undefined") return path;
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ??
    `http://localhost:${process.env.PORT ?? "3000"}`;
  return `${base.replace(/\/$/, "")}${path}`;
}

/** Low-level fetch wrapper: maps 404 → null, non-2xx → throw, parses JSON. */
async function fetchJson<T>(
  path: string,
  opts: { nullOn404?: boolean; label: string },
): Promise<T | null> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      // Each route already sets its own Cache-Control header. No need to
      // override caching here — let the browser/React Query handle it.
      headers: { Accept: "application/json" },
    });
  } catch (err) {
    // Network error, offline, CORS, aborted — same surface to the caller.
    const detail = err instanceof Error ? err.message : String(err);
    throw new MarketDataUnavailableError(`${opts.label}: ${detail}`);
  }

  if (res.status === 404 && opts.nullOn404) return null;

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as {
      detail?: string;
      error?: string;
    };
    throw new MarketDataUnavailableError(
      `${opts.label} failed (${res.status}): ${
        body.detail ?? body.error ?? res.statusText
      }`,
    );
  }

  return (await res.json()) as T;
}

/** Non-nullable variant — used by list-returning methods where null is invalid. */
async function fetchJsonStrict<T>(path: string, label: string): Promise<T> {
  const data = await fetchJson<T>(path, { label });
  if (data === null) {
    // Only possible if the server sent a 404 despite nullOn404 being false.
    throw new MarketDataUnavailableError(`${label}: empty response`);
  }
  return data;
}

// ─────────────────────────────────────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────────────────────────────────────

export class YahooMarketDataProvider implements MarketDataProvider {
  // ─── Aggregate ──────────────────────────────────────────────────────────────

  async getMarketSummary(): Promise<MarketSummary> {
    return fetchJsonStrict<MarketSummary>("/api/market/summary", "summary");
  }

  // ─── Single-symbol lookups (404 → null) ─────────────────────────────────────

  async getQuote(symbol: string): Promise<StockQuote | null> {
    return fetchJson<StockQuote>(
      `/api/market/quote/${encodeURIComponent(symbol)}`,
      { nullOn404: true, label: `quote ${symbol}` },
    );
  }

  async getProfile(symbol: string): Promise<StockProfile | null> {
    return fetchJson<StockProfile>(
      `/api/market/profile/${encodeURIComponent(symbol)}`,
      { nullOn404: true, label: `profile ${symbol}` },
    );
  }

  async getAnalystRating(symbol: string): Promise<AnalystRating | null> {
    return fetchJson<AnalystRating>(
      `/api/market/analyst/${encodeURIComponent(symbol)}`,
      { nullOn404: true, label: `analyst ${symbol}` },
    );
  }

  async getOptionsChain(symbol: string): Promise<OptionsChain | null> {
    return fetchJson<OptionsChain>(
      `/api/market/options/${encodeURIComponent(symbol)}`,
      { nullOn404: true, label: `options ${symbol}` },
    );
  }

  // ─── Single-symbol lists ────────────────────────────────────────────────────

  async getHistoricalPrices(
    symbol: string,
    days = 252,
  ): Promise<HistoricalPrice[]> {
    return fetchJsonStrict<HistoricalPrice[]>(
      `/api/market/historical/${encodeURIComponent(symbol)}?days=${days}`,
      `historical ${symbol}`,
    );
  }

  async getFinancials(symbol: string): Promise<FinancialStatement[]> {
    return fetchJsonStrict<FinancialStatement[]>(
      `/api/market/financials/${encodeURIComponent(symbol)}`,
      `financials ${symbol}`,
    );
  }

  async getBalanceSheet(symbol: string): Promise<BalanceSheetItem[]> {
    return fetchJsonStrict<BalanceSheetItem[]>(
      `/api/market/balance-sheet/${encodeURIComponent(symbol)}`,
      `balance-sheet ${symbol}`,
    );
  }

  async getCashFlow(symbol: string): Promise<CashFlowItem[]> {
    return fetchJsonStrict<CashFlowItem[]>(
      `/api/market/cash-flow/${encodeURIComponent(symbol)}`,
      `cash-flow ${symbol}`,
    );
  }

  async getEarningsHistory(symbol: string): Promise<EarningsData[]> {
    return fetchJsonStrict<EarningsData[]>(
      `/api/market/earnings/${encodeURIComponent(symbol)}`,
      `earnings ${symbol}`,
    );
  }

  // ─── Broad market collections ───────────────────────────────────────────────

  async getNews(symbol?: string): Promise<NewsItem[]> {
    const q = symbol ? `?symbol=${encodeURIComponent(symbol)}` : "";
    return fetchJsonStrict<NewsItem[]>(
      `/api/market/news${q}`,
      `news${symbol ? ` ${symbol}` : ""}`,
    );
  }

  async getScreenerResults(filter?: ScreenerFilter): Promise<ScreenerResult[]> {
    // The Yahoo preset screener doesn't accept our ScreenerFilter shape
    // directly — we pull the union of useful presets, then apply the filter
    // client-side using the same rules as SampleDataProvider.
    const raw = await fetchJsonStrict<ScreenerResult[]>(
      "/api/market/screener",
      "screener",
    );
    return applyScreenerFilter(raw, filter);
  }

  async getCommodities(): Promise<CommodityPrice[]> {
    return fetchJsonStrict<CommodityPrice[]>(
      "/api/market/commodities",
      "commodities",
    );
  }

  async getForex(): Promise<ForexRate[]> {
    return fetchJsonStrict<ForexRate[]>("/api/market/forex", "forex");
  }

  async getCrypto(): Promise<CryptoPrice[]> {
    return fetchJsonStrict<CryptoPrice[]>("/api/market/crypto", "crypto");
  }

  async getSectorPerformance(): Promise<SectorPerformance[]> {
    return fetchJsonStrict<SectorPerformance[]>(
      "/api/market/sectors",
      "sectors",
    );
  }

  async search(query: string): Promise<SearchResult[]> {
    const q = query.trim();
    if (!q) return [];
    return fetchJsonStrict<SearchResult[]>(
      `/api/market/search?q=${encodeURIComponent(q)}`,
      `search ${q}`,
    );
  }

  // ─── Sample-data fallbacks ──────────────────────────────────────────────────
  // No reliable free source; these render with an "illustrative data" subtitle.

  async getTreasuryYields(): Promise<TreasuryYield[]> {
    // The dashboard's Treasury pages use a separate FRED-backed provider
    // via /api/treasury/*; this path is only hit by code that calls the
    // generic marketData.getTreasuryYields() entrypoint.
    return sampleTreasuryYields;
  }

  async getEconomicCalendar(): Promise<EconomicEvent[]> {
    return sampleEconomicCalendar;
  }

  async getEarningsCalendar(): Promise<EarningsCalendarEntry[]> {
    return sampleEarningsCalendar;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Screener filter — mirrors SampleDataProvider.getScreenerResults so live and
// sample modes behave identically for ScreenerFilter inputs.
// ─────────────────────────────────────────────────────────────────────────────

function applyScreenerFilter(
  results: ScreenerResult[],
  filter?: ScreenerFilter,
): ScreenerResult[] {
  if (!filter) return results;
  let out = [...results];

  if (filter.sector) out = out.filter((r) => r.sector === filter.sector);
  if (filter.industry) out = out.filter((r) => r.industry === filter.industry);
  if (filter.exchange) out = out.filter((r) => r.exchange === filter.exchange);
  if (filter.country) out = out.filter((r) => r.country === filter.country);
  if (filter.minMarketCap !== undefined)
    out = out.filter((r) => r.marketCap >= filter.minMarketCap!);
  if (filter.maxMarketCap !== undefined)
    out = out.filter((r) => r.marketCap <= filter.maxMarketCap!);
  if (filter.minPrice !== undefined)
    out = out.filter((r) => r.price >= filter.minPrice!);
  if (filter.maxPrice !== undefined)
    out = out.filter((r) => r.price <= filter.maxPrice!);
  if (filter.minPe !== undefined)
    out = out.filter((r) => r.pe !== null && r.pe >= filter.minPe!);
  if (filter.maxPe !== undefined)
    out = out.filter((r) => r.pe !== null && r.pe <= filter.maxPe!);
  if (filter.minDividendYield !== undefined)
    out = out.filter(
      (r) =>
        r.dividendYield !== null && r.dividendYield >= filter.minDividendYield!,
    );
  if (filter.minBeta !== undefined)
    out = out.filter((r) => r.beta >= filter.minBeta!);
  if (filter.maxBeta !== undefined)
    out = out.filter((r) => r.beta <= filter.maxBeta!);
  if (filter.minRevenueGrowth !== undefined)
    out = out.filter(
      (r) =>
        r.revenueGrowth !== null &&
        r.revenueGrowth >= filter.minRevenueGrowth!,
    );
  if (filter.minEarningsGrowth !== undefined)
    out = out.filter(
      (r) =>
        r.earningsGrowth !== null &&
        r.earningsGrowth >= filter.minEarningsGrowth!,
    );

  if (filter.sortBy) {
    const key = filter.sortBy;
    const dir = filter.sortDir === "asc" ? 1 : -1;
    out.sort((a, b) => {
      const av = a[key] as number | null;
      const bv = b[key] as number | null;
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return (av > bv ? 1 : av < bv ? -1 : 0) * dir;
    });
  }

  if (filter.limit !== undefined) out = out.slice(0, filter.limit);
  return out;
}
