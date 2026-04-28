/**
 * GET /api/market/historical/:symbol?days=252
 *
 * Returns HistoricalPrice[] ending today, for `days` trading days back.
 * Default 252 (~1 trading year). Cached at FUNDAMENTALS tier (15 min).
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapHistorical } from "@/lib/providers/yahoo-mappers";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);
  const daysParam = req.nextUrl.searchParams.get("days");
  const days = daysParam ? Math.max(1, Math.min(5000, Number(daysParam))) : 252;

  return withCache(
    `historical:${sym}:${days}`,
    "FUNDAMENTALS",
    async () => {
      // Convert trading-days request → calendar-days window.
      // Pad by 40% so we have enough rows after weekends/holidays.
      const calendarDays = Math.ceil(days * 1.4) + 10;
      const period2 = new Date();
      const period1 = new Date(period2.getTime() - calendarDays * 24 * 60 * 60 * 1000);

      const rows = await getYahoo().historical(sym, {
        period1,
        period2,
        interval: "1d",
      });
      const mapped = mapHistorical(rows);
      // Trim to the requested count if we got extra rows.
      return mapped.slice(-days);
    },
    { routeName: `historical/${sym}` },
  );
}
