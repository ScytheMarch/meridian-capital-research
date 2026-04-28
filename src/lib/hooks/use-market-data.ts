import { useQuery } from '@tanstack/react-query';
import { marketData } from '../providers/market-data-provider';
import type { ScreenerFilter, SecFilingSummary } from '../providers/types';
import type { TickerTapeItem } from '../providers/yahoo-mappers';

// ─── Query Key Factory ────────────────────────────────────────────────────────

export const marketQueryKeys = {
  all: ['market'] as const,
  summary: () => [...marketQueryKeys.all, 'summary'] as const,
  quote: (symbol: string) => [...marketQueryKeys.all, 'quote', symbol] as const,
  profile: (symbol: string) => [...marketQueryKeys.all, 'profile', symbol] as const,
  historical: (symbol: string, days?: number) =>
    [...marketQueryKeys.all, 'historical', symbol, days ?? 252] as const,
  financials: (symbol: string) => [...marketQueryKeys.all, 'financials', symbol] as const,
  balanceSheet: (symbol: string) => [...marketQueryKeys.all, 'balance-sheet', symbol] as const,
  cashFlow: (symbol: string) => [...marketQueryKeys.all, 'cash-flow', symbol] as const,
  earningsHistory: (symbol: string) =>
    [...marketQueryKeys.all, 'earnings-history', symbol] as const,
  analystRating: (symbol: string) =>
    [...marketQueryKeys.all, 'analyst-rating', symbol] as const,
  news: (symbol?: string) => [...marketQueryKeys.all, 'news', symbol ?? 'all'] as const,
  treasuryYields: () => [...marketQueryKeys.all, 'treasury-yields'] as const,
  screener: (filter?: ScreenerFilter) =>
    [...marketQueryKeys.all, 'screener', filter ?? {}] as const,
  search: (query: string) => [...marketQueryKeys.all, 'search', query] as const,
  optionsChain: (symbol: string) =>
    [...marketQueryKeys.all, 'options-chain', symbol] as const,
  earningsCalendar: () => [...marketQueryKeys.all, 'earnings-calendar'] as const,
  economicCalendar: () => [...marketQueryKeys.all, 'economic-calendar'] as const,
  sectorPerformance: () => [...marketQueryKeys.all, 'sector-performance'] as const,
  commodities: () => [...marketQueryKeys.all, 'commodities'] as const,
  forex: () => [...marketQueryKeys.all, 'forex'] as const,
  crypto: () => [...marketQueryKeys.all, 'crypto'] as const,
  secFilings: (symbol: string) =>
    [...marketQueryKeys.all, 'sec-filings', symbol] as const,
  tickerTape: () => [...marketQueryKeys.all, 'ticker-tape'] as const,
};

// ─── Stale Time Constants ─────────────────────────────────────────────────────

const STALE = {
  /** Real-time data: quotes, summary — 30 seconds */
  REALTIME: 30_000,
  /** Semi-live: sector performance, commodities, forex, crypto — 60 seconds */
  LIVE: 60_000,
  /** Reference data: treasury yields, news — 5 minutes */
  REFERENCE: 5 * 60_000,
  /** Fundamental data: profiles, financials, options — 15 minutes */
  FUNDAMENTALS: 15 * 60_000,
  /** Static / infrequently changed: calendars — 30 minutes */
  CALENDAR: 30 * 60_000,
} as const;

// ─── Hooks ────────────────────────────────────────────────────────────────────

/**
 * Full market overview — indices, gainers/losers, sectors, macro data.
 * Refreshes every 30 seconds.
 */
export function useMarketSummary() {
  return useQuery({
    queryKey: marketQueryKeys.summary(),
    queryFn: () => marketData.getMarketSummary(),
    staleTime: STALE.REALTIME,
    refetchInterval: 60_000,
  });
}

/**
 * Real-time quote for a single ticker.
 * Disabled when symbol is empty.
 */
