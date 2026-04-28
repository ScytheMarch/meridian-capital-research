/**
 * GET /api/market/cash-flow/:symbol
 *
 * Returns CashFlowItem[] from annual cashflow statements.
 *
 * Fallback: Yahoo's cashflowStatementHistory module is unreliable. When it
 * returns empty or all-zero rows, fall back to SEC EDGAR companyfacts —
 * the same numbers the issuer reported in its 10-K.
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapCashFlow } from "@/lib/providers/yahoo-mappers";
import {
  isCashFlowEmpty,
  mapSecCashFlow,
} from "@/lib/providers/sec/companyfacts-mapper";
import { loadSecFacts } from "../../_sec-fallback";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  return withCache(
    `cash-flow:${sym}`,
    "FUNDAMENTALS",
    async () => {
      const summary = await getYahoo().quoteSummary(sym, {
        modules: ["cashflowStatementHistory"],
      });
      const yahooRows = mapCashFlow(summary);
      if (!isCashFlowEmpty(yahooRows)) return yahooRows;

      const secFacts = await loadSecFacts(sym);
      if (secFacts) {
        const secRows = mapSecCashFlow(secFacts);
        if (secRows.length > 0) return secRows;
      }
      return yahooRows;
    },
    { routeName: `cash-flow/${sym}` },
  );
}
