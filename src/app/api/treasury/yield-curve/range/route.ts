/**
 * GET /api/treasury/yield-curve/range
 *
 * Batch endpoint for the yield-curve animation. Returns one snapshot per
 * business day in the requested window, fanning out FRED fetches server-side
 * with bounded concurrency so we don't trip FRED's rate limiter.
 *
 * Query params:
 *   ?days=N    — last N business days (default 252 ≈ 1 year). Capped at 504.
 *
 * Caching: snapshots for past business days are immutable, so the bundled
 * response is safe to cache aggressively (1 day fresh, 7 days stale).
 *
 * Response shape:
 *   {
 *     dates: string[],
 *     curves: Record<string, YieldCurveSnapshot | null>,
 *     // Per-date misses are returned as `null`, not omitted, so the client
 *     // can render a "missing date" frame instead of silently skipping.
 *   }
 */

import { NextResponse } from "next/server";
import { createTreasuryProvider } from "@/lib/providers/treasury";
import type { YieldCurveSnapshot } from "@/lib/providers/treasury/types";

const provider = createTreasuryProvider();

const MAX_DAYS = 504; // ~2 years; an upper bound to keep total fan-out sane.
const DEFAULT_DAYS = 252; // ~1 year of business days.
const FAN_OUT = 6; // concurrency cap — well under FRED's per-second limit.

/** Generate the last `n` business-day ISO strings, most-recent first. */
function lastBusinessDays(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  while (out.length < n) {
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) {
      out.push(d.toISOString().slice(0, 10));
    }
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return out;
}

/**
 * Resolve `tasks` with bounded concurrency. Order of resolution doesn't
 * matter — the caller keys results by date.
 */
async function pMap<T, R>(
  items: T[],
  worker: (item: T) => Promise<R>,
  concurrency: number,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await worker(items[i]);
    }
  });
  await Promise.all(runners);
  return results;
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const daysRaw = parseInt(searchParams.get("days") ?? "", 10);
    const days = Number.isFinite(daysRaw) && daysRaw > 0
      ? Math.min(daysRaw, MAX_DAYS)
      : DEFAULT_DAYS;

    const dates = lastBusinessDays(days);

    // Today's curve from the bare endpoint, everything else from historical.
    // Both go through the same provider cache layer.
    const todayIso = new Date().toISOString().slice(0, 10);

    const snapshots = await pMap<string, YieldCurveSnapshot | null>(
      dates,
      async (date) => {
        try {
          const env = date === todayIso
            ? await provider.getYieldCurve()
            : await provider.getHistoricalYieldCurve(date);
          return env.data;
        } catch {
          // Missing data for one date shouldn't blow up the whole bundle.
          return null;
        }
      },
      FAN_OUT,
    );

    const curves: Record<string, YieldCurveSnapshot | null> = {};
    dates.forEach((d, i) => {
      curves[d] = snapshots[i];
    });

    return NextResponse.json(
      { dates, curves, days },
      {
        headers: {
          // Same TTL as a single historical curve — once a window is fetched,
          // it's good for a day.
          "Cache-Control":
            "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      },
    );
  } catch (error) {
    console.error("[API] /treasury/yield-curve/range error:", error);
    return NextResponse.json(
      { error: "Failed to fetch yield-curve range" },
      { status: 500 },
    );
  }
}
