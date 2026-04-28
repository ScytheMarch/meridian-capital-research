/**
 * FedInvest CSV Parser
 *
 * Parses end-of-day Treasury prices from the FedInvest system.
 * Source: https://www.treasurydirect.gov/GA-FI/FedInvest/securityPriceDetail.htm
 *
 * FedInvest provides:
 * - End-of-day buy/sell/EOD prices for all outstanding Treasury securities
 * - Published ~6:00 PM ET each business day
 * - CSV format with columns: CUSIP, SECURITY TYPE, RATE, MATURITY DATE, CALL DATE, BUY, SELL, END OF DAY
 *
 * Usage:
 *   const csv = await fetch(FED_INVEST_URL).then(r => r.text());
 *   const rows = parseFedInvestCSV(csv);
 *   const securities = normalizeFedInvestRows(rows, settlementDate);
 */

import type { FedInvestRow, TreasurySecurity, TreasurySecurityType, MaturityBucket } from "../types";

// ─────────────────────────────────────────────────────────────────────────────
// URLs
// ─────────────────────────────────────────────────────────────────────────────

/**
 * FedInvest current-day pricing URL.
 * The page serves a downloadable CSV at this endpoint.
 * Date parameter format: MM/DD/YYYY
 */
export function fedInvestURL(date?: string): string {
  const base = "https://www.treasurydirect.gov/GA-FI/FedInvest/securityPriceDetail.htm";
  if (!date) return base;
  // date should be YYYY-MM-DD, convert to MM/DD/YYYY
  const [y, m, d] = date.split("-");
  return `${base}?priceDateMonth=${m}&priceDateDay=${d}&priceDateYear=${y}&submit=Show+Prices`;
}

/**
 * FedInvest downloadable CSV URL.
 * Date format: MM/DD/YYYY
 */
