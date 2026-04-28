/**
 * Discounted Cash Flow (DCF) valuation model.
 *
 * Pipeline:
 *  1. WACC = (E/V)×kₑ + (D/V)×kd×(1−τ)
 *  2. Project FCF for each forecast year
 *     FCF = NOPAT + D&A − ΔWorkingCapital − CapEx
 *     NOPAT = EBIT × (1 − τ)
 *  3. Terminal value:
 *     a) Perpetuity Growth (Gordon Growth): TV = FCF_n × (1+g) / (WACC − g)
 *     b) Exit Multiple:                     TV = EBITDA_n × multiple
 *  4. Enterprise Value = PV(FCFs) + PV(TV)
 *  5. Equity Value = EV − Net Debt
 *  6. Implied share price = Equity Value / Shares Outstanding
 *  7. Sensitivity matrix: implied share price across WACC × growth-rate (or exit-multiple) grid
 */

import type {
  DCFInput,
  DCFResult,
  FCFProjection,
  SensitivityMatrix,
  TerminalValueInput,
  TerminalValueResult,
  WACCInput,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// WACC
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute the Weighted Average Cost of Capital.
 *
 *   WACC = (E / (E+D)) × kₑ  +  (D / (E+D)) × kd × (1 − τ)
 */
export function computeWACC(input: WACCInput): number {
  const { equityValue, debtValue, costOfEquity, costOfDebt, taxRate } = input;
  const totalValue = equityValue + debtValue;
  if (totalValue <= 0) throw new Error("Total capital (equity + debt) must be positive");
  if (taxRate < 0 || taxRate > 1) throw new Error("taxRate must be between 0 and 1");

  const wE = equityValue / totalValue;
  const wD = debtValue / totalValue;

  return wE * costOfEquity + wD * costOfDebt * (1 - taxRate);
}

// ─────────────────────────────────────────────────────────────────────────────
// FCF Projection
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Project free cash flows for each forecast year.
 *
 * FCF = EBIT × (1 − τ) + D&A − ΔWorking Capital − CapEx
 *     = NOPAT + D&A − ΔNWC − CapEx
 */
export function projectFCFs(
  baseRevenue: number,
  revenueGrowthRates: number[],
  ebitdaMargins: number[],
  daPercentOfRevenue: number[],
  capexPercentOfRevenue: number[],
  nwcPercentOfRevenue: number[],
  taxRate: number,
  wacc: number
): FCFProjection[] {
  const n = revenueGrowthRates.length;
  if (
    ebitdaMargins.length !== n ||
    daPercentOfRevenue.length !== n ||
    capexPercentOfRevenue.length !== n ||
    nwcPercentOfRevenue.length !== n
  ) {
    throw new Error("All per-year arrays must have the same length as revenueGrowthRates");
  }
  if (taxRate < 0 || taxRate > 1) throw new Error("taxRate must be between 0 and 1");
  if (wacc <= 0) throw new Error("WACC must be positive");

  const projections: FCFProjection[] = [];
  let prevRevenue = baseRevenue;
  let prevNWCAmount = 0; // track NWC level for delta computation

  for (let i = 0; i < n; i++) {
    const year = i + 1;
    const revenue = prevRevenue * (1 + revenueGrowthRates[i]);
    const ebitda = revenue * ebitdaMargins[i];
    const da = revenue * daPercentOfRevenue[i];
    const ebit = ebitda - da;
    const nopat = ebit * (1 - taxRate);
    const capex = revenue * capexPercentOfRevenue[i];
    const nwcAmount = revenue * nwcPercentOfRevenue[i];
    const deltaWorkingCapital = nwcAmount - prevNWCAmount;

    const freeCashFlow = nopat + da - deltaWorkingCapital - capex;

    // Discount factor to PV at year 0
    const discountFactor = Math.pow(1 + wacc, -year);
    const presentValue = freeCashFlow * discountFactor;

    projections.push({
      year,
      revenue,
      ebitda,
      ebit,
      nopat,
      capex,
      deltaWorkingCapital,
      da,
      freeCashFlow,
      discountFactor,
      presentValue,
    });

    prevRevenue = revenue;
    prevNWCAmount = nwcAmount;
  }

  return projections;
}

// ─────────────────────────────────────────────────────────────────────────────
// Terminal Value
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute terminal value using perpetuity growth and / or exit multiple.
 *
 * Perpetuity Growth (Gordon Growth Model):
 *   TV = FCF_n × (1 + g) / (WACC − g)
 *
 * Exit Multiple:
 *   TV = EBITDA_n × EV/EBITDA_multiple
 */
export function computeTerminalValue(input: TerminalValueInput): TerminalValueResult {
  const { finalFCF, wacc, terminalGrowthRate, exitMultiple, terminalEBITDA } = input;

  let perpetuityGrowthTV: number | null = null;
  let exitMultipleTV: number | null = null;

  if (terminalGrowthRate !== undefined) {
    const spread = wacc - terminalGrowthRate;
    if (Math.abs(spread) < 1e-9) {
      throw new Error(
        "WACC and terminal growth rate are equal — perpetuity TV is undefined"
      );
    }
    if (spread <= 0) {
      throw new Error(
        "WACC must be greater than the terminal growth rate for the Gordon Growth model"
      );
    }
    perpetuityGrowthTV = (finalFCF * (1 + terminalGrowthRate)) / spread;
  }

  if (exitMultiple !== undefined && terminalEBITDA !== undefined) {
    exitMultipleTV = terminalEBITDA * exitMultiple;
  }

  return { perpetuityGrowthTV, exitMultipleTV };
}

// ─────────────────────────────────────────────────────────────────────────────
// Sensitivity matrix
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generate a sensitivity matrix of implied share prices across a WACC × growth-rate grid.
 *
 * @param baseInput        - Full DCF input (used for projection and NetDebt/shares).
 * @param waccValues       - Array of WACC values to test (e.g. [0.07, 0.08, 0.09, 0.10, 0.11]).
 * @param colValues        - Array of terminal growth rates (or exit multiples if useExitMultiple).
 * @param useExitMultiple  - If true, colValues are exit multiples; otherwise growth rates.
 */
function buildSensitivityMatrix(
  baseInput: DCFInput,
  waccValues: number[],
  colValues: number[],
  useExitMultiple: boolean
): SensitivityMatrix {
  const rowLabel = "WACC";
  const colLabel = useExitMultiple ? "Exit Multiple" : "Terminal Growth Rate";

  const values: number[][] = waccValues.map((w) => {
    const waccInput: WACCInput = {
      ...baseInput.wacc,
    };
    // Override the implied WACC by adjusting E/V weight trick — simpler to directly override
    const totalCapital = waccInput.equityValue + waccInput.debtValue;
    // We hold capital structure fixed and just vary the effective WACC directly.
    // To hit exactly w, scale costOfEquity:
    const wD = waccInput.debtValue / totalCapital;
    const wE = waccInput.equityValue / totalCapital;
    const adjustedKe =
      wE === 0
        ? waccInput.costOfEquity
        : (w - wD * waccInput.costOfDebt * (1 - baseInput.taxRate)) / wE;

    const effectiveWACC = w;

    return colValues.map((cv) => {
      try {
        const projs = projectFCFs(
          baseInput.baseRevenue,
          baseInput.revenueGrowthRates,
          baseInput.ebitdaMargins,
          baseInput.daPercentOfRevenue,
          baseInput.capexPercentOfRevenue,
          baseInput.nwcPercentOfRevenue,
          baseInput.taxRate,
          effectiveWACC
        );

        const pvFCFs = projs.reduce((s, p) => s + p.presentValue, 0);
        const n = projs.length;
        const lastProj = projs[n - 1];
        const finalFCF = lastProj.freeCashFlow;
        const finalEBITDA = lastProj.ebitda;
        const lastDF = lastProj.discountFactor;

        let tv: number | null = null;
        if (useExitMultiple) {
          tv = finalEBITDA * cv;
        } else {
          const spread = effectiveWACC - cv;
          if (spread <= 0) return NaN;
          tv = (finalFCF * (1 + cv)) / spread;
        }

        const pvTV = tv * lastDF;
        const ev = pvFCFs + pvTV;
        const equity = ev - baseInput.netDebt;
        const shares = baseInput.sharesOutstanding ?? 1;
        return equity / shares;
      } catch {
        return NaN;
      }
    });
  });

  return { rowLabel, colLabel, rowValues: waccValues, colValues, values };
}

// ─────────────────────────────────────────────────────────────────────────────
// Full DCF model
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Run a full DCF valuation.
 *
 * Returns both perpetuity-growth and exit-multiple valuations (where
 * applicable), plus a sensitivity matrix.
 */
export function runDCF(input: DCFInput): DCFResult {
  const {
    wacc: waccInput,
    baseRevenue,
    revenueGrowthRates,
    ebitdaMargins,
    daPercentOfRevenue,
    capexPercentOfRevenue,
    nwcPercentOfRevenue,
    taxRate,
    terminalGrowthRate,
    exitMultiple,
    netDebt,
    sharesOutstanding,
  } = input;

  const wacc = computeWACC(waccInput);
  const n = revenueGrowthRates.length;

  const projections = projectFCFs(
    baseRevenue,
    revenueGrowthRates,
    ebitdaMargins,
    daPercentOfRevenue,
    capexPercentOfRevenue,
    nwcPercentOfRevenue,
    taxRate,
    wacc
  );

  const pvOfFCFs = projections.reduce((sum, p) => sum + p.presentValue, 0);

  const lastProj = projections[n - 1];
  const finalFCF = lastProj.freeCashFlow;
  const finalEBITDA = lastProj.ebitda;
  const lastDiscountFactor = lastProj.discountFactor;

  const terminalValue = computeTerminalValue({
    finalFCF,
    wacc,
    terminalGrowthRate,
    exitMultiple,
    terminalEBITDA: finalEBITDA,
  });

  const pvTerminalValuePerpetuity =
    terminalValue.perpetuityGrowthTV !== null
      ? terminalValue.perpetuityGrowthTV * lastDiscountFactor
      : null;

  const pvTerminalValueExitMultiple =
    terminalValue.exitMultipleTV !== null
      ? terminalValue.exitMultipleTV * lastDiscountFactor
      : null;

  const enterpriseValuePerpetuity =
    pvTerminalValuePerpetuity !== null ? pvOfFCFs + pvTerminalValuePerpetuity : null;

  const enterpriseValueExitMultiple =
    pvTerminalValueExitMultiple !== null ? pvOfFCFs + pvTerminalValueExitMultiple : null;

  const equityValuePerpetuity =
    enterpriseValuePerpetuity !== null ? enterpriseValuePerpetuity - netDebt : null;

  const equityValueExitMultiple =
    enterpriseValueExitMultiple !== null ? enterpriseValueExitMultiple - netDebt : null;

  const shares = sharesOutstanding ?? null;

  const impliedSharePricePerpetuity =
    equityValuePerpetuity !== null && shares !== null
      ? equityValuePerpetuity / shares
      : null;

  const impliedSharePriceExitMultiple =
    equityValueExitMultiple !== null && shares !== null
      ? equityValueExitMultiple / shares
      : null;

  // Sensitivity matrix: WACC ± 200 bps in 50 bps steps, growth rate ± 1% in 0.5% steps
  const waccRange = [
    wacc - 0.02,
    wacc - 0.01,
    wacc - 0.005,
    wacc,
    wacc + 0.005,
    wacc + 0.01,
    wacc + 0.02,
  ].filter((w) => w > 0);

  const useExitMultiple = exitMultiple !== undefined;
  const colRange = useExitMultiple
    ? [
        (exitMultiple ?? 8) - 4,
        (exitMultiple ?? 8) - 2,
        (exitMultiple ?? 8) - 1,
        exitMultiple ?? 8,
        (exitMultiple ?? 8) + 1,
        (exitMultiple ?? 8) + 2,
        (exitMultiple ?? 8) + 4,
      ].filter((v) => v > 0)
    : [
        terminalGrowthRate - 0.02,
        terminalGrowthRate - 0.01,
        terminalGrowthRate - 0.005,
        terminalGrowthRate,
        terminalGrowthRate + 0.005,
        terminalGrowthRate + 0.01,
        terminalGrowthRate + 0.02,
      ].filter((g) => g < wacc);

  const sensitivityMatrix = buildSensitivityMatrix(input, waccRange, colRange, useExitMultiple);

  return {
    wacc,
    projections,
    pvOfFCFs,
    terminalValue,
    pvTerminalValuePerpetuity,
    pvTerminalValueExitMultiple,
    enterpriseValuePerpetuity,
    enterpriseValueExitMultiple,
    equityValuePerpetuity,
    equityValueExitMultiple,
    impliedSharePricePerpetuity,
    impliedSharePriceExitMultiple,
    sensitivityMatrix,
  };
}
