/**
 * GET /api/market/crypto
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache } from "../_shared";
import { mapCrypto, CRYPTO_SYMBOLS } from "@/lib/providers/yahoo-mappers";

export async function GET(_req: NextRequest): Promise<NextResponse> {
  return withCache(
    "crypto:all",
    "LIVE",
    async () => {
      const symbols = CRYPTO_SYMBOLS.map((c) => c.symbol);
      const quotes = await getYahoo().quote(symbols);
      return mapCrypto(Array.isArray(quotes) ? quotes : [quotes]);
    },
    { routeName: "crypto" },
  );
}
