/**
 * GET /api/market/balance-sheet/:symbol
 *
 * Returns BalanceSheetItem[] from annual balance sheets.
 *
 * Fallback: Yahoo's balanceSheetHistory module is notoriously sparse (often
 * returns empty arrays or all-zero rows). When that happens we fall back to
 * SEC EDGAR companyfacts, which reports the same numbers the company filed
 * in its 10-K. Completely transparent to the UI.
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapBalanceSheet } from "@/lib/providers/yahoo-mappers";
import {
  isBalanceSheetEmpty,
  mapSecBalanceSheet,
} from "@/lib/providers/sec/companyfacts-mapper";
import { loadSecFacts } from "../../_sec-fallback";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  return withCache(
    `balance-sheet:${sym}`,
    "FUNDAMENTALS",
    async () => {
      const summary = await getYahoo().quoteSummary(sym, {
        modules: ["balanceSheetHistory"],
      });
      const yahooRows = mapBalanceSheet(summary);
      if (!isBalanceSheetEmpty(yahooRows)) return yahooRows;

      const secFacts = await loadSecFacts(sym);
      if (secFacts) {
        const secRows = mapSecBalanceSheet(secFacts);
        if (secRows.length > 0) return secRows;
      }
      return yahooRows;
    },
    { routeName: `balance-sheet/${sym}` },
  );
}
