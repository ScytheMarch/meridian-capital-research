/**
 * GET /api/market/earnings/:symbol
 *
 * Returns EarningsData[] (per-quarter history with EPS actual/estimate and
 * revenue estimate from earningsTrend). Cached FUNDAMENTALS (15min).
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapEarnings } from "@/lib/providers/yahoo-mappers";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  return withCache(
    `earnings:${sym}`,
    "FUNDAMENTALS",
    async () => {
      const summary = await getYahoo().quoteSummary(sym, {
        modules: ["earningsHistory", "earningsTrend"],
      });
      return mapEarnings(summary);
    },
    { routeName: `earnings/${sym}` },
  );
}