export function fedInvestCSVURL(date: string): string {
  const [y, m, d] = date.split("-");
  return `https://www.treasurydirect.gov/GA-FI/FedInvest/securityPriceDetail.htm?actionType=csv&priceDateMonth=${m}&priceDateDay=${d}&priceDateYear=${y}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// CSV Parser
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Parse FedInvest CSV text into typed rows.
 *
 * Expected CSV format (no header row in some feeds, header in others):
 * CUSIP, SECURITY TYPE, RATE, MATURITY DATE, CALL DATE, BUY, SELL, END OF DAY
 *
 * Some rows may have trailing commas or whitespace. Parser is lenient.
 */
export function parseFedInvestCSV(csvText: string): FedInvestRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) return [];

  // Detect and skip header row
  const firstLine = lines[0].toUpperCase();
  const startIdx = firstLine.includes("CUSIP") ? 1 : 0;

  const rows: FedInvestRow[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const fields = lines[i].split(",").map((f) => f.trim());
    if (fields.length < 8) continue;

    // Validate CUSIP format: 9 alphanumeric characters
    const cusip = fields[0].replace(/[^A-Z0-9]/gi, "");
    if (cusip.length !== 9) continue;

    rows.push({
      cusip,
      securityType: fields[1],
      rate: fields[2],
      maturityDate: fields[3],
      callDate: fields[4],
      buyPrice: fields[5],
      sellPrice: fields[6],
      endOfDayPrice: fields[7],
    });
  }

  return rows;
}

// ─────────────────────────────────────────────────────────────────────────────
// Normalization
// ─────────────────────────────────────────────────────────────────────────────

/** Parse MM/DD/YYYY to ISO YYYY-MM-DD. Returns null on invalid input. */
function parseMMDDYYYY(dateStr: string): string | null {
  const match = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const [, mm, dd, yyyy] = match;
  return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
}

/** Parse a price string, handling fractional Treasury notation if needed. */
function parsePrice(priceStr: string): number | null {
  if (!priceStr || priceStr === "" || priceStr === "N/A") return null;
  const val = parseFloat(priceStr);
  return isNaN(val) ? null : val;
}

/** Map FedInvest security type strings to our enum. */
function mapSecurityType(raw: string): TreasurySecurityType {
  const upper = raw.toUpperCase().trim();
  if (upper.includes("BILL")) return "Bill";
  if (upper.includes("NOTE")) return "Note";
  if (upper.includes("BOND")) return "Bond";
  if (upper.includes("FRN") || upper.includes("FLOAT")) return "FRN";
  if (upper.includes("TIP") || upper.includes("INFLATION")) return "TIPS";
  // Default to Note for unrecognized types
  return "Note";
}

/** Compute days between two ISO date strings. */
function daysBetween(startISO: string, endISO: string): number {
  const start = new Date(`${startISO}T00:00:00Z`);
  const end = new Date(`${endISO}T00:00:00Z`);
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

/** Determine maturity bucket from days to maturity and security type. */
function getMaturityBucket(daysToMaturity: number, secType: TreasurySecurityType): MaturityBucket | null {
  if (secType === "Bill") {
    if (daysToMaturity <= 35) return "4W";
    if (daysToMaturity <= 63) return "8W";
    if (daysToMaturity <= 98) return "13W";
    if (daysToMaturity <= 133) return "17W";
    if (daysToMaturity <= 196) return "26W";
    return "52W";
  }

  // Notes and Bonds by years
  const years = daysToMaturity / 365.25;
  if (years <= 2.5) return "2Y";
  if (years <= 4) return "3Y";
  if (years <= 6) return "5Y";
  if (years <= 8.5) return "7Y";
  if (years <= 15) return "10Y";
  if (years <= 25) return "20Y";
  return "30Y";
}

/**
 * Convert raw FedInvest rows into normalized TreasurySecurity records.
 *
 * @param rows - Parsed CSV rows
 * @param settlementDate - Settlement date (typically T+1 from trade date), ISO format
 */
export function normalizeFedInvestRows(
  rows: FedInvestRow[],
  settlementDate: string
): TreasurySecurity[] {
  const securities: TreasurySecurity[] = [];

  for (const row of rows) {
    const maturityDate = parseMMDDYYYY(row.maturityDate);
    if (!maturityDate) continue;

    const securityType = mapSecurityType(row.securityType);
    const couponRate = parseFloat(row.rate) / 100; // Convert from percentage
    const eodPrice = parsePrice(row.endOfDayPrice);
    const buyPrice = parsePrice(row.buyPrice);
    const sellPrice = parsePrice(row.sellPrice);

    // Skip if no valid pricing at all
    if (eodPrice === null && buyPrice === null && sellPrice === null) continue;

    const daysToMaturity = daysBetween(settlementDate, maturityDate);
    if (daysToMaturity <= 0) continue; // Expired securities

    // Years to maturity: actual/365 for bills, actual/actual approximation for others
    const yearsToMaturity = securityType === "Bill"
      ? daysToMaturity / 365
      : daysToMaturity / 365.25;

    const maturityBucket = getMaturityBucket(daysToMaturity, securityType);

    securities.push({
      cusip: row.cusip,
      securityType,
      couponRate: isNaN(couponRate) ? 0 : couponRate,
      maturityDate,
      issueDate: "", // Not available from FedInvest
      settlementDate,
      daysToMaturity,
      yearsToMaturity,
      maturityBucket,
      eodPrice,
      buyPrice,
      sellPrice,
      ytm: null,        // Computed downstream
      bankDiscountYield: null,
      bondEquivalentYield: null,
      moneyMarketYield: null,
      spreadToFitted: null,
      richCheap: null,
    });
  }

  return securities;
}

/**
 * Validate a set of normalized securities for data quality.
 * Returns issues found (empty array = clean).
 */
export function validateSecurities(securities: TreasurySecurity[]): string[] {
  const issues: string[] = [];

  if (securities.length === 0) {
    issues.push("No securities parsed from feed");
    return issues;
  }

  // Check for bills without valid pricing
  const bills = securities.filter((s) => s.securityType === "Bill");
  const billsWithPrices = bills.filter((s) => s.eodPrice !== null);
  if (bills.length > 0 && billsWithPrices.length === 0) {
    issues.push(`${bills.length} bills found but none have EOD prices`);
  }

  // Check for suspiciously low security count
  // Typical FedInvest feed has 300+ securities
  if (securities.length < 50) {
    issues.push(`Only ${securities.length} securities parsed (expected 300+)`);
  }

  // Check for duplicate CUSIPs
  const cusips = new Set<string>();
  for (const s of securities) {
    if (cusips.has(s.cusip)) {
      issues.push(`Duplicate CUSIP: ${s.cusip}`);
    }
    cusips.add(s.cusip);
  }

  // Price sanity checks
  for (const s of securities) {
    if (s.eodPrice !== null && (s.eodPrice < 50 || s.eodPrice > 200)) {
      // Treasury prices outside 50-200 range are very unusual
      issues.push(`Suspicious EOD price for ${s.cusip}: ${s.eodPrice}`);
    }
  }

  return issues;
}
