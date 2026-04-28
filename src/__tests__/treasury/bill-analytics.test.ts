import { describe, it, expect } from "vitest";
import {
  bankDiscountYield,
  bondEquivalentYield,
  moneyMarketYield,
  computeBillYields,
  priceFromBankDiscount,
  enrichBillYields,
} from "@/lib/providers/treasury/bill-analytics";
import type { TreasurySecurity } from "@/lib/providers/treasury/types";

// ─────────────────────────────────────────────────────────────────────────────
// Known values from CFA / Treasury conventions
// Example: 91-day T-bill priced at $99.50 per $100 face
// ─────────────────────────────────────────────────────────────────────────────

const PRICE_91DAY = 99.50;
const DAYS_91 = 91;

describe("bankDiscountYield", () => {
  it("computes BDY for a 91-day bill at $99.50", () => {
    // d = [(100 - 99.50) / 100] × (360 / 91)
    //   = 0.005 × 3.956044 = 0.019780
    const bdy = bankDiscountYield(PRICE_91DAY, DAYS_91);
    expect(bdy).toBeCloseTo(0.01978, 4);
  });

  it("returns higher yield for lower price", () => {
    const bdy1 = bankDiscountYield(99.0, 91);
    const bdy2 = bankDiscountYield(99.5, 91);
    expect(bdy1).toBeGreaterThan(bdy2);
  });

  it("returns zero for par price", () => {
    expect(bankDiscountYield(100, 91)).toBeCloseTo(0, 10);
  });

  it("throws on non-positive days", () => {
    expect(() => bankDiscountYield(99.5, 0)).toThrow();
    expect(() => bankDiscountYield(99.5, -1)).toThrow();
  });

  it("throws on non-positive price", () => {
    expect(() => bankDiscountYield(0, 91)).toThrow();
    expect(() => bankDiscountYield(-1, 91)).toThrow();
  });
});

describe("bondEquivalentYield", () => {
  it("computes BEY for a 91-day bill (short formula)", () => {
    // BEY = [(100 - 99.50) / 99.50] × (365 / 91)
    //     = 0.005025... × 4.01099 = 0.020155...
    const bey = bondEquivalentYield(PRICE_91DAY, DAYS_91);
    expect(bey).toBeCloseTo(0.02016, 4);
  });

  it("BEY > BDY for the same bill (always true for T-bills)", () => {
    const bdy = bankDiscountYield(PRICE_91DAY, DAYS_91);
    const bey = bondEquivalentYield(PRICE_91DAY, DAYS_91);
    expect(bey).toBeGreaterThan(bdy);
  });

  it("uses quadratic formula for bills > 182 days", () => {
    // 364-day bill at $95.00
    const bey = bondEquivalentYield(95.0, 364);
    expect(bey).toBeGreaterThan(0);
    expect(bey).toBeLessThan(0.10); // Sanity check
  });

  it("short and long formulas agree near 182-day boundary", () => {
    const price = 99.0;
    const bey180 = bondEquivalentYield(price, 180);
    const bey185 = bondEquivalentYield(price, 185);
    // Should be close (within 50 bps)
    expect(Math.abs(bey180 - bey185)).toBeLessThan(0.005);
  });
});

describe("moneyMarketYield", () => {
  it("computes MMY for a 91-day bill at $99.50", () => {
    // MMY = [(100 - 99.50) / 99.50] × (360 / 91)
    //     = 0.005025... × 3.956044 = 0.019879...
    const mmy = moneyMarketYield(PRICE_91DAY, DAYS_91);
    expect(mmy).toBeCloseTo(0.01988, 4);
  });

  it("MMY relationship: BDY < MMY < BEY", () => {
    const bdy = bankDiscountYield(PRICE_91DAY, DAYS_91);
    const mmy = moneyMarketYield(PRICE_91DAY, DAYS_91);
    const bey = bondEquivalentYield(PRICE_91DAY, DAYS_91);
    expect(mmy).toBeGreaterThan(bdy);
    expect(mmy).toBeLessThan(bey);
  });
});

describe("computeBillYields", () => {
  it("returns all three yield measures", () => {
    const yields = computeBillYields(PRICE_91DAY, DAYS_91);
    expect(yields.bankDiscountYield).toBeCloseTo(0.01978, 4);
    expect(yields.bondEquivalentYield).toBeCloseTo(0.02016, 4);
    expect(yields.moneyMarketYield).toBeCloseTo(0.01988, 4);
    expect(yields.priceDiscount).toBeCloseTo(0.005, 6);
  });
});

describe("priceFromBankDiscount", () => {
  it("round-trips with bankDiscountYield", () => {
    const bdy = bankDiscountYield(PRICE_91DAY, DAYS_91);
    const price = priceFromBankDiscount(bdy, DAYS_91);
    expect(price).toBeCloseTo(PRICE_91DAY, 8);
  });

  it("returns par for zero discount yield", () => {
    expect(priceFromBankDiscount(0, 91)).toBeCloseTo(100, 10);
  });
});

describe("enrichBillYields", () => {
  it("enriches bill securities with yield measures", () => {
    const bill: TreasurySecurity = {
      cusip: "912797AA1",
      securityType: "Bill",
      couponRate: 0,
      maturityDate: "2025-07-10",
      issueDate: "2025-04-10",
      settlementDate: "2025-04-11",
      daysToMaturity: 91,
      yearsToMaturity: 91 / 365,
      maturityBucket: "13W",
      eodPrice: 99.5,
      buyPrice: 99.48,
      sellPrice: 99.52,
      ytm: null,
      bankDiscountYield: null,
      bondEquivalentYield: null,
      moneyMarketYield: null,
      spreadToFitted: null,
      richCheap: null,
    };

    const result = enrichBillYields([bill]);
    expect(result[0].bankDiscountYield).not.toBeNull();
    expect(result[0].bondEquivalentYield).not.toBeNull();
    expect(result[0].moneyMarketYield).not.toBeNull();
    expect(result[0].ytm).not.toBeNull();
    // YTM for bills should be BEY
    expect(result[0].ytm).toBe(result[0].bondEquivalentYield);
  });

  it("skips non-bill securities", () => {
    const note: TreasurySecurity = {
      cusip: "91282ABC1",
      securityType: "Note",
      couponRate: 0.045,
      maturityDate: "2027-04-10",
      issueDate: "2025-04-10",
      settlementDate: "2025-04-11",
      daysToMaturity: 730,
      yearsToMaturity: 2,
      maturityBucket: "2Y",
      eodPrice: 99.75,
      buyPrice: null,
      sellPrice: null,
      ytm: null,
      bankDiscountYield: null,
      bondEquivalentYield: null,
      moneyMarketYield: null,
      spreadToFitted: null,
      richCheap: null,
    };

    enrichBillYields([note]);
    expect(note.bankDiscountYield).toBeNull();
  });
});
