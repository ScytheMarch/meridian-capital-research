/**
 * GET /api/market/options/:symbol
 *
 * Returns a full OptionsChain. Yahoo returns ONE expiration per request, so
 * this handler:
 *   1. Calls `yahoo.options(symbol)` once to get expirationDates and the
 *      underlying quote + the first-expiration calls/puts
 *   2. Fans out `yahoo.options(symbol, { date })` calls for the next few
 *      expirations in parallel (we cap the total to keep Yahoo happy)
 *   3. Merges everything through mapOptionsChain
 *
 * Cached at LIVE tier (60s).
 */

import type { NextRequest, NextResponse } from "next/server";
import { getYahoo, withCache, normalizeSymbol } from "../../_shared";
import { mapOptionsChain } from "@/lib/providers/yahoo-mappers";

/** Limit how many expirations we pull per request. */
const MAX_EXPIRATIONS = 4;

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  return withCache(
    `options:${sym}`,
    "LIVE",
    async () => {
      const yf = getYahoo();
      const first = await yf.options(sym);

      const underlyingPrice =
        typeof first.quote?.regularMarketPrice === "number"
          ? first.quote.regularMarketPrice
          : 0;

      const expirationDates: Date[] = (first.expirationDates ?? []).slice(
        0,
        MAX_EXPIRATIONS,
      );

      // The first call already returned one expiration of calls/puts.
      const firstExp = first.options?.[0];
      const firstResult = firstExp
        ? {
            expirationDate: firstExp.expirationDate,
            calls: firstExp.calls ?? [],
            puts: firstExp.puts ?? [],
          }
        : null;

      // Fan out to pull the additional expirations (skip the first which we
      // already have).
      const restPromises = expirationDates
        .slice(1)
        .map(async (d) => {
          try {
            const res = await yf.options(sym, { date: d });
            const exp = res.options?.[0];
            return exp
              ? {
                  expirationDate: exp.expirationDate,
                  calls: exp.calls ?? [],
                  puts: exp.puts ?? [],
                }
              : null;
          } catch {
            // If one expiration fails, silently drop it — we still return the others.
            return null;
          }
        });

      const rest = (await Promise.all(restPromises)).filter(
        (x): x is NonNullable<typeof x> => x !== null,
      );

      const all = firstResult ? [firstResult, ...rest] : rest;
      return mapOptionsChain(
        sym,
        underlyingPrice,
        expirationDates,
        all as Array<{ expirationDate: Date; calls: unknown[]; puts: unknown[] }>,
      );
    },
    { routeName: `options/${sym}` },
  );
}
