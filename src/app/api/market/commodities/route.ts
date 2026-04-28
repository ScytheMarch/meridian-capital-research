/**
 * GET /api/market/commodities
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache } from "../_shared";
import { mapCommodities, COMMODITY_SYMBOLS } from "@/lib/providers/yahoo-mappers";

export async function GET(_req: NextRequest): Promise<NextResponse> {
  return withCache(
    "commodities:all",
    "LIVE",
    async () => {
      const symbols = COMMODITY_SYMBOLS.map((c) => c.symbol);
      const quotes = await getYahoo().quote(symbols);
      return mapCommodities(Array.isArray(quotes) ? quotes : [quotes]);
    },
    { routeName: "commodities" },
  );
}
