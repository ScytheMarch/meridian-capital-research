/**
 * Treasury Fiscal Data API parser — Auction Query (Marketable Securities)
 *
 * This is the modern replacement for the deprecated FedInvest CSV endpoint
 * (TreasuryDirect's FedInvest "Last Updated February 10, 2007" page). The
 * Fiscal Data API is the only public, maintained US-Treasury source of
 * per-CUSIP security metadata and auction pricing.
 *
 * Endpoint: `GET /services/api/fiscal_service/v1/accounting/od/auctions_query`
 * Docs:     https://fiscaldata.treasury.gov/datasets/treasury-securities-auctions-data/
 *
 * For the T-Bill Analytics page we need a snapshot of currently-outstanding
 * bills with their discount / investment rates and auction clearing price.
 * The auctions_query dataset provides exactly that: every auction Treasury
 * has held since the 1980s, tagged with issue/maturity dates. Filtering by
 * `auction_date ≤ today AND maturity_date ≥ today` returns the set of bills
 * (and notes/bonds) currently outstanding.
 *
 * Why auction-time prices are still correct for bills:
 *   - Bills are zero-coupon. The yield at purchase (auction) equals the
 *     yield-to-maturity for anyone holding the bill to its redemption date.
 *   - We display the auction-clearing yields (high_discnt_rate,
 *     high_investment_rate). For newly-auctioned bills these ARE today's
 *     market rates; for older outstanding bills they're the rates those
 *     specific CUSIPs pay their holders — still useful, still real.
 *
 * For notes/bonds we also return the rows but auction-time price drifts
 * significantly with rates post-issuance. The bills page filters to Bills
 * only, so this discrepancy isn't user-visible there.
 */

import type { TreasurySecurity, TreasurySecurityType, MaturityBucket } from "../types";

// ─────────────────────────────────────────────────────────────────────────────
// URL
// ─────────────────────────────────────────────────────────────────────────────

const FISCAL_DATA_BASE =
  "https://api.fiscaldata.treasury.gov/services/api/fiscal_service";

/** The subset of auctions_query columns we need. Requesting a narrow field
 * list keeps the response small (~30 KB for 500 outstanding securities). */
const FIELDS = [
  "cusip",
  "security_type",
  "security_term",
  "auction_date",
  "issue_date",
  "maturity_date",
  "high_discnt_rate",
  "high_investment_rate",
  "high_yield",
  "high_price",
  "price_per100",
  "int_rate",
  "currently_outstanding",
].join(",");

/**
 * Build the URL for fetching all marketable securities auctioned on or
 * before `asOfDate` and maturing on or after `asOfDate` — i.e. the set of
 * currently outstanding securities as of the given calendar date.
 *
 * Page size 1000 covers the entire outstanding universe (~500 rows today)
 * in one round-trip. We sort by auction_date desc so reopenings of the same
 * CUSIP come in newest-first order (the parser dedupes by CUSIP).
 */
