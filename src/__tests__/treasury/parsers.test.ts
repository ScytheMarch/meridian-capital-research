import { describe, it, expect } from "vitest";
import {
  parseFedInvestCSV,
  normalizeFedInvestRows,
  validateSecurities,
} from "@/lib/providers/treasury/parsers/fed-invest";
import {
  parseTreasuryGovCSV,
  computeCurveSlopes,
} from "@/lib/providers/treasury/parsers/fred";
import { interpolateYield, computeRelativeValue } from "@/lib/providers/treasury/relative-value";
import type { YieldCurvePoint, TreasurySecurity } from "@/lib/providers/treasury/types";

// ─────────────────────────────────────────────────────────────────────────────
// FedInvest CSV Parser
// ─────────────────────────────────────────────────────────────────────────────

const SAMPLE_FED_INVEST_CSV = `CUSIP,SECURITY TYPE,RATE,MATURITY DATE,CALL DATE,BUY,SELL,END OF DAY
912797AA1,BILL,0.000,07/10/2025,,99.4800,99.5200,99.5000
912828XX5,NOTE,4.500,04/15/2027,,99.8750,99.9375,99.9062
912810TT5,BOND,4.750,11/15/2053,,98.2500,98.3125,98.2812
`;

describe("parseFedInvestCSV", () => {
  it("parses valid CSV with header row", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    expect(rows).toHaveLength(3);
  });

  it("extracts CUSIP correctly", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    expect(rows[0].cusip).toBe("912797AA1");
    expect(rows[1].cusip).toBe("912828XX5");
    expect(rows[2].cusip).toBe("912810TT5");
  });

  it("extracts security types", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    expect(rows[0].securityType).toBe("BILL");
    expect(rows[1].securityType).toBe("NOTE");
    expect(rows[2].securityType).toBe("BOND");
  });

  it("extracts prices as strings", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    expect(rows[0].endOfDayPrice).toBe("99.5000");
    expect(rows[0].buyPrice).toBe("99.4800");
    expect(rows[0].sellPrice).toBe("99.5200");
  });

  it("handles empty CSV", () => {
    expect(parseFedInvestCSV("")).toHaveLength(0);
  });

  it("handles header-only CSV", () => {
    expect(parseFedInvestCSV("CUSIP,SECURITY TYPE,RATE,MATURITY DATE,CALL DATE,BUY,SELL,END OF DAY\n")).toHaveLength(0);
  });

  it("skips rows with invalid CUSIP length", () => {
    const csv = "SHORT,BILL,0.000,07/10/2025,,99.48,99.52,99.50\n";
    expect(parseFedInvestCSV(csv)).toHaveLength(0);
  });

  it("skips rows with too few columns", () => {
    const csv = "912797AA1,BILL,0.000\n";
    expect(parseFedInvestCSV(csv)).toHaveLength(0);
  });
});

describe("normalizeFedInvestRows", () => {
  it("normalizes parsed rows into TreasurySecurity records", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    const securities = normalizeFedInvestRows(rows, "2025-04-11");
    expect(securities.length).toBe(3);
  });

  it("maps security types correctly", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    const securities = normalizeFedInvestRows(rows, "2025-04-11");
    expect(securities[0].securityType).toBe("Bill");
    expect(securities[1].securityType).toBe("Note");
    expect(securities[2].securityType).toBe("Bond");
  });

  it("converts maturity dates to ISO format", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    const securities = normalizeFedInvestRows(rows, "2025-04-11");
    expect(securities[0].maturityDate).toBe("2025-07-10");
    expect(securities[1].maturityDate).toBe("2027-04-15");
  });

  it("computes days to maturity", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    const securities = normalizeFedInvestRows(rows, "2025-04-11");
    // Bill: 2025-04-11 to 2025-07-10 = 90 days
    expect(securities[0].daysToMaturity).toBe(90);
  });

  it("assigns maturity buckets", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    const securities = normalizeFedInvestRows(rows, "2025-04-11");
    expect(securities[0].maturityBucket).toBe("13W"); // ~90 day bill
  });

  it("parses prices as numbers", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    const securities = normalizeFedInvestRows(rows, "2025-04-11");
    expect(securities[0].eodPrice).toBe(99.5);
    expect(securities[0].buyPrice).toBe(99.48);
    expect(securities[0].sellPrice).toBe(99.52);
  });

  it("filters out expired securities", () => {
    // Settlement date after maturity
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    const securities = normalizeFedInvestRows(rows, "2055-01-01");
    expect(securities).toHaveLength(0);
  });
});

