/**
 * Market Data Cache
 *
 * In-memory TTL cache shared across Next.js API routes for Yahoo Finance data.
 * Prevents redundant upstream fetches when multiple clients hit the same
 * ticker/endpoint and sits *above* TanStack Query's client cache so both layers
 * can amortize Yahoo round-trips.
 *
 * Design mirrors src/lib/providers/treasury/cache.ts — same key/TTL shape,
 * lazy eviction on access, server-side singleton.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Cache Entry
// ─────────────────────────────────────────────────────────────────────────────

interface CacheEntry<T> {
  data: T;
  /** ISO timestamp when this entry was stored. */
  storedAt: string;
  /** TTL in milliseconds. */
  ttlMs: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// TTL Tiers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Cache TTL presets (milliseconds). Values are tuned to match the React Query
 * `staleTime` tiers in src/lib/hooks/use-market-data.ts so the two caches
 * behave consistently.
 */
export const MARKET_TTL = {
  /** Quotes, market summary — needs to feel live. */
  REALTIME: 30 * 1000,
  /** Sector perf, screener, commodities, forex, crypto, options chain. */
  LIVE: 60 * 1000,
  /** News, typeahead search. */
  REFERENCE: 5 * 60 * 1000,
  /** Profile, historical, financials, balance sheet, cash flow, earnings, analyst. */
  FUNDAMENTALS: 15 * 60 * 1000,
  /** Earnings calendar, economic calendar (rolled-up schedules). */
  CALENDAR: 30 * 60 * 1000,
  /** SEC EDGAR companyfacts blobs — filings change quarterly, safe to cache 24h. */
  SEC_FILINGS: 24 * 60 * 60 * 1000,
} as const;

export type MarketTTLTier = keyof typeof MARKET_TTL;

// ─────────────────────────────────────────────────────────────────────────────
// Cache Implementation
// ─────────────────────────────────────────────────────────────────────────────

export class MarketDataCache {
  private store = new Map<string, CacheEntry<unknown>>();

  /**
   * Get a cached value if it exists and is not expired.
   * Returns null if not found or expired (and evicts expired entries lazily).
   */
  get<T>(key: string): { data: T; storedAt: string } | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    const age = Date.now() - new Date(entry.storedAt).getTime();
    if (age > entry.ttlMs) {
      this.store.delete(key);
      return null;
    }

    return {
      data: entry.data as T,
      storedAt: entry.storedAt,
    };
  }

  /**
   * Store a value in the cache with a TTL tier.
   */
  set<T>(key: string, data: T, tier: MarketTTLTier): void {
    this.store.set(key, {
      data,
      storedAt: new Date().toISOString(),
      ttlMs: MARKET_TTL[tier],
    });
  }

  /**
   * Store a value with an explicit TTL in milliseconds. Useful for testing or
   * one-off entries that don't fit a named tier.
   */
  setWithTtl<T>(key: string, data: T, ttlMs: number): void {
    this.store.set(key, {
      data,
      storedAt: new Date().toISOString(),
      ttlMs,
    });
  }

  /**
   * Check if a key exists and is not expired.
   */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Remove a specific key.
   */
  delete(key: string): void {
    this.store.delete(key);
  }

  /**
   * Clear all entries.
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Debug metadata.
   */
  stats(): {
    entries: number;
    keys: string[];
    oldestEntry: string | null;
  } {
    const keys = Array.from(this.store.keys());
    let oldest: string | null = null;

    for (const [, entry] of this.store) {
      if (!oldest || entry.storedAt < oldest) {
        oldest = entry.storedAt;
      }
    }

    return { entries: keys.length, keys, oldestEntry: oldest };
  }

  /**
   * Evict all expired entries. Safe to call periodically.
   */
  evictExpired(): number {
    let evicted = 0;
    const now = Date.now();

    for (const [key, entry] of this.store) {
      const age = now - new Date(entry.storedAt).getTime();
      if (age > entry.ttlMs) {
        this.store.delete(key);
        evicted++;
      }
    }

    return evicted;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Singleton
// ─────────────────────────────────────────────────────────────────────────────

/** Global market-data cache instance (server-side singleton). */
let _instance: MarketDataCache | null = null;

export function getMarketDataCache(): MarketDataCache {
  if (!_instance) {
    _instance = new MarketDataCache();
  }
  return _instance;
}
