/**
 * GET /api/treasury/yield-curve
 *
 * Returns the current Treasury yield curve with full provenance metadata.
 * Query params:
 *   ?date=YYYY-MM-DD  — fetch historical curve for that date
 *
 * Caching strategy:
 *   - Today's curve: 5 min fresh / 10 min stale-while-revalidate
 *     (FRED publishes once daily ~3:30 PM ET, so we don't need long TTL.)
 *   - Historical curves: immutable. The data for any past date never changes,
 *     so we cache aggressively (1 day fresh / 7 days stale). This is what
 *     makes the yield-curve animation feasible — once a date is fetched once,
 *     it's free for everyone afterwards.
 */

import { NextResponse } from "next/server";
import { createTreasuryProvider } from "@/lib/providers/treasury";

const provider = createTreasuryProvider();

/** ISO YYYY-MM-DD for today (UTC). Used to detect "is this date historical?" */
function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    const envelope = date
      ? await provider.getHistoricalYieldCurve(date)
      : await provider.getYieldCurve();

    // A historical date is anything strictly before today. Those points never
    // change, so cache them aggressively. Today's curve gets a much shorter
    // TTL because FRED hasn't necessarily published yet.
    const isHistorical = !!date && date < todayUtc();
    const cacheControl = isHistorical
      ? "public, s-maxage=86400, stale-while-revalidate=604800, immutable"
      : "public, s-maxage=300, stale-while-revalidate=600";

    return NextResponse.json(envelope, {
      headers: { "Cache-Control": cacheControl },
    });
  } catch (error) {
    console.error("[API] /treasury/yield-curve error:", error);
    return NextResponse.json(
      { error: "Failed to fetch yield curve data" },
      { status: 500 }
    );
  }
}
