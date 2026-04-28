import { describe, it, expect } from 'vitest';
import {
  computeWACC,
  projectFCFs,
  computeTerminalValue,
  runDCF,
} from '@/lib/finance/dcf';
import type { DCFInput, WACCInput, TerminalValueInput } from '@/lib/finance/types';

// ─── Shared test fixtures ───────────────────────────────────────────────────

const waccInput: WACCInput = {
  equityValue: 800,
  debtValue: 200,
  costOfEquity: 0.10,
  costOfDebt: 0.05,
  taxRate: 0.25,
};

const baseDCFInput: DCFInput = {
  wacc: waccInput,
  baseRevenue: 1000,
  revenueGrowthRates: [0.10, 0.08, 0.07, 0.06, 0.05],
  ebitdaMargins: [0.20, 0.21, 0.22, 0.22, 0.22],
  daPercentOfRevenue: [0.05, 0.05, 0.05, 0.05, 0.05],
  capexPercentOfRevenue: [0.06, 0.06, 0.06, 0.06, 0.06],
  nwcPercentOfRevenue: [0.08, 0.08, 0.08, 0.08, 0.08],
  taxRate: 0.25,
  terminalGrowthRate: 0.025,
  netDebt: 100,
  sharesOutstanding: 100,
};

// ─── computeWACC ─────────────────────────────────────────────────────────────

describe('computeWACC', () => {
  it('returns the weighted average of cost of equity and after-tax cost of debt', () => {
    // WACC = (800/1000)*0.10 + (200/1000)*0.05*(1-0.25)
    //      = 0.08 + 0.00750 = 0.0875
    const wacc = computeWACC(waccInput);
    expect(wacc).toBeCloseTo(0.0875, 6);
  });

  it('WACC is between after-tax cost of debt and cost of equity', () => {
    const wacc = computeWACC(waccInput);
    const afterTaxDebt = waccInput.costOfDebt * (1 - waccInput.taxRate);
    expect(wacc).toBeGreaterThan(afterTaxDebt);
    expect(wacc).toBeLessThan(waccInput.costOfEquity);
  });

  it('equals cost of equity when there is no debt', () => {
    const noDebt: WACCInput = { ...waccInput, debtValue: 0 };
    const wacc = computeWACC(noDebt);
    expect(wacc).toBeCloseTo(waccInput.costOfEquity, 8);
  });

  it('throws when total capital is zero', () => {
    const invalid: WACCInput = { ...waccInput, equityValue: 0, debtValue: 0 };
    expect(() => computeWACC(invalid)).toThrow();
  });

  it('throws when taxRate is out of [0, 1]', () => {
    expect(() => computeWACC({ ...waccInput, taxRate: 1.5 })).toThrow();
    expect(() => computeWACC({ ...waccInput, taxRate: -0.1 })).toThrow();
  });
});

// ─── projectFCFs ─────────────────────────────────────────────────────────────

describe('projectFCFs', () => {
  const n = 5;
  const wacc = computeWACC(waccInput);

  it('returns one projection per year', () => {
    const projs = projectFCFs(
      1000,
      baseDCFInput.revenueGrowthRates,
      baseDCFInput.ebitdaMargins,
      baseDCFInput.daPercentOfRevenue,
      baseDCFInput.capexPercentOfRevenue,
      baseDCFInput.nwcPercentOfRevenue,
      0.25,
      wacc
    );
    expect(projs).toHaveLength(n);
  });

  it('revenue grows at the specified rates', () => {
    const projs = projectFCFs(
      1000,
      [0.10, 0.10],
      [0.20, 0.20],
      [0.05, 0.05],
      [0.05, 0.05],
      [0.05, 0.05],
      0.25,
      0.10
    );
    expect(projs[0].revenue).toBeCloseTo(1100, 4);
    expect(projs[1].revenue).toBeCloseTo(1210, 4);
  });

  it('EBITDA = revenue * EBITDA margin', () => {
    const projs = projectFCFs(
      1000,
      [0.10],
      [0.20],
      [0.05],
      [0.05],
      [0.05],
      0.25,
      0.10
    );
    expect(projs[0].ebitda).toBeCloseTo(projs[0].revenue * 0.20, 4);
  });

  it('EBIT = EBITDA - DA', () => {
    const projs = projectFCFs(1000, [0.10], [0.20], [0.05], [0.05], [0.05], 0.25, 0.10);
    expect(projs[0].ebit).toBeCloseTo(projs[0].ebitda - projs[0].da, 6);
  });

  it('year counter starts at 1', () => {
    const projs = projectFCFs(1000, [0.10, 0.10], [0.20, 0.20], [0.05, 0.05], [0.05, 0.05], [0.05, 0.05], 0.25, 0.10);
    expect(projs[0].year).toBe(1);
    expect(projs[1].year).toBe(2);
  });

  it('throws when all per-year arrays do not have the same length', () => {
    expect(() =>
      projectFCFs(1000, [0.10, 0.10], [0.20], [0.05, 0.05], [0.05, 0.05], [0.05, 0.05], 0.25, 0.10)
    ).toThrow();
  });

  it('throws when WACC is not positive', () => {
    expect(() =>
      projectFCFs(1000, [0.10], [0.20], [0.05], [0.05], [0.05], 0.25, 0)
    ).toThrow();
  });
});

