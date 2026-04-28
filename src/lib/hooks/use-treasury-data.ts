/**
 * TanStack Query hooks for Treasury data.
 *
 * All hooks fetch from the internal API routes (/api/treasury/*),
 * which handle server-side data fetching, caching, and source resolution.
 *
 * Every hook returns data wrapped in TreasuryDataEnvelope, ensuring
 * the UI always has access to source provenance and freshness status.
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import type {
  TreasuryDataEnvelope,
  YieldCurveSnapshot,
  TreasurySecurity,
  DataFeedStatus,
} from "@/lib/providers/treasury/types";

// ─────────────────────────────────────────────────────────────────────────────
// Query Keys
// ─────────────────────────────────────────────────────────────────────────────

export const treasuryQueryKeys = {
  all: ["treasury"] as const,
  yieldCurve: (date?: string) =>
    [...treasuryQueryKeys.all, "yield-curve", date ?? "latest"] as const,
  yieldCurveRange: (days: number) =>
    [...treasuryQueryKeys.all, "yield-curve-range", days] as const,
  securities: () => [...treasuryQueryKeys.all, "securities"] as const,
  bills: () => [...treasuryQueryKeys.all, "bills"] as const,
  status: () => [...treasuryQueryKeys.all, "status"] as const,
};

/** Bundled yield-curve range response — see /api/treasury/yield-curve/range. */
export interface YieldCurveRangeBundle {
  /** ISO YYYY-MM-DD strings, most-recent first. */
  dates: string[];
  /** Snapshot per date; null when that date had no data. */
  curves: Record<string, YieldCurveSnapshot | null>;
  days: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Stale Times
// ─────────────────────────────────────────────────────────────────────────────

const STALE = {
  /** Yield curve: 5 minutes (updates once daily, but check periodically). */
  YIELD_CURVE: 5 * 60 * 1000,
  /** Securities: 15 minutes (EOD data). */
  SECURITIES: 15 * 60 * 1000,
  /** Feed status: 1 minute (for pre-release countdowns). */
  STATUS: 60 * 1000,
};

// ─────────────────────────────────────────────────────────────────────────────
// Fetch Helpers
// ─────────────────────────────────────────────────────────────────────────────

async function fetchTreasuryAPI<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Treasury API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

// ─────────────────────────────────────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fetch the current Treasury yield curve.
 * Includes source provenance, feed status, and curve slope measures.
 */
export function useTreasuryYieldCurve(
  date?: string,
  opts?: { enabled?: boolean },
) {
  const queryParam = date ? `?date=${date}` : "";
  return useQuery({
    queryKey: treasuryQueryKeys.yieldCurve(date),
    queryFn: () =>
      fetchTreasuryAPI<TreasuryDataEnvelope<YieldCurveSnapshot>>(
        `/api/treasury/yield-curve${queryParam}`
      ),
    staleTime: STALE.YIELD_CURVE,
    refetchOnWindowFocus: false,
    // Default: auto-fetch on mount (preserves existing callers). Pages that
    // want a click-to-load UX — like `/dashboard/bonds/yield-curve` — pass
    // `{ enabled: false }` so the hook stays dormant until `refetch()` is
    // called. This also dodges the SSR/CSR hydration mismatch where
    // React Query queues a fetch synchronously in client render, flipping
    // `isFetching` to `true` before hydration while the prerendered HTML
    // still says `false`.
    enabled: opts?.enabled ?? true,
  });
}

/**
 * Fetch a bundle of recent yield curves in one round-trip — used by the
 * `/dashboard/rates/curve` animation. Disabled by default; pages enable it
 * when the user clicks Play, then the animation reads frames straight from
 * the bundle (no per-tick HTTP).
 *
 * The server endpoint fans out FRED calls with bounded concurrency, so this
 * one request stands in for ~252 sequential historical fetches without
 * tripping FRED's rate limiter.
 */
export function useYieldCurveRange(
  days: number = 252,
  opts?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: treasuryQueryKeys.yieldCurveRange(days),
    queryFn: () =>
      fetchTreasuryAPI<YieldCurveRangeBundle>(
        `/api/treasury/yield-curve/range?days=${days}`,
      ),
    // Historical curves are immutable, so once we have them, no need to refetch.
    staleTime: 24 * 60 * 60 * 1000, // 24h
    refetchOnWindowFocus: false,
    enabled: opts?.enabled ?? false,
  });
}

/**
 * Fetch all Treasury securities with pricing and analytics.
 */
export function useTreasurySecurities() {
  return useQuery({
    queryKey: treasuryQueryKeys.securities(),
    queryFn: () =>
      fetchTreasuryAPI<TreasuryDataEnvelope<TreasurySecurity[]>>(
        "/api/treasury/securities"
      ),
    staleTime: STALE.SECURITIES,
    refetchOnWindowFocus: false,
  });
}

/**
 * Fetch Treasury Bills with bill-specific yield analytics.
 */
export function useTreasuryBills() {
  return useQuery({
    queryKey: treasuryQueryKeys.bills(),
    queryFn: () =>
      fetchTreasuryAPI<TreasuryDataEnvelope<TreasurySecurity[]>>(
        "/api/treasury/bills"
      ),
    staleTime: STALE.SECURITIES,
    refetchOnWindowFocus: false,
  });
}

/**
 * Fetch current data feed status.
 * Useful for status badges and pre-release countdown timers.
 */
export function useTreasuryStatus() {
  return useQuery({
    queryKey: treasuryQueryKeys.status(),
    queryFn: () => fetchTreasuryAPI<DataFeedStatus>("/api/treasury/status"),
    staleTime: STALE.STATUS,
    refetchInterval: STALE.STATUS, // Auto-refresh every minute for countdowns
    refetchOnWindowFocus: true,
  });
}