export function fiscalDataAuctionsURL(asOfDate: string): string {
  const filter = `auction_date:lte:${asOfDate},maturity_date:gte:${asOfDate}`;
  // NB: bracket chars in the query string must be percent-encoded for the
  // page[size] / page[number] params — otherwise some HTTP clients choke.
  return (
    `${FISCAL_DATA_BASE}/v1/accounting/od/auctions_query` +
    `?filter=${filter}` +
    `&sort=-auction_date` +
    `&page%5Bsize%5D=1000` +
    `&fields=${FIELDS}`
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Response shape (narrow subset of the API payload)
// ─────────────────────────────────────────────────────────────────────────────

export interface FiscalDataAuctionRow {
  cusip?: string;
  security_type?: string;
  security_term?: string;
  auction_date?: string;
  issue_date?: string;
  maturity_date?: string;
  /** Auction-clearing discount rate for bills (percent, e.g. "3.595000"). */
  high_discnt_rate?: string;
  /** Auction-clearing coupon-equivalent / BEY for bills (percent). */
  high_investment_rate?: string;
  /** Auction-clearing yield for notes/bonds (percent). */
  high_yield?: string;
  /** Auction-clearing price per $100 face (string like "99.720389"). */
  high_price?: string;
  /** Duplicate of high_price on newer rows; kept as backup. */
  price_per100?: string;
  /** Coupon rate for notes/bonds (percent). "null" for bills. */
  int_rate?: string;
  /** Total amount outstanding in dollars (post-reopenings). */
  currently_outstanding?: string;
}

export interface FiscalDataAuctionsResponse {
  data?: FiscalDataAuctionRow[];
  meta?: { count?: number; "total-count"?: number; "total-pages"?: number };
}

// ─────────────────────────────────────────────────────────────────────────────
// Parsers
// ─────────────────────────────────────────────────────────────────────────────

/** Parse a numeric string from the API. Returns null for missing / "null" /
 *  non-numeric values. Fiscal Data serialises unknowns as the literal string
 *  "null" rather than JSON null, so a naïve `parseFloat` would yield `NaN`. */
function parseNum(s: string | null | undefined): number | null {
  if (s == null || s === "" || s === "null") return null;
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

/** Map Fiscal Data's `security_type` strings to our internal enum. */
function mapSecurityType(raw: string | undefined): TreasurySecurityType {
  const upper = (raw ?? "").toUpperCase();
  // Cash Management Bills ("CMB") are just short-term bills by another name.
  if (upper.includes("BILL") || upper.includes("CMB")) return "Bill";
  if (upper.includes("FRN") || upper.includes("FLOAT")) return "FRN";
  if (upper.includes("TIPS") || upper.includes("INFLATION")) return "TIPS";
  if (upper.includes("BOND")) return "Bond";
  return "Note";
}

/** Days between two ISO (YYYY-MM-DD) dates, treating both as UTC midnight. */
function daysBetween(startISO: string, endISO: string): number {
  const s = new Date(`${startISO}T00:00:00Z`).getTime();
  const e = new Date(`${endISO}T00:00:00Z`).getTime();
  return Math.round((e - s) / 86_400_000);
}

function bucketForBill(days: number): MaturityBucket | null {
  if (days <= 35) return "4W";
  if (days <= 63) return "8W";
  if (days <= 98) return "13W";
  if (days <= 133) return "17W";
  if (days <= 196) return "26W";
  return "52W";
}

function bucketForCoupon(years: number): MaturityBucket | null {
  if (years <= 2.5) return "2Y";
  if (years <= 4) return "3Y";
  if (years <= 6) return "5Y";
  if (years <= 8.5) return "7Y";
  if (years <= 15) return "10Y";
  if (years <= 25) return "20Y";
  return "30Y";
}

/**
 * Normalise a Fiscal Data auctions response into `TreasurySecurity[]`.
 *
 * Dedupes by CUSIP: a bill that has been reopened (common — the same CUSIP
 * appears 3–4 times across weekly reopenings) produces multiple auction
 * rows. We keep the most-recent auction for each CUSIP because that's the
 * one whose `high_price` / `high_discnt_rate` reflect the aggregate holdings.
 *
 * Bills get all three yield fields populated directly from auction data.
 * Notes/bonds get `ytm` from `high_yield`; other yield fields stay `null`.
 *
 * @param response JSON response from the auctions_query endpoint.
 * @param settlementDate Settlement date in ISO format. Used to compute
 *                       days-to-maturity for filtering and bucketing.
 */
export function parseFiscalDataAuctions(
  response: FiscalDataAuctionsResponse,
  settlementDate: string,
): TreasurySecurity[] {
  const rows = response.data ?? [];

  // Dedupe by CUSIP, keeping newest auction_date (ISO dates sort
  // lexicographically so string compare works).
  const newest = new Map<string, FiscalDataAuctionRow>();
  for (const row of rows) {
    if (!row.cusip || !row.maturity_date) continue;
    const prev = newest.get(row.cusip);
    if (!prev || (row.auction_date ?? "") > (prev.auction_date ?? "")) {
      newest.set(row.cusip, row);
    }
  }

  const out: TreasurySecurity[] = [];

  for (const row of newest.values()) {
    const secType = mapSecurityType(row.security_type);
    const maturityDate = row.maturity_date!;
    const issueDate = row.issue_date ?? "";

    const daysToMaturity = daysBetween(settlementDate, maturityDate);
    if (daysToMaturity <= 0) continue; // Already matured.

    const yearsToMaturity =
      secType === "Bill" ? daysToMaturity / 365 : daysToMaturity / 365.25;

    const price = parseNum(row.high_price) ?? parseNum(row.price_per100);

    const bucket =
      secType === "Bill"
        ? bucketForBill(daysToMaturity)
        : bucketForCoupon(yearsToMaturity);

    // Bill yields come straight from the auction record — the bill's yield
    // at issuance IS its yield-to-maturity (zero-coupon instrument).
    let bdy: number | null = null;
    let bey: number | null = null;
    let mmy: number | null = null;
    let ytm: number | null = null;
    let couponRate = 0;

    if (secType === "Bill") {
      const discRate = parseNum(row.high_discnt_rate);
      const investRate = parseNum(row.high_investment_rate);
      bdy = discRate !== null ? discRate / 100 : null;
      bey = investRate !== null ? investRate / 100 : null;

      // Derive MMY from BDY using the bill's ORIGINAL term (issue→maturity),
      // not remaining days. The identity MMY = 360·d / (360 − t·d) only
      // holds when `t` is the same `t` used to compute `d`, which at
      // auction is the full term. Using remaining days here would give
      // incorrectly high / low MMY as a bill ages.
      if (bdy !== null && issueDate) {
        const origTerm = daysBetween(issueDate, maturityDate);
        if (origTerm > 0 && 360 - origTerm * bdy !== 0) {
          mmy = (360 * bdy) / (360 - origTerm * bdy);
        }
      }

      // For bills, BEY is the conventional YTM.
      ytm = bey;
    } else {
      // Notes / bonds / TIPS / FRN: pull the high-yield and coupon through.
      const ir = parseNum(row.int_rate);
      if (ir !== null) couponRate = ir / 100;
      const hy = parseNum(row.high_yield);
      if (hy !== null) ytm = hy / 100;
    }

    out.push({
      cusip: row.cusip!,
      securityType: secType,
      couponRate,
      maturityDate,
      issueDate,
      settlementDate,
      daysToMaturity,
      yearsToMaturity,
      maturityBucket: bucket,
      eodPrice: price,
      buyPrice: null,
      sellPrice: null,
      ytm,
      bankDiscountYield: bdy,
      bondEquivalentYield: bey,
      moneyMarketYield: mmy,
      spreadToFitted: null,
      richCheap: null,
    });
  }

  // Sort by maturity ascending — the bills page renders rows top-to-bottom
  // short-to-long, which matches trader convention.
  out.sort((a, b) => (a.maturityDate < b.maturityDate ? -1 : 1));
  return out;
}