// ─── computeTerminalValue ────────────────────────────────────────────────────

describe('computeTerminalValue', () => {
  it('perpetuity growth TV is positive when WACC > terminal growth rate', () => {
    const input: TerminalValueInput = {
      finalFCF: 100,
      wacc: 0.09,
      terminalGrowthRate: 0.025,
    };
    const result = computeTerminalValue(input);
    expect(result.perpetuityGrowthTV).not.toBeNull();
    expect(result.perpetuityGrowthTV!).toBeGreaterThan(0);
  });

  it('matches Gordon Growth formula: TV = FCF*(1+g) / (wacc - g)', () => {
    const finalFCF = 100;
    const wacc = 0.09;
    const g = 0.025;
    const result = computeTerminalValue({ finalFCF, wacc, terminalGrowthRate: g });
    const expected = (finalFCF * (1 + g)) / (wacc - g);
    expect(result.perpetuityGrowthTV).toBeCloseTo(expected, 6);
  });

  it('exit multiple TV = EBITDA * multiple', () => {
    const result = computeTerminalValue({
      finalFCF: 100,
      wacc: 0.09,
      exitMultiple: 10,
      terminalEBITDA: 200,
    });
    expect(result.exitMultipleTV).toBeCloseTo(200 * 10, 6);
  });

  it('throws when WACC <= terminal growth rate', () => {
    expect(() =>
      computeTerminalValue({ finalFCF: 100, wacc: 0.02, terminalGrowthRate: 0.03 })
    ).toThrow();
  });

  it('returns null perpetuityGrowthTV when no growth rate supplied', () => {
    const result = computeTerminalValue({ finalFCF: 100, wacc: 0.09 });
    expect(result.perpetuityGrowthTV).toBeNull();
  });
});

// ─── runDCF ──────────────────────────────────────────────────────────────────

describe('runDCF', () => {
  it('enterprise value is positive for reasonable inputs', () => {
    const result = runDCF(baseDCFInput);
    expect(result.enterpriseValuePerpetuity).not.toBeNull();
    expect(result.enterpriseValuePerpetuity!).toBeGreaterThan(0);
  });

  it('implied share price is positive', () => {
    const result = runDCF(baseDCFInput);
    expect(result.impliedSharePricePerpetuity).not.toBeNull();
    expect(result.impliedSharePricePerpetuity!).toBeGreaterThan(0);
  });

  it('projections length equals number of forecast years', () => {
    const result = runDCF(baseDCFInput);
    expect(result.projections).toHaveLength(baseDCFInput.revenueGrowthRates.length);
  });

  it('higher terminal growth rate leads to higher valuation', () => {
    const lowGrowth = runDCF({ ...baseDCFInput, terminalGrowthRate: 0.01 });
    const highGrowth = runDCF({ ...baseDCFInput, terminalGrowthRate: 0.03 });
    expect(highGrowth.enterpriseValuePerpetuity!).toBeGreaterThan(
      lowGrowth.enterpriseValuePerpetuity!
    );
  });

  it('sensitivity matrix has correct row and column count', () => {
    const result = runDCF(baseDCFInput);
    const sm = result.sensitivityMatrix;
    expect(sm.rowValues.length).toBeGreaterThan(0);
    expect(sm.colValues.length).toBeGreaterThan(0);
    expect(sm.values).toHaveLength(sm.rowValues.length);
    sm.values.forEach((row) => {
      expect(row).toHaveLength(sm.colValues.length);
    });
  });

  it('WACC stored in result matches computeWACC', () => {
    const result = runDCF(baseDCFInput);
    const expectedWACC = computeWACC(baseDCFInput.wacc);
    expect(result.wacc).toBeCloseTo(expectedWACC, 8);
  });

  it('pvOfFCFs equals sum of individual present values', () => {
    const result = runDCF(baseDCFInput);
    const sumPV = result.projections.reduce((s, p) => s + p.presentValue, 0);
    expect(result.pvOfFCFs).toBeCloseTo(sumPV, 6);
  });

  it('equity value = enterprise value - net debt', () => {
    const result = runDCF(baseDCFInput);
    const ev = result.enterpriseValuePerpetuity!;
    const eq = result.equityValuePerpetuity!;
    expect(eq).toBeCloseTo(ev - baseDCFInput.netDebt, 4);
  });

  it('implied share price = equity value / shares outstanding', () => {
    const result = runDCF(baseDCFInput);
    const eq = result.equityValuePerpetuity!;
    const price = result.impliedSharePricePerpetuity!;
    expect(price).toBeCloseTo(eq / baseDCFInput.sharesOutstanding!, 4);
  });
});
