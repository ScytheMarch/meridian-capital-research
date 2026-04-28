/**
 * GET /api/market/quote/:symbol
 *
 * Returns a single StockQuote sourced live from Yahoo Finance, mapped through
 * yahoo-mappers. Cached server-side at the REALTIME tier (30s).
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapQuote } from "@/lib/providers/yahoo-mappers";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  return withCache(
    `quote:${sym}`,
    "REALTIME",
    async () => {
      const y = await getYahoo().quote(sym);
      const mapped = mapQuote(y);
      // Yahoo doesn't always throw NotFoundError for unknown tickers — it can
      // return an empty placeholder that maps to {symbol:"", price:0, …}. Detect
      // that here and throw so `withCache` converts to a clean 404 (matching
      // the behaviour of /api/market/profile/[symbol]).
      if (!mapped.symbol || mapped.price === 0) {
        const err = new Error(`Symbol not found: ${sym}`);
        (err as { name?: string }).name = "NotFoundError";
        throw err;
      }
      return mapped;
    },
    { routeName: `quote/${sym}` },
  );
}
