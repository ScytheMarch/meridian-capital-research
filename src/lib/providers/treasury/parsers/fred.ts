/**
 * FRED (Federal Reserve Economic Data) API Client
 *
 * Fetches Treasury yield curve data from FRED.
 * Source: https://fred.stlouisfed.org/
 *
 * FRED provides daily Treasury Constant Maturity Rates:
 * - DGS1MO (1-Month), DGS3MO (3-Month), DGS6MO (6-Month)
 * - DGS1 (1-Year), DGS2 (2-Year), DGS3 (3-Year), DGS5 (5-Year)
 * - DGS7 (7-Year), DGS10 (10-Year), DGS20 (20-Year), DGS30 (30-Year)
 *
 * Published ~3:30-4:00 PM ET on business days.
 * Free API key required: https://fred.stlouisfed.org/docs/api/api_key.html
 *
 * Usage:
 *   const client = new FREDClient(apiKey);
 *   const curve = await client.getYieldCurve();
 *   const historical = await client.getYieldCurve('2024-01-15');
 */

import type { FREDObservation, FREDSeriesConfig, YieldCurvePoint, CurveSlopes } from "../types";

// ─────────────────────────────────────────────────────────────────────────────
// FRED Series Configuration
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Treasury Constant Maturity Rate series IDs.
 * These correspond to the standard yield curve tenors.
 */
export const FRED_TREASURY_SERIES: readonly FREDSeriesConfig[] = [
  { seriesId: "DGS1MO", label: "1-Month",  maturityLabel: "1M",  maturityYears: 1 / 12 },
  { seriesId: "DGS3MO", label: "3-Month",  maturityLabel: "3M",  maturityYears: 0.25 },
  { seriesId: "DGS6MO", label: "6-Month",  maturityLabel: "6M",  maturityYears: 0.5 },
  { seriesId: "DGS1",   label: "1-Year",   maturityLabel: "1Y",  maturityYears: 1 },
  { seriesId: "DGS2",   label: "2-Year",   maturityLabel: "2Y",  maturityYears: 2 },
  { seriesId: "DGS3",   label: "3-Year",   maturityLabel: "3Y",  maturityYears: 3 },
  { seriesId: "DGS5",   label: "5-Year",   maturityLabel: "5Y",  maturityYears: 5 },
  { seriesId: "DGS7",   label: "7-Year",   maturityLabel: "7Y",  maturityYears: 7 },
  { seriesId: "DGS10",  label: "10-Year",  maturityLabel: "10Y", maturityYears: 10 },
  { seriesId: "DGS20",  label: "20-Year",  maturityLabel: "20Y", maturityYears: 20 },
  { seriesId: "DGS30",  label: "30-Year",  maturityLabel: "30Y", maturityYears: 30 },
] as const;

/** Map from maturity label to series config for quick lookup. */
const SERIES_BY_LABEL = new Map(
  FRED_TREASURY_SERIES.map((s) => [s.maturityLabel, s])
);

// ─────────────────────────────────────────────────────────────────────────────
// FRED API Client
// ─────────────────────────────────────────────────────────────────────────────

const FRED_BASE_URL = "https://api.stlouisfed.org/fred";

export interface FREDClientOptions {
  apiKey: string;
  /** Request timeout in ms. Default: 10000. */
  timeoutMs?: number;
}

export class FREDClient {
  private readonly apiKey: string;
  private readonly timeoutMs: number;

  constructor(options: FREDClientOptions) {
    this.apiKey = options.apiKey;
    this.timeoutMs = options.timeoutMs ?? 10000;
  }

  /**
   * Fetch observations for a single FRED series.
   *
   * @param seriesId - FRED series ID (e.g., "DGS10")
   * @param startDate - Start date (YYYY-MM-DD). Default: 5 days ago.
   * @param endDate - End date (YYYY-MM-DD). Default: today.
   */
  async getObservations(
    seriesId: string,
    startDate?: string,
    endDate?: string
  ): Promise<FREDObservation[]> {
    const end = endDate ?? new Date().toISOString().slice(0, 10);
    const start = startDate ?? subtractDays(end, 5);

    const url = new URL(`${FRED_BASE_URL}/series/observations`);
    url.searchParams.set("series_id", seriesId);
    url.searchParams.set("api_key", this.apiKey);
    url.searchParams.set("file_type", "json");
    url.searchParams.set("observation_start", start);
    url.searchParams.set("observation_end", end);
    url.searchParams.set("sort_order", "desc");

    const response = await fetchWithTimeout(url.toString(), this.timeoutMs);
    if (!response.ok) {
      throw new FREDError(
        `FRED API error for ${seriesId}: ${response.status} ${response.statusText}`,
        seriesId,
        response.status
      );
    }

    const json = await response.json();
    return (json.observations ?? []) as FREDObservation[];
  }

