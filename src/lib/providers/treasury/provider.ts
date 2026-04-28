/**
 * Treasury Data Provider — Main Orchestrator
 *
 * Combines all data sources (FRED, Fiscal Data API, Treasury.gov CSV) with
 * the status engine, cache, bill analytics, and relative value engine
 * into a single coherent provider.
 *
 * Data sources by domain:
 *   - Yield curve:  FRED (primary) → Treasury.gov CSV (fallback) → demo
 *   - Securities:   Fiscal Data auctions_query (primary) → demo
 *     The legacy FedInvest CSV endpoint was decommissioned in Feb 2007
 *     (the "Today's Prices" page still literally says "Last Updated
 *     February 10, 2007"). FedInvest code paths remain in `parsers/
 *     fed-invest.ts` for archival / test coverage but are not wired in
 *     here.
 *
 * Data flow:
 * 1. Check cache → return if fresh
 * 2. Determine feed state (pre-release? after publish? weekend?)
 * 3. Attempt live fetch from primary source
 * 4. Fallback to secondary source on failure
 * 5. Fallback to cached snapshot on failure
 * 6. Fallback to demo data as last resort
 * 7. Enrich with analytics (bill yields, relative value)
 * 8. Cache the result
 * 9. Wrap in TreasuryDataEnvelope with full provenance
 */

import type {
  TreasuryDataProvider,
  TreasuryDataEnvelope,
  YieldCurveSnapshot,
  TreasurySecurity,
  DataFeedStatus,
  DataSourceInfo,
  DataSourceId,
  YieldCurvePoint,
} from "./types";

import { FREDClient, computeCurveSlopes, parseTreasuryGovCSV, treasuryGovCSVURL, FRED_TREASURY_SERIES } from "./parsers/fred";
import { fiscalDataAuctionsURL, parseFiscalDataAuctions } from "./parsers/fiscal-data";
import { buildFeedStatus, PUBLISH_TIMES, getMostRecentBusinessDay } from "./status-engine";
import { enrichRelativeValue } from "./relative-value";
import { getTreasuryCache, CACHE_TTL } from "./cache";

// ─────────────────────────────────────────────────────────────────────────────
// Source Info Constants
// ─────────────────────────────────────────────────────────────────────────────

