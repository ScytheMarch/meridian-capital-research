/**
 * GET /api/market/forex
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache } from "../_shared";
import { mapForex, FOREX_SYMBOLS } from "@/lib/providers/yahoo-mappers";

export async function GET(_req: NextRequest): Promise<NextResponse> {
  return withCache(
    "forex:all",
    "LIVE",
    async () => {
      const symbols = FOREX_SYMBOLS.map((f) => f.symbol);
      const quotes = await getYahoo().quote(symbols);
      return mapForex(Array.isArray(quotes) ? quotes : [quotes]);
    },
    { routeName: "forex" },
  );
}
