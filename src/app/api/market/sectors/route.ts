/**
 * GET /api/market/sectors
 *
 * Returns SectorPerformance[] from the SPDR sector ETFs.
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache } from "../_shared";
import { mapSectors, SECTOR_ETFS } from "@/lib/providers/yahoo-mappers";

export async function GET(_req: NextRequest): Promise<NextResponse> {
  return withCache(
    "sectors:etfs",
    "LIVE",
    async () => {
      const symbols = SECTOR_ETFS.map((s) => s.etf);
      const quotes = await getYahoo().quote(symbols);
      return mapSectors(Array.isArray(quotes) ? quotes : [quotes]);
    },
    { routeName: "sectors" },
  );
}