export function useQuote(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.quote(symbol),
    queryFn: () => marketData.getQuote(symbol),
    staleTime: STALE.REALTIME,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Full company profile including description, CEO, employees, etc.
 * Stale after 15 minutes (fundamentals rarely change intraday).
 */
export function useProfile(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.profile(symbol),
    queryFn: () => marketData.getProfile(symbol),
    staleTime: STALE.FUNDAMENTALS,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * OHLCV historical prices for charting.
 * @param days Number of trading days (default 252 = ~1 year)
 */
export function useHistoricalPrices(symbol: string, days?: number) {
  return useQuery({
    queryKey: marketQueryKeys.historical(symbol, days),
    queryFn: () => marketData.getHistoricalPrices(symbol, days),
    staleTime: STALE.FUNDAMENTALS,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Annual income statement data (3 years).
 */
export function useFinancials(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.financials(symbol),
    queryFn: () => marketData.getFinancials(symbol),
    staleTime: STALE.FUNDAMENTALS,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Annual balance sheet data (3 years).
 */
export function useBalanceSheet(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.balanceSheet(symbol),
    queryFn: () => marketData.getBalanceSheet(symbol),
    staleTime: STALE.FUNDAMENTALS,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Annual cash flow statement data (3 years).
 */
export function useCashFlow(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.cashFlow(symbol),
    queryFn: () => marketData.getCashFlow(symbol),
    staleTime: STALE.FUNDAMENTALS,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Historical earnings reports (4 quarters) for a ticker.
 */
export function useEarningsHistory(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.earningsHistory(symbol),
    queryFn: () => marketData.getEarningsHistory(symbol),
    staleTime: STALE.FUNDAMENTALS,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Analyst consensus rating and price target for a ticker.
 */
export function useAnalystRating(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.analystRating(symbol),
    queryFn: () => marketData.getAnalystRating(symbol),
    staleTime: STALE.FUNDAMENTALS,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Financial news items. Pass a symbol to filter by related tickers,
 * or omit to get all news.
 */
export function useNews(symbol?: string) {
  return useQuery({
    queryKey: marketQueryKeys.news(symbol),
    queryFn: () => marketData.getNews(symbol),
    staleTime: STALE.REFERENCE,
  });
}

/**
 * US Treasury yield curve data.
 */
export function useTreasuryYields() {
  return useQuery({
    queryKey: marketQueryKeys.treasuryYields(),
    queryFn: () => marketData.getTreasuryYields(),
    staleTime: STALE.REFERENCE,
  });
}

/**
 * Stock screener results. Accepts an optional filter/sort object.
 */
export function useScreener(filter?: ScreenerFilter) {
  return useQuery({
    queryKey: marketQueryKeys.screener(filter),
    queryFn: () => marketData.getScreenerResults(filter),
    staleTime: STALE.LIVE,
  });
}

/**
 * Typeahead / symbol search. Disabled when query is shorter than 1 character.
 */
export function useSearch(query: string) {
  return useQuery({
    queryKey: marketQueryKeys.search(query),
    queryFn: () => marketData.search(query),
    staleTime: STALE.REFERENCE,
    enabled: query.trim().length >= 1,
    // Avoid hammering the provider on every keystroke
    placeholderData: (prev) => prev,
  });
}

/**
 * Options chain (calls + puts, multiple expirations) for a ticker.
 */
export function useOptionsChain(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.optionsChain(symbol),
    queryFn: () => marketData.getOptionsChain(symbol),
    staleTime: STALE.LIVE,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Upcoming earnings calendar entries.
 */
export function useEarningsCalendar() {
  return useQuery({
    queryKey: marketQueryKeys.earningsCalendar(),
    queryFn: () => marketData.getEarningsCalendar(),
    staleTime: STALE.CALENDAR,
  });
}

/**
 * Upcoming macro economic events (CPI, jobs reports, etc.).
 */
export function useEconomicCalendar() {
  return useQuery({
    queryKey: marketQueryKeys.economicCalendar(),
    queryFn: () => marketData.getEconomicCalendar(),
    staleTime: STALE.CALENDAR,
  });
}

/**
 * GICS sector performance with ETF proxy symbols and YTD returns.
 */
export function useSectorPerformance() {
  return useQuery({
    queryKey: marketQueryKeys.sectorPerformance(),
    queryFn: () => marketData.getSectorPerformance(),
    staleTime: STALE.LIVE,
  });
}

/**
 * Commodity spot/futures prices (Gold, Oil, Nat Gas, Copper, etc.).
 */
export function useCommodities() {
  return useQuery({
    queryKey: marketQueryKeys.commodities(),
    queryFn: () => marketData.getCommodities(),
    staleTime: STALE.LIVE,
  });
}

/**
 * Major forex currency pair rates.
 */
export function useForex() {
  return useQuery({
    queryKey: marketQueryKeys.forex(),
    queryFn: () => marketData.getForex(),
    staleTime: STALE.LIVE,
  });
}

/**
 * Top cryptocurrency prices and market caps.
 */
export function useCrypto() {
  return useQuery({
    queryKey: marketQueryKeys.crypto(),
    queryFn: () => marketData.getCrypto(),
    staleTime: STALE.LIVE,
  });
}

/**
 * Recent SEC filings (10-K, 10-Q, 8-K, DEF 14A, etc.) for a ticker, sourced
 * directly from SEC EDGAR's submissions endpoint. Returns an empty array
 * when the ticker is not in SEC's registry (ADRs, crypto, non-US issuers).
 *
 * Intentionally bypasses `MarketDataProvider` — SEC is an SEC-only feed with
 * no Yahoo analog, so keeping this as a first-class hook avoids forcing every
 * provider implementation to synthesize filings data.
 */
export function useSecFilings(symbol: string) {
  return useQuery({
    queryKey: marketQueryKeys.secFilings(symbol),
    queryFn: async (): Promise<SecFilingSummary[]> => {
      const res = await fetch(
        `/api/market/sec-filings/${encodeURIComponent(symbol)}`,
      );
      if (res.status === 404) return [];
      if (!res.ok) {
        throw new Error(`sec-filings ${symbol} failed: ${res.statusText}`);
      }
      return (await res.json()) as SecFilingSummary[];
    },
    staleTime: STALE.CALENDAR,
    enabled: symbol.trim().length > 0,
  });
}

/**
 * Live ticker-tape feed for the landing page's scrolling strip. Returns a
 * pre-ordered list of indices, rates, commodities, FX, and crypto — each item
 * carries a pre-formatted `price` string and a numeric `change` percent ready
 * to render.
 *
 * Refreshes every 60 seconds so the tape visibly moves during market hours.
 * Bypasses `MarketDataProvider` the same way `useSecFilings` does — the shape
 * is tape-specific and has no analog in any other provider.
 */
export function useTickerTape() {
  return useQuery({
    queryKey: marketQueryKeys.tickerTape(),
    queryFn: async (): Promise<TickerTapeItem[]> => {
      const res = await fetch(`/api/market/ticker-tape`);
      if (!res.ok) {
        throw new Error(`ticker-tape failed: ${res.statusText}`);
      }
      return (await res.json()) as TickerTapeItem[];
    },
    staleTime: STALE.REALTIME,
    refetchInterval: 60_000,
  });
}
