/**
 * GET /api/market/financials/:symbol
 *
 * Returns FinancialStatement[] (annual income statement history) enriched
 * with ratios from financialData + defaultKeyStatistics. Cached FUNDAMENTALS
 * (15 min).
 *
 * Data strategy: Yahoo's `incomeStatementHistory` module supplies revenue,
 * net income, and TTM ratios reliably for most tickers, but frequently emits
 * zeros for `grossProfit`, `operatingIncome`, and `ebitda` — especially for
 * banks, insurers, REITs, and other non-industrial filers whose XBRL
 * taxonomy doesn't map cleanly to Yahoo's schema. We always fetch SEC's
 * companyfacts blob alongside Yahoo and merge row-by-row (see
 * `mergeFinancials` in `_sec-fallback`): Yahoo values win when non-zero, SEC
 * fills the gaps. The SEC fetch piggy-backs on a 24 h in-memory cache so the
 * marginal cost is one round-trip per ticker per day.
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapFinancials } from "@/lib/providers/yahoo-mappers";
import { mapSecFinancials } from "@/lib/providers/sec/companyfacts-mapper";
import { loadSecFacts, mergeFinancials } from "../../_sec-fallback";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  return withCache(
    `financials:${sym}`,
    "FUNDAMENTALS",
    async () => {
      // Yahoo deprecated `incomeStatementHistory` in Nov 2024 (returns zeros
      // for grossProfit/operatingIncome/EBITDA). The replacement is
      // `fundamentalsTimeSeries`, which still serves real per-year values.
      const [summary, timeSeriesRows] = await Promise.all([
        getYahoo().quoteSummary(sym, {
          modules: ["financialData", "defaultKeyStatistics"],
        }),
        getYahoo()
          .fundamentalsTimeSeries(
            sym,
            {
              period1: "2020-01-01",
              type: "annual",
              module: "financials",
            } as any,
            { validateResult: false } as any,
          )
          .catch(() => [] as any[]),
      ]);
      const yahooRows = mapFinancials(summary, timeSeriesRows as any[]);

      // Always try SEC — a row-level merge can fill Yahoo's zero cells even
      // when Yahoo produces some rows. For non-US tickers `loadSecFacts`
      // returns null and the merge early-returns Yahoo as-is.
      const secFacts = await loadSecFacts(sym);
      const secRows = secFacts ? mapSecFinancials(secFacts) : [];

      return mergeFinancials(yahooRows, secRows);
    },
    { routeName: `financials/${sym}` },
  );
}
