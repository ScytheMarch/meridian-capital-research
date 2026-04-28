/**
 * GET /api/market/ticker-tape
 *
 * Returns the ordered list of `TickerTapeItem`s for the public landing page's
 * scrolling tape. Everything comes from a single batched Yahoo `quote([...])`
 * call — one round-trip covers all indices, rates, commodities, FX, and crypto.
 *
 * Cached REALTIME (30s), which matches the cadence of the quote endpoint and
 * keeps the tape visibly live without hammering Yahoo on every page view.
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache } from "../_shared";
import {
  mapTickerTape,
  TICKER_TAPE_SYMBOLS,
} from "@/lib/providers/yahoo-mappers";

export async function GET(_req: NextRequest): Promise<NextResponse> {
  return withCache(
    "ticker-tape:all",
    "REALTIME",
    async () => {
      const symbols = TICKER_TAPE_SYMBOLS.map((t) => t.yahooSymbol);
      const quotes = await getYahoo().quote(symbols);
      return mapTickerTape(Array.isArray(quotes) ? quotes : [quotes]);
    },
    { routeName: "ticker-tape" },
  );
}