  /**
   * Get the most recent yield for a single series.
   * Skips "." values (FRED's N/A marker).
   */
  async getLatestYield(seriesId: string): Promise<{ date: string; value: number } | null> {
    const observations = await this.getObservations(seriesId);

    for (const obs of observations) {
      if (obs.value !== "." && !isNaN(parseFloat(obs.value))) {
        return {
          date: obs.date,
          value: parseFloat(obs.value) / 100, // FRED reports as percentage
        };
      }
    }

    return null;
  }

  /**
   * Fetch the full Treasury yield curve for a specific date (or most recent).
   *
   * Fetches all 11 standard maturities in parallel and assembles the curve.
   * If a specific date is requested, gets the most recent observation on or before that date.
   */
  async getYieldCurve(date?: string): Promise<{
    points: YieldCurvePoint[];
    date: string;
    slopes: CurveSlopes;
  }> {
    // Fetch all series in parallel
    const endDate = date ?? new Date().toISOString().slice(0, 10);
    const startDate = subtractDays(endDate, 10); // Enough buffer for weekends/holidays

    const results = await Promise.allSettled(
      FRED_TREASURY_SERIES.map(async (config) => {
        const observations = await this.getObservations(
          config.seriesId,
          startDate,
          endDate
        );
        return { config, observations };
      })
    );

    // Assemble curve points
    const points: YieldCurvePoint[] = [];
    let curveDate = endDate;

    for (const result of results) {
      if (result.status === "rejected") continue;

      const { config, observations } = result.value;

      // Find the most recent valid observation
      let latest: { date: string; value: number } | null = null;
      let previous: { date: string; value: number } | null = null;

      for (const obs of observations) {
        if (obs.value === "." || isNaN(parseFloat(obs.value))) continue;

        if (!latest) {
          latest = { date: obs.date, value: parseFloat(obs.value) / 100 };
        } else if (!previous) {
          previous = { date: obs.date, value: parseFloat(obs.value) / 100 };
          break;
        }
      }

      if (!latest) continue;

      // Use the date from the 10Y as the canonical curve date
      if (config.seriesId === "DGS10") {
        curveDate = latest.date;
      }

      points.push({
        label: config.maturityLabel,
        maturityYears: config.maturityYears,
        yield: latest.value,
        previousYield: previous?.value ?? null,
        change: previous ? latest.value - previous.value : null,
        changeBps: previous ? (latest.value - previous.value) * 10000 : null,
      });
    }

    // Sort by maturity
    points.sort((a, b) => a.maturityYears - b.maturityYears);

    // Compute slopes
    const slopes = computeCurveSlopes(points);

    return { points, date: curveDate, slopes };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Curve Slope Computation
// ─────────────────────────────────────────────────────────────────────────────

/** Compute standard yield curve slope measures from curve points. */
export function computeCurveSlopes(points: YieldCurvePoint[]): CurveSlopes {
  const byLabel = new Map(points.map((p) => [p.label, p]));

  const getYield = (label: string): number | null =>
    byLabel.get(label)?.yield ?? null;

  const spread = (long: string, short: string): number | null => {
    const l = getYield(long);
    const s = getYield(short);
    if (l === null || s === null) return null;
    return Math.round((l - s) * 10000); // bps
  };

  const y2 = getYield("2Y");
  const y10 = getYield("10Y");
  const y30 = getYield("30Y");

  return {
    spread2s10s: spread("10Y", "2Y"),
    spread3m10y: spread("10Y", "3M"),
    spread2s30s: spread("30Y", "2Y"),
    spread5s30s: spread("30Y", "5Y"),
    butterfly2s10s30s:
      y2 !== null && y10 !== null && y30 !== null
        ? Math.round((2 * y10 - y2 - y30) * 10000)
        : null,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Subtract days from an ISO date string. */
function subtractDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

/** Fetch with a timeout. */
async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

/** Custom error for FRED API failures. */
export class FREDError extends Error {
  constructor(
    message: string,
    public readonly seriesId: string,
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = "FREDError";
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Static Fallback (no API key)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse Treasury yield curve data from the Treasury.gov XML feed.
 * This is a free, no-auth-required source.
 *
 * URL: https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/all/YYYY?type=daily_treasury_yield_curve&field_tdr_date_value=YYYY&page&_format=csv
 */
export function treasuryGovCSVURL(year: number): string {
  return `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/all/${year}?type=daily_treasury_yield_curve&field_tdr_date_value=${year}&page&_format=csv`;
}

/**
 * Parse Treasury.gov yield curve CSV.
 *
 * CSV columns: Date, 1 Mo, 2 Mo, 3 Mo, 4 Mo, 6 Mo, 1 Yr, 2 Yr, 3 Yr, 5 Yr, 7 Yr, 10 Yr, 20 Yr, 30 Yr
 */
export function parseTreasuryGovCSV(csvText: string): Array<{
  date: string;
  yields: Map<string, number>;
}> {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length < 2) return [];

  // Parse header to get column labels
  const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));

  // Map column labels to our standard maturity labels
  const columnMap: Array<{ idx: number; label: string; maturityYears: number }> = [];
  for (let i = 1; i < headers.length; i++) {
    const mapping = mapTreasuryGovHeader(headers[i]);
    if (mapping) {
      columnMap.push({ idx: i, ...mapping });
    }
  }

  const results: Array<{ date: string; yields: Map<string, number> }> = [];

  for (let i = 1; i < lines.length; i++) {
    const fields = lines[i].split(",").map((f) => f.trim().replace(/"/g, ""));
    if (fields.length < 2) continue;

    // Parse date (MM/DD/YYYY format)
    const dateStr = parseDateField(fields[0]);
    if (!dateStr) continue;

    const yields = new Map<string, number>();
    for (const col of columnMap) {
      if (col.idx < fields.length) {
        const val = parseFloat(fields[col.idx]);
        if (!isNaN(val)) {
          yields.set(col.label, val / 100); // Convert percentage to decimal
        }
      }
    }

    if (yields.size > 0) {
      results.push({ date: dateStr, yields });
    }
  }

  // Sort by date descending (most recent first)
  results.sort((a, b) => b.date.localeCompare(a.date));

  return results;
}

/** Map Treasury.gov CSV header labels to our standard labels. */
function mapTreasuryGovHeader(header: string): { label: string; maturityYears: number } | null {
  const h = header.toLowerCase().trim();
  if (h === "1 mo") return { label: "1M", maturityYears: 1 / 12 };
  if (h === "2 mo") return { label: "2M", maturityYears: 2 / 12 };
  if (h === "3 mo") return { label: "3M", maturityYears: 0.25 };
  if (h === "4 mo") return { label: "4M", maturityYears: 4 / 12 };
  if (h === "6 mo") return { label: "6M", maturityYears: 0.5 };
  if (h === "1 yr") return { label: "1Y", maturityYears: 1 };
  if (h === "2 yr") return { label: "2Y", maturityYears: 2 };
  if (h === "3 yr") return { label: "3Y", maturityYears: 3 };
  if (h === "5 yr") return { label: "5Y", maturityYears: 5 };
  if (h === "7 yr") return { label: "7Y", maturityYears: 7 };
  if (h === "10 yr") return { label: "10Y", maturityYears: 10 };
  if (h === "20 yr") return { label: "20Y", maturityYears: 20 };
  if (h === "30 yr") return { label: "30Y", maturityYears: 30 };
  return null;
}

/** Parse a date field that could be MM/DD/YYYY or YYYY-MM-DD. */
function parseDateField(field: string): string | null {
  // Try MM/DD/YYYY
  const m1 = field.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m1) {
    return `${m1[3]}-${m1[1].padStart(2, "0")}-${m1[2].padStart(2, "0")}`;
  }
  // Try YYYY-MM-DD
  const m2 = field.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m2) return field;
  return null;
}
