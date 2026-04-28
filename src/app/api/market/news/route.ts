/**
 * GET /api/market/news?symbol=AAPL
 *
 * Returns NewsItem[]. Yahoo's search API returns recent news per query, which
 * we reuse here: if a symbol is given we get news for that ticker, else we
 * query broad market news.
 *
 * Cached REFERENCE tier (5 min).
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache } from "../_shared";
import { mapNews } from "@/lib/providers/yahoo-mappers";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const symbol = req.nextUrl.searchParams.get("symbol")?.toUpperCase() ?? "";
  const cacheKey = symbol ? `news:${symbol}` : "news:market";

  return withCache(
    cacheKey,
    "REFERENCE",
    async () => {
      const yf = getYahoo();
      const query = symbol || "stock market";
      const res = await yf.search(query, {
        quotesCount: 0,
        newsCount: 20,
        enableFuzzyQuery: false,
      });
      return mapNews(res.news ?? [], symbol || undefined);
    },
    { routeName: cacheKey },
  );
}