const SOURCES: Record<DataSourceId, DataSourceInfo> = {
  "treasury-direct": {
    id: "treasury-direct",
    name: "U.S. Department of the Treasury",
    url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates",
    attribution: "Data from U.S. Department of the Treasury. Public domain.",
  },
  "fed-invest": {
    id: "fed-invest",
    name: "FedInvest (TreasuryDirect)",
    url: "https://www.treasurydirect.gov/GA-FI/FedInvest/selectSecurityPriceDate.htm",
    attribution: "End-of-day prices from FedInvest, U.S. Department of the Treasury. Public domain.",
  },
  "fiscal-data": {
    id: "fiscal-data",
    name: "U.S. Treasury Fiscal Data",
    url: "https://fiscaldata.treasury.gov/datasets/treasury-securities-auctions-data/",
    attribution:
      "Auction results from the Fiscal Data API, U.S. Department of the Treasury. Public domain.",
  },
  "fred": {
    id: "fred",
    name: "Federal Reserve Economic Data (FRED)",
    url: "https://fred.stlouisfed.org/",
    attribution: "Data from FRED®, Federal Reserve Bank of St. Louis. Used with permission.",
  },
  "sample": {
    id: "sample",
    name: "Sample Data (Demo)",
    url: "",
    attribution: "Demonstration data. Not real market data.",
  },
  "cache": {
    id: "cache",
    name: "Cached Snapshot",
    url: "",
    attribution: "Previously fetched data served from cache.",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Sample / Fallback Data
// ─────────────────────────────────────────────────────────────────────────────

/** Realistic sample yield curve for demo mode. */
function getSampleYieldCurve(): YieldCurveSnapshot {
  const today = new Date().toISOString().slice(0, 10);
  const points: YieldCurvePoint[] = [
    { label: "1M",  maturityYears: 1 / 12, yield: 0.0525, previousYield: 0.0523, change: 0.0002, changeBps: 2 },
    { label: "3M",  maturityYears: 0.25,   yield: 0.0535, previousYield: 0.0532, change: 0.0003, changeBps: 3 },
    { label: "6M",  maturityYears: 0.5,    yield: 0.0520, previousYield: 0.0518, change: 0.0002, changeBps: 2 },
    { label: "1Y",  maturityYears: 1,      yield: 0.0490, previousYield: 0.0492, change: -0.0002, changeBps: -2 },
    { label: "2Y",  maturityYears: 2,      yield: 0.0445, previousYield: 0.0448, change: -0.0003, changeBps: -3 },
    { label: "3Y",  maturityYears: 3,      yield: 0.0425, previousYield: 0.0427, change: -0.0002, changeBps: -2 },
    { label: "5Y",  maturityYears: 5,      yield: 0.0415, previousYield: 0.0418, change: -0.0003, changeBps: -3 },
    { label: "7Y",  maturityYears: 7,      yield: 0.0425, previousYield: 0.0427, change: -0.0002, changeBps: -2 },
    { label: "10Y", maturityYears: 10,     yield: 0.0440, previousYield: 0.0442, change: -0.0002, changeBps: -2 },
    { label: "20Y", maturityYears: 20,     yield: 0.0475, previousYield: 0.0478, change: -0.0003, changeBps: -3 },
    { label: "30Y", maturityYears: 30,     yield: 0.0460, previousYield: 0.0462, change: -0.0002, changeBps: -2 },
  ];

  return {
    date: today,
    points,
    slopes: computeCurveSlopes(points),
    source: SOURCES.sample,
    status: buildFeedStatus({
      publishTime: PUBLISH_TIMES.FRED_DAILY,
      lastDataDate: null,
      lastFetchTimestamp: null,
      sourceName: "Treasury Yield Curve",
    }),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Live Treasury Data Provider
// ─────────────────────────────────────────────────────────────────────────────

export interface LiveTreasuryProviderConfig {
  /** FRED API key. If not provided, falls back to Treasury.gov CSV. */
  fredApiKey?: string;
  /** Override fetch function (for testing). */
  fetchFn?: typeof fetch;
}

export class LiveTreasuryProvider implements TreasuryDataProvider {
  private readonly fredClient: FREDClient | null;
  private readonly fetchFn: typeof fetch;
  private readonly cache = getTreasuryCache();

  constructor(config: LiveTreasuryProviderConfig = {}) {
    this.fredClient = config.fredApiKey
      ? new FREDClient({ apiKey: config.fredApiKey })
      : null;
    this.fetchFn = config.fetchFn ?? globalThis.fetch;
  }

  // ── Yield Curve ──────────────────────────────────────────────────────────

  async getYieldCurve(): Promise<TreasuryDataEnvelope<YieldCurveSnapshot>> {
    const cacheKey = "yield-curve-latest";

    // 1. Check cache
    const cached = this.cache.get<YieldCurveSnapshot>(cacheKey);
    if (cached) {
      return this.wrapEnvelope(cached.data, SOURCES.cache, cacheKey, cached.dataDate, cached.storedAt);
    }

    // 2. Try FRED if API key available
    if (this.fredClient) {
      try {
        const result = await this.fredClient.getYieldCurve();
        const snapshot: YieldCurveSnapshot = {
          date: result.date,
          points: result.points,
          slopes: result.slopes,
          source: SOURCES.fred,
          status: buildFeedStatus({
            publishTime: PUBLISH_TIMES.FRED_DAILY,
            lastDataDate: result.date,
            lastFetchTimestamp: new Date().toISOString(),
            sourceName: "FRED Treasury Yields",
          }),
        };

        this.cache.set(cacheKey, snapshot, result.date, CACHE_TTL.YIELD_CURVE);
        return this.wrapEnvelope(snapshot, SOURCES.fred, cacheKey, result.date);
      } catch (err) {
        console.warn("[Treasury] FRED fetch failed, trying Treasury.gov CSV:", err);
      }
    }

    // 3. Fallback to Treasury.gov CSV (no API key needed)
    try {
      const snapshot = await this.fetchTreasuryGovCSV();
      if (snapshot) {
        this.cache.set(cacheKey, snapshot, snapshot.date, CACHE_TTL.YIELD_CURVE);
        return this.wrapEnvelope(snapshot, SOURCES["treasury-direct"], cacheKey, snapshot.date);
      }
    } catch (err) {
      console.warn("[Treasury] Treasury.gov CSV fetch failed:", err);
    }

    // 4. Fallback to demo data
    const sample = getSampleYieldCurve();
    return this.wrapEnvelope(sample, SOURCES.sample, cacheKey, sample.date);
  }

  async getHistoricalYieldCurve(date: string): Promise<TreasuryDataEnvelope<YieldCurveSnapshot>> {
    const cacheKey = `yield-curve-${date}`;

    const cached = this.cache.get<YieldCurveSnapshot>(cacheKey);
    if (cached) {
      return this.wrapEnvelope(cached.data, SOURCES.cache, cacheKey, cached.dataDate, cached.storedAt);
    }

    // Try FRED
    if (this.fredClient) {
      try {
        const result = await this.fredClient.getYieldCurve(date);
        const snapshot: YieldCurveSnapshot = {
          date: result.date,
          points: result.points,
          slopes: result.slopes,
          source: SOURCES.fred,
          status: buildFeedStatus({
            publishTime: PUBLISH_TIMES.FRED_DAILY,
            lastDataDate: result.date,
            lastFetchTimestamp: new Date().toISOString(),
            sourceName: "FRED Treasury Yields",
          }),
        };

        this.cache.set(cacheKey, snapshot, result.date, CACHE_TTL.HISTORICAL);
        return this.wrapEnvelope(snapshot, SOURCES.fred, cacheKey, result.date);
      } catch (err) {
        console.warn(`[Treasury] FRED historical fetch for ${date} failed:`, err);
      }
    }

    // Fallback to Treasury.gov CSV for the year
    try {
      const year = parseInt(date.slice(0, 4));
      const snapshot = await this.fetchTreasuryGovCSV(year, date);
      if (snapshot) {
        this.cache.set(cacheKey, snapshot, snapshot.date, CACHE_TTL.HISTORICAL);
        return this.wrapEnvelope(snapshot, SOURCES["treasury-direct"], cacheKey, snapshot.date);
      }
    } catch (err) {
      console.warn(`[Treasury] Treasury.gov historical fetch for ${date} failed:`, err);
    }

    // Demo fallback
    const sample = getSampleYieldCurve();
    return this.wrapEnvelope(sample, SOURCES.sample, cacheKey, sample.date);
  }

  // ── Securities (Fiscal Data auctions_query) ─────────────────────────────

  async getSecurities(): Promise<TreasuryDataEnvelope<TreasurySecurity[]>> {
    const cacheKey = "securities-latest";

    const cached = this.cache.get<TreasurySecurity[]>(cacheKey);
    if (cached) {
      return this.wrapEnvelope(cached.data, SOURCES.cache, cacheKey, cached.dataDate, cached.storedAt);
    }

    // Fiscal Data's auctions_query is a historical record — the filter
    // `auction_date:lte:today AND maturity_date:gte:today` returns the
    // currently-outstanding universe. No per-day publish schedule to chase;
    // we ask "what's outstanding as of this date" and the API returns it.
    const asOfDate = getMostRecentBusinessDay();
    const settlementDate = getSettlementDate(asOfDate);

    try {
      const url = fiscalDataAuctionsURL(asOfDate);
      const response = await this.fetchFn(url, {
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        console.warn(`[Treasury] Fiscal Data HTTP ${response.status} fetching securities`);
      } else {
        const json = (await response.json()) as Parameters<
          typeof parseFiscalDataAuctions
        >[0];
        let securities = parseFiscalDataAuctions(json, settlementDate);

        if (securities.length > 0) {
          // Bill yields are already populated from auction data by the
          // parser — no need to call enrichBillYields (doing so would
          // overwrite them with garbage computed from auction-price ×
          // remaining-days, which doesn't annualise correctly).

          // Relative-value spreads against the fitted curve still make
          // sense to compute here — the curve is today's, the bill yields
          // are today's effective yields, so the spread is meaningful.
          const curveEnvelope = await this.getYieldCurve();
          enrichRelativeValue(securities, curveEnvelope.data.points);

          this.cache.set(cacheKey, securities, asOfDate, CACHE_TTL.SECURITIES);
          return this.wrapEnvelope(securities, SOURCES["fiscal-data"], cacheKey, asOfDate);
        }
        console.warn("[Treasury] Fiscal Data returned 0 outstanding securities");
      }
    } catch (err) {
      console.warn("[Treasury] Fiscal Data fetch failed:", err);
    }

    // Fiscal Data is the only live securities source we have — FedInvest
    // was decommissioned in 2007. On failure there's nothing to fall back
    // to; return empty and let the UI render its "no data" state.
    console.warn("[Treasury] All securities sources exhausted, returning empty");
    return this.wrapEnvelope([], SOURCES.sample, cacheKey, asOfDate);
  }

  async getBills(): Promise<TreasuryDataEnvelope<TreasurySecurity[]>> {
    const allSecurities = await this.getSecurities();
    const bills = allSecurities.data.filter((s) => s.securityType === "Bill");
    return {
      ...allSecurities,
      data: bills,
      cacheKey: "bills-latest",
    };
  }

  // ── Status ──────────────────────────────────────────────────────────────

  async getStatus(): Promise<DataFeedStatus> {
    // Check what data we have cached
    const yieldCurve = this.cache.get<YieldCurveSnapshot>("yield-curve-latest");
    const securities = this.cache.get<TreasurySecurity[]>("securities-latest");

    // Use yield curve status as the primary indicator
    if (yieldCurve) {
      return yieldCurve.data.status;
    }

    return buildFeedStatus({
      publishTime: PUBLISH_TIMES.FRED_DAILY,
      lastDataDate: securities?.dataDate ?? null,
      lastFetchTimestamp: securities?.storedAt ?? null,
      sourceName: "Treasury Data",
    });
  }

  // ── Private Helpers ──────────────────────────────────────────────────────

  private async fetchTreasuryGovCSV(year?: number, targetDate?: string): Promise<YieldCurveSnapshot | null> {
    const targetYear = year ?? new Date().getFullYear();
    const url = treasuryGovCSVURL(targetYear);

    const response = await this.fetchFn(url, {
      headers: { "Accept": "text/csv,text/plain,*/*" },
    });

    if (!response.ok) return null;

    const csvText = await response.text();
    const parsed = parseTreasuryGovCSV(csvText);

    if (parsed.length === 0) return null;

    // Find the target date or most recent
    let entry = parsed[0]; // Most recent (sorted desc)
    if (targetDate) {
      const match = parsed.find((p) => p.date === targetDate);
      if (match) entry = match;
    }

    // Also find previous day for change computation
    const entryIdx = parsed.indexOf(entry);
    const previousEntry = entryIdx < parsed.length - 1 ? parsed[entryIdx + 1] : null;

    // Convert to YieldCurvePoints
    const points: YieldCurvePoint[] = [];
    for (const series of FRED_TREASURY_SERIES) {
      const yieldVal = entry.yields.get(series.maturityLabel);
      if (yieldVal === undefined) continue;

      const prevYield = previousEntry?.yields.get(series.maturityLabel) ?? null;

      points.push({
        label: series.maturityLabel,
        maturityYears: series.maturityYears,
        yield: yieldVal,
        previousYield: prevYield,
        change: prevYield !== null ? yieldVal - prevYield : null,
        changeBps: prevYield !== null ? Math.round((yieldVal - prevYield) * 10000) : null,
      });
    }

    if (points.length === 0) return null;

    return {
      date: entry.date,
      points,
      slopes: computeCurveSlopes(points),
      source: SOURCES["treasury-direct"],
      status: buildFeedStatus({
        publishTime: PUBLISH_TIMES.TREASURY_YIELD_CURVE,
        lastDataDate: entry.date,
        lastFetchTimestamp: new Date().toISOString(),
        sourceName: "Treasury.gov Yield Curve",
      }),
    };
  }

  private wrapEnvelope<T>(
    data: T,
    source: DataSourceInfo,
    cacheKey: string,
    dataDate: string,
    fetchedAt?: string
  ): TreasuryDataEnvelope<T> {
    const status = buildFeedStatus({
      publishTime: PUBLISH_TIMES.FRED_DAILY,
      lastDataDate: dataDate,
      lastFetchTimestamp: fetchedAt ?? new Date().toISOString(),
      sourceName: source.name,
    });

    return {
      data,
      source,
      status,
      cacheKey,
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Settlement Date
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute T+1 settlement date for Treasuries.
 * As of May 2024, US Treasuries settle T+1.
 */
function getSettlementDate(tradeDate: string): string {
  const d = new Date(`${tradeDate}T12:00:00Z`);
  d.setDate(d.getDate() + 1);

  // Skip weekends
  const dow = d.getDay();
  if (dow === 0) d.setDate(d.getDate() + 1); // Sunday → Monday
  if (dow === 6) d.setDate(d.getDate() + 2); // Saturday → Monday

  return d.toISOString().slice(0, 10);
}

// ─────────────────────────────────────────────────────────────────────────────
// Factory
// ─────────────────────────────────────────────────────────────────────────────

/** Create the treasury data provider. Auto-detects API keys from env. */
export function createTreasuryProvider(config?: LiveTreasuryProviderConfig): TreasuryDataProvider {
  const fredApiKey = config?.fredApiKey ?? process.env.FRED_API_KEY;
  return new LiveTreasuryProvider({ ...config, fredApiKey });
}
