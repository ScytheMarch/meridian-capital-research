/**
 * SEC EDGAR fallback for financial-statement routes.
 *
 * Yahoo's `balanceSheetHistory` and `cashflowStatementHistory` modules are
 * unreliable — often returning empty arrays or rows with all-zero values.
 * When Yahoo comes up empty, we transparently fall back to SEC EDGAR's
 * `companyfacts` XBRL endpoint, which reports the same numbers the company
 * filed in its 10-K.
 *
 * Usage (in a route handler):
 *
 *   const sec = await loadSecFacts(symbol);
 *   const yahooRows = mapYahooSomething(summary);
 *   return isEmpty(yahooRows) && sec
 *     ? mapSecSomething(sec)
 *     : yahooRows;
 *
 * The companyfacts blob is cached server-side for 24h (SEC_FILINGS tier) so
 * each unique CIK hits SEC at most once per day regardless of which of the
 * three routes triggered the fetch.
 */

import { getMarketDataCache } from "@/lib/providers/market-data-cache";
import { getCikForTicker } from "@/lib/providers/sec/cik-map";
import {
  companyFactsUrl,
  fetchSec,
  SecEdgarError,
} from "@/lib/providers/sec/edgar-client";
import type { SecCompanyFacts } from "@/lib/providers/sec/companyfacts-mapper";
import type { FinancialStatement } from "@/lib/providers/types";

/**
 * Resolve `ticker` → CIK → companyfacts JSON, with 24h server-side cache.
 * Returns null when:
 *   - ticker is not in the SEC ticker registry (non-US, ADR, crypto, etc.)
 *   - SEC returns 404 for the CIK (extremely rare)
 *   - the SEC call fails for any other reason (logged, not thrown)
 *
 * This function never throws — routes use its null return as a signal that
 * SEC fallback isn't available for this symbol.
 */
export async function loadSecFacts(ticker: string): Promise<SecCompanyFacts | null> {
  const cik = await getCikForTicker(ticker).catch((err) => {
    console.warn(`[SEC] CIK lookup failed for ${ticker}:`, err);
    return null;
  });
  if (!cik) return null;

  const cache = getMarketDataCache();
  const cacheKey = `sec-companyfacts:${cik}`;
  const hit = cache.get<SecCompanyFacts>(cacheKey);
  if (hit) return hit.data;

  try {
    const facts = await fetchSec<SecCompanyFacts>(companyFactsUrl(cik));
    cache.set(cacheKey, facts, "SEC_FILINGS");
    return facts;
  } catch (err) {
    if (err instanceof SecEdgarError && err.status === 404) {
      // Some CIKs exist in the ticker registry but have no companyfacts
      // endpoint (e.g. newly-delisted, non-reporting issuers). Cache the null
      // for 24h so we don't re-hit SEC for every request.
      cache.set<SecCompanyFacts | null>(cacheKey, null, "SEC_FILINGS");
      return null;
    }
    console.warn(`[SEC] companyfacts fetch failed for ${ticker} (CIK ${cik}):`, err);
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Row-level gap-fill for the income statement
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Prefer the Yahoo value when it's a finite, non-zero number; otherwise use
 * the SEC value. Zero is treated as "missing" because Yahoo's
 * `incomeStatementHistory` fills absent fields with 0, not null — so an
 * explicit zero in a Yahoo row is almost always "Yahoo didn't publish this"
 * rather than "the true value is $0". Companies with literal zero revenue
 * (pre-revenue biotech) are rare enough that deferring to SEC's same-zero is
 * harmless in practice.
 */
function pick(y: number, s: number): number {
  return Number.isFinite(y) && y !== 0 ? y : (Number.isFinite(s) ? s : 0);
}

/**
 * Merge Yahoo-derived annual income-statement rows with SEC-derived rows,
 * keying by fiscal year. For every Yahoo row we find the SEC row whose date
 * falls in the same year; fields that are zero / non-finite on the Yahoo side
 * are filled from SEC. SEC-only years (those the filer disclosed but Yahoo
 * didn't surface) are appended so the table can extend back further than
 * Yahoo's 3-4 row default.
 *
 * Key choice: `date.slice(0, 4)` — Yahoo and SEC frequently report
 * fiscal-year-end dates that differ by a day or two (e.g. Yahoo 2024-09-28
 * vs SEC 2024-09-30). Keying by year is robust to that mismatch without
 * forcing fuzzy date math.
 *
 * Ratio fields:
 *   - `operatingMargin` / `netMargin` are recomputed from the merged revenue
 *     so margins stay honest after gap-fill.
 *   - TTM cross-statement ratios (`roe`, `roa`, `debtToEquity`,
 *     `currentRatio`, `freeCashFlow`) come from Yahoo's `financialData`
 *     module and are the same across all rows. SEC emits 0 for them by
 *     design, so we always carry Yahoo's values through.
 */
export function mergeFinancials(
  yahooRows: FinancialStatement[],
  secRows: FinancialStatement[],
): FinancialStatement[] {
  if (secRows.length === 0) return yahooRows;
  if (yahooRows.length === 0) return secRows;

  const secByYear = new Map<string, FinancialStatement>();
  for (const s of secRows) secByYear.set(s.date.slice(0, 4), s);

  const yahooYears = new Set<string>();
  const merged: FinancialStatement[] = yahooRows.map((y) => {
    const year = y.date.slice(0, 4);
    yahooYears.add(year);
    const s = secByYear.get(year);
    if (!s) return y;

    const revenue = pick(y.revenue, s.revenue);
    const costOfRevenue = pick(y.costOfRevenue, s.costOfRevenue);
    const grossProfit = pick(y.grossProfit, s.grossProfit);
    const operatingIncome = pick(y.operatingIncome, s.operatingIncome);
    const netIncome = pick(y.netIncome, s.netIncome);
    const eps = pick(y.eps, s.eps);
    const ebitda = pick(y.ebitda, s.ebitda);

    return {
      date: y.date,
      // Yahoo + SEC both emit "FY{year}" after the yahoo-mappers periodLabel
      // simplification, so preserving Yahoo's label keeps the column tidy.
      period: y.period,
      revenue,
      costOfRevenue,
      grossProfit,
      operatingIncome,
      netIncome,
      eps,
      ebitda,
      operatingMargin: revenue !== 0 ? operatingIncome / revenue : 0,
      netMargin: revenue !== 0 ? netIncome / revenue : 0,
      roe: y.roe,
      roa: y.roa,
      debtToEquity: y.debtToEquity,
      currentRatio: y.currentRatio,
      freeCashFlow: y.freeCashFlow,
    };
  });

  // Append SEC-only years — extends the table beyond Yahoo's history window
  // when SEC has more fiscal years on file.
  for (const s of secRows) {
    if (!yahooYears.has(s.date.slice(0, 4))) merged.push(s);
  }

  // Sort most-recent first; the UI renders rows in array order.
  merged.sort((a, b) => (a.date < b.date ? 1 : -1));
  return merged;
}
