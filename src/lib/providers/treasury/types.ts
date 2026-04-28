/**
 * Treasury data provider types.
 *
 * These types model real Treasury securities with full institutional-grade
 * metadata: CUSIP, security type, settlement conventions, day-count,
 * source provenance, and data freshness tracking.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Security Classification
// ─────────────────────────────────────────────────────────────────────────────

/** Treasury security type as classified by Treasury Direct. */
export type TreasurySecurityType =
  | "Bill"
  | "Note"
  | "Bond"
  | "FRN"    // Floating Rate Note
  | "TIPS";  // Treasury Inflation-Protected Securities

/** Maturity bucket for grouping and display. */
export type MaturityBucket =
  | "4W"  | "8W"  | "13W" | "17W" | "26W" | "52W"   // Bills
  | "2Y"  | "3Y"  | "5Y"  | "7Y"  | "10Y"            // Notes
  | "20Y" | "30Y";                                     // Bonds

// ─────────────────────────────────────────────────────────────────────────────
// Core Security Record
// ─────────────────────────────────────────────────────────────────────────────

/** A single Treasury security with pricing and metadata. */
export interface TreasurySecurity {
  /** 9-character CUSIP identifier. */
  cusip: string;
  /** Security type (Bill, Note, Bond, FRN, TIPS). */
  securityType: TreasurySecurityType;
  /** Coupon rate as decimal (0 for bills). */
  couponRate: number;
  /** Maturity date in ISO 8601 format (YYYY-MM-DD). */
  maturityDate: string;
  /** Issue date in ISO 8601 format. */
  issueDate: string;
  /** Settlement date used for pricing (T+1 for Treasuries). */
  settlementDate: string;
  /** Days from settlement to maturity. */
  daysToMaturity: number;
  /** Years to maturity (actual/365 for bills, actual/actual for notes/bonds). */
  yearsToMaturity: number;
  /** Maturity bucket label for grouping. */
  maturityBucket: MaturityBucket | null;

  // ── Pricing ──
  /** Price per $100 par. For bills from the Fiscal Data API this is the
   * auction-clearing price (which equals YTM × face for zero-coupon bills). */
  eodPrice: number | null;
  /** Buy price (per $100 par). */
  buyPrice: number | null;
  /** Sell price (per $100 par). */
  sellPrice: number | null;

  // ── Yields ──
  /** Yield to maturity as decimal (annualized). */
  ytm: number | null;
  /** Bank discount yield — Bills only. */
  bankDiscountYield: number | null;
  /** Bond equivalent yield — Bills only. */
  bondEquivalentYield: number | null;
  /** Money market yield (CD equivalent) — Bills only. */
  moneyMarketYield: number | null;

