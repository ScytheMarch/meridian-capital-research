/**
 * GET /api/market/profile/:symbol
 *
 * Returns a StockProfile (quote + company fundamentals). Merges
 * `yahoo.quote(symbol)` with selected quoteSummary modules.
 *
 * Cached at the FUNDAMENTALS tier (15 min) — company profile rarely changes.
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapProfile } from "@/lib/providers/yahoo-mappers";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  return withCache(
    `profile:${sym}`,
    "FUNDAMENTALS",
    async () => {
      const yf = getYahoo();
      const [quote, summary] = await Promise.all([
        yf.quote(sym),
        yf.quoteSummary(sym, {
          modules: [
            "assetProfile",
            "summaryProfile",
            "price",
            "summaryDetail",
            "defaultKeyStatistics",
          ],
        }),
      ]);
      return mapProfile(quote, summary);
    },
    { routeName: `profile/${sym}` },
  );
}
