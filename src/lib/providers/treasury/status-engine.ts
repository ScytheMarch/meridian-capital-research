/**
 * Release-aware data feed status engine.
 *
 * Treasury data follows a known daily release schedule:
 * - Treasury yield curve (XML): ~3:30 PM ET on business days
 * - FedInvest EOD prices (CSV): ~6:00 PM ET on business days
 * - FRED daily series updates:  ~3:30-4:00 PM ET on business days
 *
 * This module determines the current feed state based on:
 * 1. Current time in America/New_York
 * 2. Whether today is a business day
 * 3. Known publish windows
 * 4. Age of the most recent data
 */

import type { DataFeedState, DataFeedStatus } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Approximate publish times in ET (24-hour). These are conservative estimates —
 * data sometimes arrives a few minutes earlier, but we use slightly late
 * thresholds to avoid showing "available" before the data is actually ready.
 */
export const PUBLISH_TIMES = {
  /** Treasury yield curve XML from Treasury.gov */
  TREASURY_YIELD_CURVE: { hour: 15, minute: 45 },
  /** FedInvest EOD prices CSV */
  FED_INVEST_EOD: { hour: 18, minute: 15 },
  /** FRED daily Treasury yield updates */
  FRED_DAILY: { hour: 16, minute: 0 },
} as const;

/** US federal holidays when Treasury markets are closed (2024-2026). */
const FEDERAL_HOLIDAYS: ReadonlySet<string> = new Set([
  // 2024
  "2024-01-01", "2024-01-15", "2024-02-19", "2024-05-27",
  "2024-06-19", "2024-07-04", "2024-09-02", "2024-10-14",
  "2024-11-11", "2024-11-28", "2024-12-25",
  // 2025
  "2025-01-01", "2025-01-20", "2025-02-17", "2025-05-26",
  "2025-06-19", "2025-07-04", "2025-09-01", "2025-10-13",
  "2025-11-11", "2025-11-27", "2025-12-25",
  // 2026
  "2026-01-01", "2026-01-19", "2026-02-16", "2026-05-25",
  "2026-06-19", "2026-07-03", "2026-09-07", "2026-10-12",
  "2026-11-11", "2026-11-26", "2026-12-25",
]);

/** Maximum data age (hours) before we consider it "DELAYED" rather than "LIVE". */
const MAX_LIVE_AGE_HOURS = 24;

// ─────────────────────────────────────────────────────────────────────────────
// Time Utilities (all in America/New_York)
// ─────────────────────────────────────────────────────────────────────────────

/** Get current date/time in Eastern Time as a plain object. */
export function getEasternTime(now?: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dayOfWeek: number;
  isoDate: string;
} {
  const date = now ?? new Date();

  // Format in America/New_York timezone
  const etStr = date.toLocaleString("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  // Parse "MM/DD/YYYY, HH:MM"
  const match = etStr.match(/(\d{2})\/(\d{2})\/(\d{4}),\s*(\d{2}):(\d{2})/);
  if (!match) {
    // Fallback: use UTC as approximation
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      dayOfWeek: date.getUTCDay(),
      isoDate: date.toISOString().slice(0, 10),
    };
  }

  const [, mm, dd, yyyy, hh, min] = match;
  const year = parseInt(yyyy);
  const month = parseInt(mm);
  const day = parseInt(dd);
  const hour = parseInt(hh);
  const minute = parseInt(min);

  // Reconstruct to get day of week in ET
  const etDate = new Date(`${yyyy}-${mm}-${dd}T12:00:00`);
  const dayOfWeek = etDate.getDay();

  return {
    year,
    month,
    day,
    hour,
    minute,
    dayOfWeek,
    isoDate: `${yyyy}-${mm}-${dd}`,
  };
}

/** Check if a date string (YYYY-MM-DD) is a US business day. */
export function isBusinessDay(dateStr: string): boolean {
  if (FEDERAL_HOLIDAYS.has(dateStr)) return false;
  const d = new Date(`${dateStr}T12:00:00`);
  const dow = d.getDay();
  return dow >= 1 && dow <= 5;
}

/** Get the most recent business day on or before the given date. */
export function getMostRecentBusinessDay(fromDate?: string): string {
  const et = getEasternTime();
  let d: Date;
  if (fromDate) {
    d = new Date(`${fromDate}T12:00:00`);
  } else {
    d = new Date(`${et.isoDate}T12:00:00`);
  }

  for (let i = 0; i < 10; i++) {
    const iso = d.toISOString().slice(0, 10);
    if (isBusinessDay(iso)) return iso;
    d.setDate(d.getDate() - 1);
  }

  // Fallback: return the original date
  return d.toISOString().slice(0, 10);
}

