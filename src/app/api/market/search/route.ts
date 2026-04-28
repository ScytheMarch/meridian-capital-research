/**
 * GET /api/market/search?q=appl
 *
 * Typeahead search → SearchResult[]. Cached REFERENCE (5 min).
 */

import { NextResponse, type NextRequest } from "next/server";
import { getYahoo, withCache } from "../_shared";
import { mapSearch } from "@/lib/providers/yahoo-mappers";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (!q) {
    return NextResponse.json([], {
      headers: { "Cache-Control": "public, s-maxage=60" },
    });
  }

  return withCache(
    `search:${q.toLowerCase()}`,
    "REFERENCE",
    async () => {
      const res = await getYahoo().search(q, {
        quotesCount: 10,
        newsCount: 0,
        enableFuzzyQuery: true,
      });
      return mapSearch(res.quotes ?? []);
    },
    { routeName: `search?q=${q}` },
  );
}
