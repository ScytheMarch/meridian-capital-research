/**
 * GET /api/market/screener?preset=day_gainers&count=50
 *
 * Returns ScreenerResult[] from Yahoo's preset screeners. We pull a union of
 * useful presets (gainers, losers, most-actives, growth tech, undervalued,
 * small-cap gainers) by default, dedupe by symbol, then let the client
 * filter via ScreenerFilter.
 *
 * Cached LIVE tier (60s).
 */

import { type NextRequest, type NextResponse } from "next/server";
import { getYahoo, withCache } from "../_shared";
import { mapScreenerQuote } from "@/lib/providers/yahoo-mappers";

type YahooScreenerPreset =
  | "aggressive_small_caps"
  | "conservative_foreign_funds"
  | "day_gainers"
  | "day_losers"
  | "growth_technology_stocks"
  | "high_yield_bond"
  | "most_actives"
  | "most_shorted_stocks"
  | "portfolio_anchors"
  | "small_cap_gainers"
  | "solid_large_growth_funds"
  | "solid_midcap_growth_funds"
  | "top_mutual_funds"
  | "undervalued_growth_stocks"
  | "undervalued_large_caps";

const DEFAULT_PRESETS: YahooScreenerPreset[] = [
  "day_gainers",
  "day_losers",
  "most_actives",
  "growth_technology_stocks",
  "undervalued_large_caps",
  "small_cap_gainers",
];

const VALID_PRESETS = new Set<YahooScreenerPreset>([
  "aggressive_small_caps",
  "conservative_foreign_funds",
  "day_gainers",
  "day_losers",
  "growth_technology_stocks",
  "high_yield_bond",
  "most_actives",
  "most_shorted_stocks",
  "portfolio_anchors",
  "small_cap_gainers",
  "solid_large_growth_funds",
  "solid_midcap_growth_funds",
  "top_mutual_funds",
  "undervalued_growth_stocks",
  "undervalued_large_caps",
]);

export async function GET(req: NextRequest): Promise<NextResponse> {
  const presetParam = req.nextUrl.searchParams.get("preset");
  const countParam = req.nextUrl.searchParams.get("count");
  const count = countParam
    ? Math.max(1, Math.min(100, Number(countParam)))
    : 30;

  const presets: YahooScreenerPreset[] =
    presetParam && VALID_PRESETS.has(presetParam as YahooScreenerPreset)
      ? [presetParam as YahooScreenerPreset]
      : DEFAULT_PRESETS;

  const cacheKey = `screener:${presets.join(",")}:${count}`;

  return withCache(
    cacheKey,
    "LIVE",
    async () => {
      const yf = getYahoo();
      const results = await Promise.all(
        presets.map((p) =>
          yf.screener({ scrIds: p, count }).catch(() => null),
        ),
      );

      const bySymbol = new Map<string, ReturnType<typeof mapScreenerQuote>>();
      for (const r of results) {
        if (!r) continue;
        for (const q of r.quotes ?? []) {
          const mapped = mapScreenerQuote(q);
          if (mapped.symbol && !bySymbol.has(mapped.symbol)) {
            bySymbol.set(mapped.symbol, mapped);
          }
        }
      }

      // Backfill beta + sector + industry + accurate dividend yield from
      // quoteSummary. Yahoo's preset-screener payload is missing all four
      // (and the v7 quote endpoint stopped returning beta entirely), so
      // every screener row would otherwise show beta=1.0, sector="", and
      // a stale-source dividend yield. The reliable values live in
      // quoteSummary's `summaryDetail` (beta + dividendYield) and
      // `assetProfile` (sector + industry) modules — both per-symbol.
      //
      // We fan out with bounded concurrency so 30+ symbols don't trigger
      // Yahoo's rate limiter; per-symbol failures keep the row's fallback
      // values (beta=1.0, empty sector/industry, screener-payload yield).
      const symbols = Array.from(bySymbol.keys());
      if (symbols.length > 0) {
        const CONCURRENCY = 8;
        const stats = { beta: 0, sector: 0, divYield: 0 };
        const fetchOne = async (sym: string): Promise<void> => {
          try {
            const summary = (await yf.quoteSummary(
              sym,
              { modules: ["summaryDetail", "assetProfile"] },
              { validateResult: false },
            )) as {
              summaryDetail?: { beta?: number; dividendYield?: number };
              assetProfile?: {
                sector?: string;
                sectorDisp?: string;
                industry?: string;
                industryDisp?: string;
              };
            };
            const row = bySymbol.get(sym);
            if (!row) return;

            const beta = summary?.summaryDetail?.beta;
            if (typeof beta === "number" && Number.isFinite(beta)) {
              row.beta = beta;
              stats.beta += 1;
            }

            // summaryDetail.dividendYield is a fraction (0.1306). The rest
            // of the codebase stores yields as a percent (the screener
            // already shows "13.06%"), so we ×100 here. We OVERWRITE the
            // mapper's screener-payload value because the screener field
            // can be missing on REITs / ADRs / odd securities.
            const divYieldFraction = summary?.summaryDetail?.dividendYield;
            if (
              typeof divYieldFraction === "number" &&
              Number.isFinite(divYieldFraction)
            ) {
              row.dividendYield = divYieldFraction * 100;
              stats.divYield += 1;
            }

            const sector =
              summary?.assetProfile?.sector ??
              summary?.assetProfile?.sectorDisp;
            if (typeof sector === "string" && sector.length > 0) {
              row.sector = sector;
              stats.sector += 1;
            }
            const industry =
              summary?.assetProfile?.industry ??
              summary?.assetProfile?.industryDisp;
            if (typeof industry === "string" && industry.length > 0) {
              row.industry = industry;
            }
          } catch {
            // Per-symbol failure: keep the row's fallback values.
          }
        };

        // Sliding-window concurrency. Cheaper than pulling in p-limit just
        // for one route, and the work is bounded (≤100 symbols).
        for (let i = 0; i < symbols.length; i += CONCURRENCY) {
          const batch = symbols.slice(i, i + CONCURRENCY);
          await Promise.all(batch.map(fetchOne));
        }

        if (stats.beta === 0 && stats.sector === 0) {
          console.warn(
            `[/api/market/screener] backfill returned 0 hits across ${symbols.length} symbols (beta=${stats.beta}, sector=${stats.sector}, divYield=${stats.divYield})`,
          );
        }
      }

      return Array.from(bySymbol.values());
    },
    { routeName: "screener" },
  );
}