/** Get the previous business day before the given date. */
export function getPreviousBusinessDay(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() - 1);
  return getMostRecentBusinessDay(d.toISOString().slice(0, 10));
}

// ─────────────────────────────────────────────────────────────────────────────
// Feed Status Determination
// ─────────────────────────────────────────────────────────────────────────────

export interface StatusCheckInput {
  /** The publish time to check against. */
  publishTime: { hour: number; minute: number };
  /** ISO date of the most recent data we have. Null if no data. */
  lastDataDate: string | null;
  /** ISO timestamp of when we last successfully fetched. Null if never. */
  lastFetchTimestamp: string | null;
  /** Override the current time (for testing). */
  now?: Date;
}

/**
 * Determine the data feed state based on time-of-day and data freshness.
 *
 * Logic:
 * 1. If no data at all → DEMO_FALLBACK
 * 2. If today is not a business day → LAST_SNAPSHOT_ONLY (previous day's data is expected)
 * 3. If before publish time today → PRE_RELEASE (last data is from previous day, which is normal)
 * 4. If after publish time and data is from today → LIVE
 * 5. If after publish time but data is NOT from today → DELAYED (something went wrong)
 */
export function determineFeedState(input: StatusCheckInput): DataFeedState {
  const { publishTime, lastDataDate, lastFetchTimestamp, now } = input;

  if (!lastDataDate || !lastFetchTimestamp) {
    return "DEMO_FALLBACK";
  }

  const et = getEasternTime(now);
  const todayStr = et.isoDate;
  const todayIsBizDay = isBusinessDay(todayStr);
  const currentMinutes = et.hour * 60 + et.minute;
  const publishMinutes = publishTime.hour * 60 + publishTime.minute;

  // Not a business day: the most recent data should be from the last business day
  if (!todayIsBizDay) {
    const lastBizDay = getMostRecentBusinessDay(todayStr);
    if (lastDataDate === lastBizDay) {
      return "LAST_SNAPSHOT_ONLY";
    }
    // Data is older than the last business day
    return "DELAYED";
  }

  // Business day, before publish time
  if (currentMinutes < publishMinutes) {
    return "PRE_RELEASE";
  }

  // Business day, after publish time
  if (lastDataDate === todayStr) {
    return "LIVE";
  }

  // After publish time but we don't have today's data
  return "DELAYED";
}

/**
 * Calculate minutes until the next expected data release.
 * Returns null if the data has already been released today or it's not a business day.
 */
export function minutesToNextRelease(
  publishTime: { hour: number; minute: number },
  now?: Date
): number | null {
  const et = getEasternTime(now);

  if (!isBusinessDay(et.isoDate)) return null;

  const currentMinutes = et.hour * 60 + et.minute;
  const publishMinutes = publishTime.hour * 60 + publishTime.minute;

  if (currentMinutes >= publishMinutes) return null;

  return publishMinutes - currentMinutes;
}

/**
 * Build a complete DataFeedStatus object.
 */
export function buildFeedStatus(input: {
  publishTime: { hour: number; minute: number };
  lastDataDate: string | null;
  lastFetchTimestamp: string | null;
  sourceName: string;
  now?: Date;
}): DataFeedStatus {
  const { publishTime, lastDataDate, lastFetchTimestamp, sourceName, now } = input;

  const state = determineFeedState({
    publishTime,
    lastDataDate,
    lastFetchTimestamp,
    now,
  });

  const et = getEasternTime(now);
  const minsToRelease = minutesToNextRelease(publishTime, now);
  const isCurrentDay = lastDataDate === et.isoDate;

  const messages: Record<DataFeedState, string> = {
    LIVE: `${sourceName} data is current (${lastDataDate}).`,
    PRE_RELEASE: minsToRelease
      ? `Today's ${sourceName} data expected in ~${minsToRelease} minutes. Showing previous day.`
      : `Awaiting today's ${sourceName} data release. Showing previous day.`,
    DELAYED: `${sourceName} data is from ${lastDataDate ?? "unknown"}. Today's release may be delayed.`,
    LAST_SNAPSHOT_ONLY: `Markets closed. Showing most recent ${sourceName} data (${lastDataDate}).`,
    DEMO_FALLBACK: `No live ${sourceName} data available. Using demonstration data.`,
    ERROR: `Failed to fetch ${sourceName} data.`,
  };

  return {
    state,
    fetchedAt: lastFetchTimestamp ?? new Date().toISOString(),
    asOfDate: lastDataDate ?? et.isoDate,
    message: messages[state],
    isCurrentDay,
    minutesToNextRelease: minsToRelease,
  };
}
