import { describe, it, expect } from "vitest";
import {
  determineFeedState,
  minutesToNextRelease,
  buildFeedStatus,
  getEasternTime,
  isBusinessDay,
  getMostRecentBusinessDay,
  getPreviousBusinessDay,
  PUBLISH_TIMES,
} from "@/lib/providers/treasury/status-engine";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers: create Date objects at specific ET-equivalent times
// We use UTC dates and the functions handle timezone conversion.
// For testing, we pass `now` overrides.
// ─────────────────────────────────────────────────────────────────────────────

describe("isBusinessDay", () => {
  it("weekdays are business days", () => {
    // 2025-04-07 is a Monday
    expect(isBusinessDay("2025-04-07")).toBe(true);
    expect(isBusinessDay("2025-04-08")).toBe(true);
    expect(isBusinessDay("2025-04-09")).toBe(true);
    expect(isBusinessDay("2025-04-10")).toBe(true);
    expect(isBusinessDay("2025-04-11")).toBe(true);
  });

  it("weekends are not business days", () => {
    // 2025-04-12 is Saturday, 2025-04-13 is Sunday
    expect(isBusinessDay("2025-04-12")).toBe(false);
    expect(isBusinessDay("2025-04-13")).toBe(false);
  });

  it("federal holidays are not business days", () => {
    // MLK Day 2025
    expect(isBusinessDay("2025-01-20")).toBe(false);
    // Christmas 2025
    expect(isBusinessDay("2025-12-25")).toBe(false);
  });
});

describe("getMostRecentBusinessDay", () => {
  it("returns the same day if it is a business day", () => {
    expect(getMostRecentBusinessDay("2025-04-09")).toBe("2025-04-09");
  });

  it("returns Friday for a Saturday", () => {
    expect(getMostRecentBusinessDay("2025-04-12")).toBe("2025-04-11");
  });

  it("returns Friday for a Sunday", () => {
    expect(getMostRecentBusinessDay("2025-04-13")).toBe("2025-04-11");
  });
});

describe("getPreviousBusinessDay", () => {
  it("returns the day before for consecutive business days", () => {
    expect(getPreviousBusinessDay("2025-04-09")).toBe("2025-04-08");
  });

  it("returns Friday for Monday", () => {
    expect(getPreviousBusinessDay("2025-04-07")).toBe("2025-04-04");
  });
});

describe("determineFeedState", () => {
  const publishTime = PUBLISH_TIMES.FRED_DAILY; // 16:00 ET

  it("returns DEMO_FALLBACK when no data exists", () => {
    const state = determineFeedState({
      publishTime,
      lastDataDate: null,
      lastFetchTimestamp: null,
    });
    expect(state).toBe("DEMO_FALLBACK");
  });

  it("returns DEMO_FALLBACK when lastFetchTimestamp is null", () => {
    const state = determineFeedState({
      publishTime,
      lastDataDate: "2025-04-09",
      lastFetchTimestamp: null,
    });
    expect(state).toBe("DEMO_FALLBACK");
  });
});

describe("minutesToNextRelease", () => {
  it("returns null on a weekend", () => {
    // Create a Saturday in UTC that maps to Saturday ET
    const saturday = new Date("2025-04-12T18:00:00Z"); // Saturday 2PM ET
    const result = minutesToNextRelease(PUBLISH_TIMES.FRED_DAILY, saturday);
    expect(result).toBeNull();
  });

  it("returns null on a federal holiday", () => {
    // MLK Day 2025 (Jan 20)
    const holiday = new Date("2025-01-20T18:00:00Z");
    const result = minutesToNextRelease(PUBLISH_TIMES.FRED_DAILY, holiday);
    expect(result).toBeNull();
  });
});

describe("buildFeedStatus", () => {
  it("produces a complete status object", () => {
    const status = buildFeedStatus({
      publishTime: PUBLISH_TIMES.FRED_DAILY,
      lastDataDate: "2025-04-09",
      lastFetchTimestamp: "2025-04-09T20:30:00Z",
      sourceName: "FRED Treasury Yields",
    });

    expect(status.state).toBeDefined();
    expect(status.fetchedAt).toBe("2025-04-09T20:30:00Z");
    expect(status.asOfDate).toBe("2025-04-09");
    expect(typeof status.message).toBe("string");
    expect(status.message.length).toBeGreaterThan(0);
    expect(typeof status.isCurrentDay).toBe("boolean");
  });

  it("returns DEMO_FALLBACK message when no data", () => {
    const status = buildFeedStatus({
      publishTime: PUBLISH_TIMES.FRED_DAILY,
      lastDataDate: null,
      lastFetchTimestamp: null,
      sourceName: "Test",
    });

    expect(status.state).toBe("DEMO_FALLBACK");
    expect(status.message).toContain("demonstration data");
  });
});

describe("getEasternTime", () => {
  it("returns a valid date structure", () => {
    const et = getEasternTime();
    expect(et.year).toBeGreaterThan(2020);
    expect(et.month).toBeGreaterThanOrEqual(1);
    expect(et.month).toBeLessThanOrEqual(12);
    expect(et.day).toBeGreaterThanOrEqual(1);
    expect(et.day).toBeLessThanOrEqual(31);
    expect(et.hour).toBeGreaterThanOrEqual(0);
    expect(et.hour).toBeLessThanOrEqual(23);
    expect(et.dayOfWeek).toBeGreaterThanOrEqual(0);
    expect(et.dayOfWeek).toBeLessThanOrEqual(6);
  });

  it("returns ISO date string in correct format", () => {
    const et = getEasternTime();
    expect(et.isoDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