  // ── Analytics (computed) ──
  /** Spread to interpolated fitted curve, in basis points. +ve = cheap, -ve = rich. */
  spreadToFitted: number | null;
  /** Rich/cheap classification based on spreadToFitted. */
  richCheap: "rich" | "cheap" | "fair" | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Yield Curve Point
// ─────────────────────────────────────────────────────────────────────────────

/** A single point on the Treasury yield curve. */
export interface YieldCurvePoint {
  /** Maturity label (e.g., "1M", "3M", "2Y", "10Y"). */
  label: string;
  /** Maturity in years. */
  maturityYears: number;
  /** Par yield as decimal. */
  yield: number;
  /** Previous business day's yield as decimal. */
  previousYield: number | null;
  /** Change from previous day in decimal. */
  change: number | null;
  /** Change in basis points. */
  changeBps: number | null;
}

/** The full Treasury yield curve snapshot. */
export interface YieldCurveSnapshot {
  /** Date this curve represents (YYYY-MM-DD). */
  date: string;
  /** Curve points ordered by maturity. */
  points: YieldCurvePoint[];
  /** Curve slope measures. */
  slopes: CurveSlopes;
  /** Source of the data. */
  source: DataSourceInfo;
  /** Data freshness state. */
  status: DataFeedStatus;
}

// ─────────────────────────────────────────────────────────────────────────────
// Curve Analytics
// ─────────────────────────────────────────────────────────────────────────────

/** Standard slope measures for the yield curve. */
export interface CurveSlopes {
  /** 2s10s spread (10Y - 2Y) in basis points. */
  spread2s10s: number | null;
  /** 3m10y spread (10Y - 3M) in basis points. */
  spread3m10y: number | null;
  /** 2s30s spread (30Y - 2Y) in basis points. */
  spread2s30s: number | null;
  /** 5s30s spread (30Y - 5Y) in basis points. */
  spread5s30s: number | null;
  /** Butterfly: 2 × 10Y − 2Y − 30Y, in basis points. */
  butterfly2s10s30s: number | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Data Feed Status & Source Provenance
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Data feed states. Treasury data follows a known release schedule:
 * - Yields published ~3:30 PM ET by Treasury
 * - FedInvest EOD prices published ~6:00 PM ET
 * - Pre-release state before those times
 */
export type DataFeedState =
  | "LIVE"                 // Fresh data from today's release
  | "PRE_RELEASE"          // Before today's data is available
  | "DELAYED"              // Data available but stale (>1 day)
  | "LAST_SNAPSHOT_ONLY"   // Using cached previous snapshot
  | "DEMO_FALLBACK"        // No live source available, using sample data
  | "ERROR";               // Fetch failed

/** Status of a data feed. */
export interface DataFeedStatus {
  state: DataFeedState;
  /** ISO 8601 timestamp of when this data was fetched. */
  fetchedAt: string;
  /** ISO 8601 timestamp of the data itself (e.g., the date the curve represents). */
  asOfDate: string;
  /** Human-readable status message. */
  message: string;
  /** Whether this is the current business day's data. */
  isCurrentDay: boolean;
  /** Estimated time until next release (minutes), or null if already released. */
  minutesToNextRelease: number | null;
}

/** Source provenance for any data point. */
export interface DataSourceInfo {
  /** Source identifier. */
  id: DataSourceId;
  /** Human-readable source name. */
  name: string;
  /** URL of the original data source (for citation). */
  url: string;
  /** Legal attribution / disclaimer. */
  attribution: string;
}

export type DataSourceId =
  | "treasury-direct"     // TreasuryDirect.gov XML/API
  | "fed-invest"          // FedInvest (TreasuryDirect) CSV pricing — DEPRECATED 2007
  | "fiscal-data"         // fiscaldata.treasury.gov JSON API (replaces FedInvest)
  | "fred"                // Federal Reserve Economic Data (FRED)
  | "sample"              // Built-in sample data (demo mode)
  | "cache";              // Served from local cache/snapshot

// ─────────────────────────────────────────────────────────────────────────────
// FedInvest CSV Row (raw parsed)
// ─────────────────────────────────────────────────────────────────────────────

/** Raw row from FedInvest end-of-day price CSV. */
export interface FedInvestRow {
  cusip: string;
  securityType: string;
  rate: string;          // Coupon rate or discount rate
  maturityDate: string;  // MM/DD/YYYY
  callDate: string;      // MM/DD/YYYY or empty
  buyPrice: string;      // Per $100 par
  sellPrice: string;
  endOfDayPrice: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// FRED Series
// ─────────────────────────────────────────────────────────────────────────────

/** FRED API observation response structure. */
export interface FREDObservation {
  date: string;
  value: string;  // FRED returns values as strings, "." means N/A
}

/** FRED series metadata. */
export interface FREDSeriesConfig {
  /** FRED series ID (e.g., "DGS10"). */
  seriesId: string;
  /** Human-readable label. */
  label: string;
  /** Maturity label for curve construction. */
  maturityLabel: string;
  /** Maturity in years. */
  maturityYears: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Treasury Provider Result Wrapper
// ─────────────────────────────────────────────────────────────────────────────

/**
 * All treasury data responses are wrapped in this envelope to carry
 * source/status metadata alongside the payload. This ensures the UI
 * can NEVER display data without knowing its provenance and freshness.
 */
export interface TreasuryDataEnvelope<T> {
  data: T;
  source: DataSourceInfo;
  status: DataFeedStatus;
  /** Cache key used for this request (for debugging). */
  cacheKey: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Treasury Provider Interface
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Interface for Treasury data providers.
 * Implementations must always return an envelope with source/status metadata.
 */
export interface TreasuryDataProvider {
  /** Get today's yield curve (or most recent available). */
  getYieldCurve(): Promise<TreasuryDataEnvelope<YieldCurveSnapshot>>;

  /** Get historical yield curve for a specific date. */
  getHistoricalYieldCurve(date: string): Promise<TreasuryDataEnvelope<YieldCurveSnapshot>>;

  /** Get all Treasury securities with current pricing from the Fiscal
   *  Data auctions_query endpoint. */
  getSecurities(): Promise<TreasuryDataEnvelope<TreasurySecurity[]>>;

  /** Get Treasury Bills only, with bill-specific analytics. */
  getBills(): Promise<TreasuryDataEnvelope<TreasurySecurity[]>>;

  /** Get current data feed status without fetching data. */
  getStatus(): Promise<DataFeedStatus>;
}