describe("validateSecurities", () => {
  it("reports empty array", () => {
    const issues = validateSecurities([]);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0]).toContain("No securities");
  });

  it("reports suspiciously low count", () => {
    const rows = parseFedInvestCSV(SAMPLE_FED_INVEST_CSV);
    const securities = normalizeFedInvestRows(rows, "2025-04-11");
    const issues = validateSecurities(securities);
    expect(issues.some((i) => i.includes("expected 300+"))).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Treasury.gov CSV Parser
// ─────────────────────────────────────────────────────────────────────────────

const SAMPLE_TREASURY_GOV_CSV = `Date,1 Mo,2 Mo,3 Mo,4 Mo,6 Mo,1 Yr,2 Yr,3 Yr,5 Yr,7 Yr,10 Yr,20 Yr,30 Yr
04/09/2025,5.25,5.30,5.35,5.28,5.20,4.90,4.45,4.25,4.15,4.25,4.40,4.75,4.60
04/08/2025,5.23,5.28,5.32,5.25,5.18,4.92,4.48,4.27,4.18,4.27,4.42,4.78,4.62
`;

describe("parseTreasuryGovCSV", () => {
  it("parses CSV with header row", () => {
    const result = parseTreasuryGovCSV(SAMPLE_TREASURY_GOV_CSV);
    expect(result.length).toBe(2);
  });

  it("converts dates to ISO format", () => {
    const result = parseTreasuryGovCSV(SAMPLE_TREASURY_GOV_CSV);
    expect(result[0].date).toBe("2025-04-09");
    expect(result[1].date).toBe("2025-04-08");
  });

  it("sorts by date descending", () => {
    const result = parseTreasuryGovCSV(SAMPLE_TREASURY_GOV_CSV);
    expect(result[0].date).toBe("2025-04-09");
  });

  it("parses yields as decimals", () => {
    const result = parseTreasuryGovCSV(SAMPLE_TREASURY_GOV_CSV);
    // 10Y = 4.40% → 0.0440
    expect(result[0].yields.get("10Y")).toBeCloseTo(0.0440, 6);
    // 1M = 5.25% → 0.0525
    expect(result[0].yields.get("1M")).toBeCloseTo(0.0525, 6);
  });

  it("includes all standard maturities", () => {
    const result = parseTreasuryGovCSV(SAMPLE_TREASURY_GOV_CSV);
    expect(result[0].yields.size).toBe(13); // 13 tenors
    expect(result[0].yields.has("1M")).toBe(true);
    expect(result[0].yields.has("30Y")).toBe(true);
  });

  it("handles empty CSV", () => {
    expect(parseTreasuryGovCSV("")).toHaveLength(0);
    expect(parseTreasuryGovCSV("Date,1 Mo\n")).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Curve Slopes
// ─────────────────────────────────────────────────────────────────────────────

describe("computeCurveSlopes", () => {
  const points: YieldCurvePoint[] = [
    { label: "3M",  maturityYears: 0.25, yield: 0.0535, previousYield: null, change: null, changeBps: null },
    { label: "2Y",  maturityYears: 2,    yield: 0.0445, previousYield: null, change: null, changeBps: null },
    { label: "5Y",  maturityYears: 5,    yield: 0.0415, previousYield: null, change: null, changeBps: null },
    { label: "10Y", maturityYears: 10,   yield: 0.0440, previousYield: null, change: null, changeBps: null },
    { label: "30Y", maturityYears: 30,   yield: 0.0460, previousYield: null, change: null, changeBps: null },
  ];

  it("computes 2s10s spread", () => {
    const slopes = computeCurveSlopes(points);
    // 10Y - 2Y = 0.0440 - 0.0445 = -0.0005 = -5 bps
    expect(slopes.spread2s10s).toBe(-5);
  });

  it("computes 3m10y spread", () => {
    const slopes = computeCurveSlopes(points);
    // 10Y - 3M = 0.0440 - 0.0535 = -0.0095 = -95 bps
    expect(slopes.spread3m10y).toBe(-95);
  });

  it("computes butterfly", () => {
    const slopes = computeCurveSlopes(points);
    // 2 × 10Y − 2Y − 30Y = 2(0.0440) - 0.0445 - 0.0460 = 0.0880 - 0.0905 = -0.0025 = -25 bps
    expect(slopes.butterfly2s10s30s).toBe(-25);
  });

  it("returns null for missing tenors", () => {
    const sparse: YieldCurvePoint[] = [
      { label: "10Y", maturityYears: 10, yield: 0.04, previousYield: null, change: null, changeBps: null },
    ];
    const slopes = computeCurveSlopes(sparse);
    expect(slopes.spread2s10s).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Interpolation & Relative Value
// ─────────────────────────────────────────────────────────────────────────────

describe("interpolateYield", () => {
  const curve: YieldCurvePoint[] = [
    { label: "2Y",  maturityYears: 2,  yield: 0.04, previousYield: null, change: null, changeBps: null },
    { label: "5Y",  maturityYears: 5,  yield: 0.042, previousYield: null, change: null, changeBps: null },
    { label: "10Y", maturityYears: 10, yield: 0.045, previousYield: null, change: null, changeBps: null },
  ];

  it("returns exact yield at a known point", () => {
    const y = interpolateYield(5, curve);
    expect(y).toBeCloseTo(0.042, 8);
  });

  it("interpolates between points", () => {
    const y = interpolateYield(7, curve);
    expect(y).not.toBeNull();
    expect(y!).toBeGreaterThan(0.042);
    expect(y!).toBeLessThan(0.045);
  });

  it("flat extrapolates beyond curve", () => {
    const yShort = interpolateYield(0.5, curve);
    expect(yShort).toBeCloseTo(0.04, 8); // Flat extrapolation from 2Y
    const yLong = interpolateYield(40, curve);
    expect(yLong).toBeCloseTo(0.045, 8); // Flat extrapolation from 10Y
  });

  it("returns null for empty curve", () => {
    expect(interpolateYield(5, [])).toBeNull();
  });

  it("returns the single point for a 1-point curve", () => {
    const single: YieldCurvePoint[] = [
      { label: "10Y", maturityYears: 10, yield: 0.04, previousYield: null, change: null, changeBps: null },
    ];
    expect(interpolateYield(5, single)).toBeCloseTo(0.04, 8);
  });
});

describe("computeRelativeValue", () => {
  const curve: YieldCurvePoint[] = [
    { label: "1Y",  maturityYears: 1,  yield: 0.050, previousYield: null, change: null, changeBps: null },
    { label: "2Y",  maturityYears: 2,  yield: 0.045, previousYield: null, change: null, changeBps: null },
    { label: "5Y",  maturityYears: 5,  yield: 0.042, previousYield: null, change: null, changeBps: null },
    { label: "10Y", maturityYears: 10, yield: 0.044, previousYield: null, change: null, changeBps: null },
  ];

  function makeSecurity(overrides: Partial<TreasurySecurity>): TreasurySecurity {
    return {
      cusip: "912797AA1",
      securityType: "Note",
      couponRate: 0.04,
      maturityDate: "2027-04-10",
      issueDate: "2025-04-10",
      settlementDate: "2025-04-11",
      daysToMaturity: 730,
      yearsToMaturity: 2,
      maturityBucket: "2Y",
      eodPrice: 99.5,
      buyPrice: null,
      sellPrice: null,
      ytm: 0.045,
      bankDiscountYield: null,
      bondEquivalentYield: null,
      moneyMarketYield: null,
      spreadToFitted: null,
      richCheap: null,
      ...overrides,
    };
  }

  it("identifies a cheap security (yield above curve)", () => {
    // Security yields 4.60% vs fitted 4.50% at 2Y → +10 bps → cheap
    const sec = makeSecurity({ ytm: 0.046, yearsToMaturity: 2 });
    const results = computeRelativeValue([sec], curve);
    expect(results).toHaveLength(1);
    expect(results[0].richCheap).toBe("cheap");
    expect(results[0].spreadBps).toBeGreaterThan(0);
  });

  it("identifies a rich security (yield below curve)", () => {
    // Security yields 4.40% vs fitted 4.50% at 2Y → -10 bps → rich
    const sec = makeSecurity({ ytm: 0.044, yearsToMaturity: 2 });
    const results = computeRelativeValue([sec], curve);
    expect(results).toHaveLength(1);
    expect(results[0].richCheap).toBe("rich");
    expect(results[0].spreadBps).toBeLessThan(0);
  });

  it("identifies fair security within threshold", () => {
    // Security yields 4.501% vs fitted 4.50% → ~0.1 bps → fair
    const sec = makeSecurity({ ytm: 0.04501, yearsToMaturity: 2 });
    const results = computeRelativeValue([sec], curve);
    expect(results).toHaveLength(1);
    expect(results[0].richCheap).toBe("fair");
  });

  it("skips securities without YTM", () => {
    const sec = makeSecurity({ ytm: null });
    const results = computeRelativeValue([sec], curve);
    expect(results).toHaveLength(0);
  });

  it("sorts by absolute spread descending", () => {
    const secs = [
      makeSecurity({ cusip: "A", ytm: 0.046, yearsToMaturity: 2 }),  // +10 bps
      makeSecurity({ cusip: "B", ytm: 0.043, yearsToMaturity: 2 }),  // -20 bps
      makeSecurity({ cusip: "C", ytm: 0.0451, yearsToMaturity: 2 }), // +1 bps
    ];
    const results = computeRelativeValue(secs, curve);
    expect(results[0].cusip).toBe("B"); // Largest abs spread
  });
});
