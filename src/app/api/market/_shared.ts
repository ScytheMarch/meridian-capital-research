/**
 * Shared plumbing for all /api/market/* route handlers.
 *
 * Each route uses `withCache(key, tier, fetcher)` to:
 *   1. Check the server-side market-data cache for a fresh entry
 *   2. Call the Yahoo fetcher if missing / stale
 *   3. Store the result back in the cache
 *   4. Return a standardized success response with a Cache-Control header
 *
 * Failures thrown by the fetcher are converted into a 502 JSON envelope so the
 * client provider can surface them as `MarketDataUnavailableError`, which
 * TanStack Query renders via the shared <DataUnavailable /> card.
 *
 * This helper is intentionally server-only: it imports from
 * `@/lib/providers/market-data-cache` which keeps an in-memory singleton.
 */

import { NextResponse } from "next/server";
import {
  getMarketDataCache,
  MARKET_TTL,
  type MarketTTLTier,
} from "@/lib/providers/market-data-cache";
import YahooFinance from "yahoo-finance2";

// ─────────────────────────────────────────────────────────────────────────────
// Yahoo client singleton — quiet down the internal survey notice, stay lazy.
// ─────────────────────────────────────────────────────────────────────────────

type YahooClient = InstanceType<typeof YahooFinance>;

let _yf: YahooClient | null = null;
export function getYahoo(): YahooClient {
  if (!_yf) {
    _yf = new YahooFinance({
      suppressNotices: ["yahooSurvey", "ripHistorical"],
    });
  }
  return _yf;
}

// ─────────────────────────────────────────────────────────────────────────────
// Cache-Control tiers → matches the MarketDataCache TTL tiers
// ─────────────────────────────────────────────────────────────────────────────

const CACHE_CONTROL: Record<MarketTTLTier, string> = {
  REALTIME: "public, s-maxage=30, stale-while-revalidate=60",
  LIVE: "public, s-maxage=60, stale-while-revalidate=120",
  REFERENCE: "public, s-maxage=300, stale-while-revalidate=600",
  FUNDAMENTALS: "public, s-maxage=900, stale-while-revalidate=1800",
  CALENDAR: "public, s-maxage=1800, stale-while-revalidate=3600",
  SEC_FILINGS: "public, s-maxage=86400, stale-while-revalidate=172800",
};

// ─────────────────────────────────────────────────────────────────────────────
// withCache — the workhorse wrapper every route uses
// ─────────────────────────────────────────────────────────────────────────────

export async function withCache<T>(
  cacheKey: string,
  tier: MarketTTLTier,
  fetcher: () => Promise<T>,
  opts?: { routeName?: string },
): Promise<NextResponse> {
  const cache = getMarketDataCache();
  const cached = cache.get<T>(cacheKey);
  if (cached) {
    return NextResponse.json(cached.data, {
      headers: {
        "Cache-Control": CACHE_CONTROL[tier],
        "X-Cache": "HIT",
        "X-Stored-At": cached.storedAt,
      },
    });
  }

  try {
    const data = await fetcher();
    cache.set(cacheKey, data, tier);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": CACHE_CONTROL[tier],
        "X-Cache": "MISS",
      },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    const routeName = opts?.routeName ?? cacheKey;
    // Don't leak the full stack to the client, but log it server-side.
    console.error(`[API] /api/market/${routeName} error:`, err);

    // Yahoo returns a structured NotFoundError for delisted tickers.
    const isNotFound =
      (err as { name?: string } | null)?.name === "NotFoundError" ||
      /not found|HTTP 404/i.test(detail);
    if (isNotFound) {
      return NextResponse.json(
        { error: "not_found", detail: "Symbol not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: "data_unavailable", detail },
      { status: 502 },
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Small helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Normalize a user-supplied ticker param. */
export function normalizeSymbol(s: string): string {
  return decodeURIComponent(s).trim().toUpperCase();
}

/** Re-export TTL for routes that want raw numbers. */
export { MARKET_TTL };
