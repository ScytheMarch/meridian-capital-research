/**
 * Treasury Data Cache
 *
 * In-memory cache with TTL for Treasury data. Prevents excessive fetches
 * to upstream sources and provides instant responses for recently-fetched data.
 *
 * Design:
 * - Server-side only (runs in Next.js API routes / server components)
 * - Key-value store with per-entry TTL
 * - Automatic stale entry eviction on access
 * - Optional snapshot persistence (write to disk for cold-start recovery)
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
  /** The data date (e.g., "2024-04-08" for the curve date). */
  dataDate: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Default TTLs
// ─────────────────────────────────────────────────────────────────────────────

/** Cache TTL presets in milliseconds. */
export const CACHE_TTL = {
  /** Yield curve during market hours: 5 minutes (data updates once daily, but we check). */
  YIELD_CURVE: 5 * 60 * 1000,
  /** FedInvest securities: 15 minutes (EOD data, updates once daily). */
  SECURITIES: 15 * 60 * 1000,
  /** Historical data: 1 hour (rarely changes). */
  HISTORICAL: 60 * 60 * 1000,
  /** Status check: 1 minute. */
  STATUS: 60 * 1000,
  /** After market close: extend TTLs. */
  AFTER_HOURS_MULTIPLIER: 6,
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Cache Implementation
// ─────────────────────────────────────────────────────────────────────────────

export class TreasuryCache {
  private store = new Map<string, CacheEntry<unknown>>();

  /**
   * Get a cached value if it exists and is not expired.
   * Returns null if not found or expired.
   */
  get<T>(key: string): { data: T; dataDate: string; storedAt: string } | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    const age = Date.now() - new Date(entry.storedAt).getTime();
    if (age > entry.ttlMs) {
      this.store.delete(key);
      return null;
    }

    return {
      data: entry.data as T,
      dataDate: entry.dataDate,
      storedAt: entry.storedAt,
    };
  }

  /**
   * Store a value in the cache.
   */
  set<T>(key: string, data: T, dataDate: string, ttlMs: number): void {
    this.store.set(key, {
      data,
      storedAt: new Date().toISOString(),
      ttlMs,
      dataDate,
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
   * Get metadata about the cache state (for debugging/status).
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
   * Evict all expired entries. Called periodically for cleanup.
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

  /**
   * Export current cache state as a JSON-serializable snapshot.
   * Used for persistence across server restarts.
   */
  exportSnapshot(): Record<string, CacheEntry<unknown>> {
    const snapshot: Record<string, CacheEntry<unknown>> = {};
    for (const [key, entry] of this.store) {
      snapshot[key] = entry;
    }
    return snapshot;
  }

  /**
   * Import a previously exported snapshot.
   * Only imports entries that haven't expired.
   */
  importSnapshot(snapshot: Record<string, CacheEntry<unknown>>): number {
    let imported = 0;
    const now = Date.now();

    for (const [key, entry] of Object.entries(snapshot)) {
      const age = now - new Date(entry.storedAt).getTime();
      if (age <= entry.ttlMs) {
        this.store.set(key, entry);
        imported++;
      }
    }

    return imported;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Singleton
// ─────────────────────────────────────────────────────────────────────────────

/** Global treasury cache instance (server-side singleton). */
let _instance: TreasuryCache | null = null;

export function getTreasuryCache(): TreasuryCache {
  if (!_instance) {
    _instance = new TreasuryCache();
  }
  return _instance;
}
