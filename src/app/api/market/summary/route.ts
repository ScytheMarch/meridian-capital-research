/**
 * GET /api/market/summary
 *
 * Returns MarketSummary — all indices + sectors + commodities + forex + crypto
 * + movers. This is the big aggregate endpoint used by the market overview
 * dashboard page.
 *
 * Cached REALTIME tier (30s).
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache } from "../_shared";
import {
  mapIndex,
  mapQuote,
  mapSectors,
  mapCommodities,
  mapForex,
  mapCrypto,
  INDEX_SYMBOLS,
  INTL_INDEX_SYMBOLS,
  VIX_SYMBOL,
  SECTOR_ETFS,
  COMMODITY_SYMBOLS,
  FOREX_SYMBOLS,
  CRYPTO_SYMBOLS,
} from "@/lib/providers/yahoo-mappers";
import type { MarketSummary } from "@/lib/providers/types";

export async function GET(_req: NextRequest): Promise<NextResponse> {
  return withCache(
    "summary:all",
    "REALTIME",
    async (): Promise<MarketSummary> => {
      const yf = getYahoo();

      // Collapse everything we need into as few batched quote() calls as
      // possible. yahoo-finance2.quote(array) is one round-trip.
      const indexSymbols = INDEX_SYMBOLS.map((x) => x.symbol);
      const intlSymbols = INTL_INDEX_SYMBOLS.map((x) => x.symbol);
      const sectorSymbols = SECTOR_ETFS.map((x) => x.etf);
      const commoditySymbols = COMMODITY_SYMBOLS.map((x) => x.symbol);
      const forexSymbols = FOREX_SYMBOLS.map((x) => x.symbol);
      const cryptoSymbols = CRYPTO_SYMBOLS.map((x) => x.symbol);

      const [indices, intl, vix, sectors, commodities, forex, crypto, trendingUS] =
        await Promise.all([
          yf.quote(indexSymbols),
          yf.quote(intlSymbols),
          yf.quote(VIX_SYMBOL),
          yf.quote(sectorSymbols),
          yf.quote(commoditySymbols),
          yf.quote(forexSymbols),
          yf.quote(cryptoSymbols),
          yf
            .trendingSymbols("US", { count: 10 })
            .catch(() => ({ quotes: [] as Array<{ symbol: string }> })),
        ]);

      // Movers come from pulling full quotes for the trending symbol list.
      const trendingSyms = (trendingUS.quotes ?? [])
        .map((q: { symbol?: string }) => q.symbol)
        .filter((s: string | undefined): s is string => Boolean(s));
      const moverQuotes =
        trendingSyms.length > 0
          ? await yf.quote(trendingSyms).catch(() => [])
          : [];

      const movers = Array.isArray(moverQuotes) ? moverQuotes.map(mapQuote) : [];
      const sorted = [...movers].sort(
        (a, b) => b.changePercent - a.changePercent,
      );
      const byVolume = [...movers].sort((a, b) => b.volume - a.volume);

      const usIndicesMapped = INDEX_SYMBOLS.map((cfg, i) =>
        mapIndex(cfg.name, Array.isArray(indices) ? indices[i] : indices),
      );
      const intlMapped = INTL_INDEX_SYMBOLS.map((cfg, i) =>
        mapIndex(cfg.name, Array.isArray(intl) ? intl[i] : intl),
      );
      const vixMapped = mapIndex("VIX", vix);

      return {
        indices: [...usIndicesMapped, ...intlMapped],
        usIndices: usIndicesMapped,
        internationalIndices: intlMapped,
        topGainers: sorted.slice(0, 5),
        topLosers: sorted.slice(-5).reverse(),
        mostActive: byVolume.slice(0, 5),
        sectorPerformance: mapSectors(Array.isArray(sectors) ? sectors : []),
        treasuryYields: [], // served by the existing /api/treasury/* routes
        commodities: mapCommodities(Array.isArray(commodities) ? commodities : []),
        forex: mapForex(Array.isArray(forex) ? forex : []),
        crypto: mapCrypto(Array.isArray(crypto) ? crypto : []),
        vix: vixMapped,
      };
    },
    { routeName: "summary" },
  );
}
