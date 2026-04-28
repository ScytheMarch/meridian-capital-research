/**
 * GET /api/market/analyst/:symbol
 *
 * Returns AnalystRating consolidated from recommendationTrend + financialData.
 * Returns 404 when no analyst coverage is available for the ticker.
 */

import { NextResponse, type NextRequest } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapAnalyst } from "@/lib/providers/yahoo-mappers";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  return withCache(
    `analyst:${sym}`,
    "FUNDAMENTALS",
    async () => {
      const summary = await getYahoo().quoteSummary(sym, {
        modules: ["recommendationTrend", "financialData"],
      });
      const rating = mapAnalyst(sym, summary);
      if (!rating) {
        throw Object.assign(new Error("No analyst coverage"), {
          name: "NotFoundError",
        });
      }
      return rating;
    },
    { routeName: `analyst/${sym}` },
  );
}
