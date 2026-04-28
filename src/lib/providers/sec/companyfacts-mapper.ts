/**
 * SEC EDGAR `companyfacts` XBRL → domain-type mapper.
 *
 * SEC publishes all normalized XBRL facts per registrant at:
 *   https://data.sec.gov/api/xbrl/companyfacts/CIK{paddedCik}.json
 *
 * The response shape is:
 *   { cik, entityName, facts: { dei: {...}, "us-gaap": {
 *       <conceptName>: {
 *         label, description,
 *         units: { USD: [ { end, val, accn, fy, fp, form, filed }, ... ] }
 *       }, ...
 *     } } }
 *
 * Each `fy/fp/form` triple is one filing's disclosure of that concept. The
 * same end-date can appear in multiple filings (originals + amendments +
 * prior-year comparatives restated in later 10-Ks). Our algorithm per concept:
 *
 *   1. Consider only annual full-year facts  (form = "10-K", fp = "FY").
 *   2. Group by end-date.
 *   3. Within each end-date, pick the most recently filed value.
 *   4. Sort by end-date descending, keep the last N periods.
 *
 * Companies use different concept names for the same line item (e.g. revenue
 * shows up as "Revenues" for older filers and "RevenueFromContractWith…" under
 * ASC 606). We walk a prioritized list and use the first concept that yields
 * data for the requested end-date.
 *
 * This is best-effort — SEC data is self-reported and occasionally sparse,
 * particularly for newly public companies and foreign private issuers.
 */

import type {
  BalanceSheetItem,
  CashFlowItem,
  FinancialStatement,
} from "@/lib/providers/types";

// ─────────────────────────────────────────────────────────────────────────────
// Raw SEC types (narrow subset of what the endpoint returns)
// ─────────────────────────────────────────────────────────────────────────────

export interface SecFactEntry {
  end: string; // ISO date, e.g. "2024-09-28"
  val: number;
  accn?: string;
  fy?: number;
  fp?: string; // "FY" | "Q1" | "Q2" | "Q3" | "Q4" | "H1" etc.
  form?: string; // "10-K" | "10-Q" | "10-K/A" etc.
  filed?: string; // YYYY-MM-DD
  start?: string;
}

interface SecConcept {
  label?: string;
  description?: string;
  units?: Record<string, SecFactEntry[]>;
}

export interface SecCompanyFacts {
  cik?: number;
  entityName?: string;
  facts?: {
    "us-gaap"?: Record<string, SecConcept>;
    dei?: Record<string, SecConcept>;
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Concept resolution
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Given a prioritized list of concept names and a desired unit (USD or shares),
 * collect annual-10-K entries from the first concept that has any. Later
 * concepts are consulted ONLY if earlier ones have no usable data at all —
 * we don't mix units across different concepts for the same line item.
 */
function collectAnnualEntries(
  facts: Record<string, SecConcept> | undefined,
  conceptNames: string[],
  unit: string = "USD",
): SecFactEntry[] {
  if (!facts) return [];
  for (const name of conceptNames) {
    const concept = facts[name];
    const series = concept?.units?.[unit];
    if (!Array.isArray(series) || series.length === 0) continue;
    const annuals = series.filter(
      (e) => e.form === "10-K" && e.fp === "FY" && Number.isFinite(e.val),
    );
    if (annuals.length > 0) return annuals;
  }
  return [];
}

/**
 * Reduce a list of entries (possibly multiple per end-date) to a map
 * end-date → most-recently-filed value.
 */
function latestPerEndDate(entries: SecFactEntry[]): Map<string, number> {
  const best = new Map<string, SecFactEntry>();
  for (const e of entries) {
    const prev = best.get(e.end);
    if (!prev) {
      best.set(e.end, e);
      continue;
    }
    // Prefer the entry with the later `filed` date; tiebreak on accession.
    const prevFiled = prev.filed ?? "";
    const curFiled = e.filed ?? "";
    if (curFiled > prevFiled) {
      best.set(e.end, e);
    } else if (curFiled === prevFiled && (e.accn ?? "") > (prev.accn ?? "")) {
      best.set(e.end, e);
    }
  }
  const out = new Map<string, number>();
  for (const [end, entry] of best) out.set(end, entry.val);
  return out;
}

/** Union the set of end-dates across multiple concept series, sorted desc. */
function unionEndDates(maps: Map<string, number>[]): string[] {
  const set = new Set<string>();
  for (const m of maps) for (const k of m.keys()) set.add(k);
  return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
}

/**
 * Return the annual end-date map for the first concept in `conceptNames`
 * that has data. Use when a company reports exactly one of a set of
 * mutually-exclusive concepts (e.g. `LongTermDebt` OR `LongTermDebtNoncurrent`)
 * and summing both would double-count parent/child XBRL tags.
 *
 * This is effectively `collectAnnualEntries` + `latestPerEndDate` composed;
 * the name makes the intent explicit at call sites that do scope grouping.
 */
function preferFirstAvailable(
  facts: Record<string, SecConcept> | undefined,
  conceptNames: string[],
): Map<string, number> {
  return latestPerEndDate(collectAnnualEntries(facts, conceptNames));
}

/**
 * Element-wise sum of multiple end-date maps. Missing keys in any map are
 * treated as 0. Use this to combine orthogonal line items that all legitimately
 * contribute to one total — e.g. a bank's wholesale debt = long-term senior
 * notes + FHLB advances + subordinated + repo, all reported concurrently in
 * the same filing.
 */
function sumMaps(maps: Map<string, number>[]): Map<string, number> {
  const total = new Map<string, number>();
  for (const m of maps) {
    for (const [end, val] of m) total.set(end, (total.get(end) ?? 0) + val);
  }
  return total;
}

function fiscalYearLabel(endDate: string): string {
  // SEC annual filings cover the fiscal year ending on `end`. Most US filers
  // have fiscal years ending in Q4 (Sep/Oct/Nov/Dec); for them the year in the
  // date is the fiscal year. For off-calendar filers we still use the year of
  // the end-date — matches what the existing yahoo-mapper produces.
  const year = endDate.slice(0, 4);
  return `FY${year}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Public mappers
// ─────────────────────────────────────────────────────────────────────────────

/** How many most-recent fiscal years to surface. GP-1 asks for 3–5. */
const MAX_PERIODS = 5;

function take<T>(list: T[], n: number): T[] {
  return list.slice(0, n);
}

function ratio(a: number, b: number): number {
  return b === 0 ? 0 : a / b;
}

/**
 * Map companyfacts → FinancialStatement[] (income statement).
 *
 * Returns up to 5 fiscal years, most-recent first. Fields we can't derive
 * reliably from XBRL alone (debt-to-equity, current ratio, ROE, ROA) are left
 * at 0 — they're sourced from Yahoo's financialData module when available and
 * we don't want to mislead by computing partial/stale snapshots here.
 */
export function mapSecFinancials(cf: SecCompanyFacts): FinancialStatement[] {
  const f = cf.facts?.["us-gaap"];

  // Revenue: first-match across every sector taxonomy. Order matters —
  // industrials that also report some sub-concept (e.g. a subsidiary's
  // `PremiumsEarnedNet`) still prefer their top-line `Revenues`.
  const revenue = latestPerEndDate(
    collectAnnualEntries(f, [
      "Revenues",                                            // generic / banks / insurers
      "RevenueFromContractWithCustomerExcludingAssessedTax", // industrials (ASC 606, newer)
      "RevenueFromContractWithCustomerIncludingAssessedTax", // industrials (ASC 606, older)
      "SalesRevenueNet",                                     // industrials (pre-ASC 606)
      "SalesRevenueGoodsNet",                                // industrials (goods only)
      "RevenuesNetOfInterestExpense",                        // broker-dealers / banks (net-rev)
      "InterestAndDividendIncomeOperating",                  // banks (gross interest revenue)
      "PremiumsEarnedNet",                                   // P&C insurers
      "PremiumsEarnedNetLifeInsurance",                      // life insurers
      "RealEstateRevenueNet",                                // REITs (net of operating expenses)
      "OperatingLeasesIncomeStatementLeaseRevenue",          // REITs (gross rents)
      "RegulatedOperatingRevenue",                           // utilities
      "UtilityRevenue",                                      // utilities (misc)
    ]),
  );
  const costOfRevenue = latestPerEndDate(
    collectAnnualEntries(f, [
      "CostOfRevenue",
      "CostOfGoodsAndServicesSold",
      "CostOfGoodsSold",
      "CostOfServices",
    ]),
  );
  // Gross Profit: industrials report `GrossProfit` directly. Banks don't have
  // the concept — `NetInterestIncome` after loan-loss provisions is the
  // functional analog (what's left over from earning assets after funding and
  // credit costs). Insurers report `UnderwritingIncomeLoss` (premiums - losses
  // - underwriting expenses).
  const grossProfit = latestPerEndDate(
    collectAnnualEntries(f, [
      "GrossProfit",                                    // industrials
      "InterestIncomeExpenseAfterProvisionForLoanLoss", // banks (post-loan-loss NII)
      "InterestIncomeExpenseNet",                       // banks (NII, pre-provision)
      "NetInterestIncome",                              // banks
      "UnderwritingIncomeLoss",                         // insurers
      "IncomeLossFromOperatingActivitiesBeforeInterestAndTaxation",
    ]),
  );
  // Operating Income: REITs, utilities, industrials, and most asset managers
  // populate `OperatingIncomeLoss`. Banks and insurers don't carve "operating"
  // out — their nearest honest analog is pre-tax income from continuing ops.
  const operatingIncome = latestPerEndDate(
    collectAnnualEntries(f, [
      "OperatingIncomeLoss",                                                                              // industrials / REITs / utilities / asset mgrs
      "IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest",      // banks, insurers (long form)
      "IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments",
      "IncomeLossFromContinuingOperationsBeforeIncomeTaxes",                                              // banks, insurers (short form)
    ]),
  );
  const netIncome = latestPerEndDate(
    collectAnnualEntries(f, [
      "NetIncomeLoss",
      "ProfitLoss",
      "NetIncomeLossAvailableToCommonStockholdersBasic", // preferred-dividend-deducted (some financials)
    ]),
  );
  const epsBasic = latestPerEndDate(
    collectAnnualEntries(f, ["EarningsPerShareBasic"], "USD/shares"),
  );
  const epsDiluted = latestPerEndDate(
    collectAnnualEntries(f, ["EarningsPerShareDiluted"], "USD/shares"),
  );
  const depreciation = latestPerEndDate(
    collectAnnualEntries(f, [
      "DepreciationDepletionAndAmortization",
      "DepreciationAndAmortization",
      "Depreciation",
    ]),
  );

  const endDates = take(
    unionEndDates([revenue, netIncome, operatingIncome, grossProfit]),
    MAX_PERIODS,
  );

  return endDates.map((end) => {
    const rev = revenue.get(end) ?? 0;
    const cog = costOfRevenue.get(end) ?? 0;
    const gp = grossProfit.get(end) ?? (rev && cog ? rev - cog : 0);
    const opi = operatingIncome.get(end) ?? 0;
    const ni = netIncome.get(end) ?? 0;
    const eps = epsDiluted.get(end) ?? epsBasic.get(end) ?? 0;
    const dep = depreciation.get(end) ?? 0;
    const ebitda = opi + dep;

    return {
      date: end,
      period: fiscalYearLabel(end),
      revenue: rev,
      costOfRevenue: cog,
      grossProfit: gp,
      operatingIncome: opi,
      netIncome: ni,
      eps,
      ebitda,
      operatingMargin: ratio(opi, rev),
      netMargin: ratio(ni, rev),
      // These are TTM cross-statement ratios best sourced from Yahoo's
      // financialData / defaultKeyStatistics. Leaving at 0 here means the
      // merge step (see routes) won't overwrite Yahoo values when present.
      roe: 0,
      roa: 0,
      debtToEquity: 0,
      currentRatio: 0,
      freeCashFlow: 0,
    };
  });
}

/**
 * Map companyfacts → BalanceSheetItem[].
 *
 * Returns up to 5 fiscal-year-end balance-sheet snapshots, most-recent first.
 */
export function mapSecBalanceSheet(cf: SecCompanyFacts): BalanceSheetItem[] {
  const f = cf.facts?.["us-gaap"];

  const totalAssets = latestPerEndDate(collectAnnualEntries(f, ["Assets"]));
  const totalLiabilities = latestPerEndDate(
    collectAnnualEntries(f, ["Liabilities"]),
  );
  const stockholdersEquity = latestPerEndDate(
    collectAnnualEntries(f, [
      "StockholdersEquity",
      "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest",
    ]),
  );
  const cash = latestPerEndDate(
    collectAnnualEntries(f, [
      "CashAndCashEquivalentsAtCarryingValue",
      "Cash",
      "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents",
      "CashAndDueFromBanks",              // banks
      "InterestBearingDepositsInBanks",   // banks
    ]),
  );
  const shortTermInvestments = latestPerEndDate(
    collectAnnualEntries(f, [
      "ShortTermInvestments",
      "MarketableSecuritiesCurrent",
      "AvailableForSaleSecuritiesCurrent", // banks / insurers
      "TradingSecuritiesCurrent",          // broker-dealers
    ]),
  );

  // ── Total Debt basket ──────────────────────────────────────────────────────
  //
  // Two XBRL patterns, deliberately combined:
  //   • preferFirstAvailable (scope-grouped alias)  — picks ONE tag per
  //       mutually-exclusive scope. Prevents parent/child double-count
  //       (e.g. `LongTermDebt` is the parent, `LongTermDebtNoncurrent`
  //       is its child; some filers report both).
  //   • sumMaps (orthogonal sum) — adds independent line items that can
  //       all legitimately appear in the same filing (e.g. a bank has
  //       long-term + FHLB + subordinated + repo simultaneously; a REIT
  //       has mortgage notes + unsecured senior notes + line of credit).
  //
  // This keeps Apple's Total Debt ≈ Yahoo's figure while correctly summing
  // WAFD's FHLB advances + subordinated notes and O (Realty Income)'s
  // mortgage + unsecured + LOC.

  // Industrial / generic scopes (mutually exclusive)
  const longTerm        = preferFirstAvailable(f, ["LongTermDebt", "LongTermDebtNoncurrent"]);
  const currentPortion  = preferFirstAvailable(f, ["LongTermDebtCurrent", "DebtCurrent"]);
  const shortTermBorr   = preferFirstAvailable(f, ["ShortTermBorrowings", "CommercialPaper"]);

  // Bank / thrift scopes (each one is orthogonal to the others)
  const fhlbAdvances    = preferFirstAvailable(f, [
    "FederalHomeLoanBankAdvances",
    "AdvancesFromFederalHomeLoanBanks",
  ]);
  const subordinated    = preferFirstAvailable(f, [
    "SubordinatedBorrowings",
    "SubordinatedLongTermDebt",
    "SubordinatedDebt",
  ]);
  const repo            = preferFirstAvailable(f, [
    "FederalFundsPurchasedAndSecuritiesSoldUnderAgreementsToRepurchase",
    "SecuritiesSoldUnderAgreementsToRepurchase",
  ]);

  // REIT scopes (orthogonal)
  const mortgageNotes   = preferFirstAvailable(f, ["MortgageNotesPayable", "SecuredDebt"]);
  const unsecuredSenior = preferFirstAvailable(f, [
    "UnsecuredDebt",
    "UnsecuredLongTermDebt",
    "SeniorNotes",
  ]);
  const lineOfCredit    = preferFirstAvailable(f, [
    "LineOfCredit",
    "LinesOfCreditCurrent",
    "LongTermLineOfCredit",
  ]);

  // Insurance / broker-dealer / utility additional scopes
  const notesPayable    = preferFirstAvailable(f, [
    "NotesPayable",
    "LongTermNotesPayable",
    "SeniorLongTermNotes",
  ]);
  const otherBorrowings = preferFirstAvailable(f, ["OtherBorrowings", "OtherLongTermDebt"]);

  // Lease obligations — under ASC 842 most US filers report these; safe to
  // include across sectors.
  const capitalLeases   = preferFirstAvailable(f, ["CapitalLeaseObligations", "FinanceLeaseLiability"]);
  const operatingLeases = preferFirstAvailable(f, ["OperatingLeaseLiability"]);

  const totalDebtMap = sumMaps([
    longTerm, currentPortion, shortTermBorr,
    fhlbAdvances, subordinated, repo,
    mortgageNotes, unsecuredSenior, lineOfCredit,
    notesPayable, otherBorrowings,
    capitalLeases, operatingLeases,
  ]);

  const sharesOutstanding = latestPerEndDate(
    collectAnnualEntries(
      cf.facts?.dei,
      ["EntityCommonStockSharesOutstanding"],
      "shares",
    ),
  );

  const endDates = take(
    unionEndDates([totalAssets, totalLiabilities, stockholdersEquity]),
    MAX_PERIODS,
  );

  return endDates.map((end) => {
    const ta = totalAssets.get(end) ?? 0;
    const tl = totalLiabilities.get(end) ?? 0;
    const eq = stockholdersEquity.get(end) ?? (ta && tl ? ta - tl : 0);
    const c = cash.get(end) ?? 0;
    const sti = shortTermInvestments.get(end) ?? 0;
    let td = totalDebtMap.get(end) ?? 0;
    // Sanity floor: summed debt should never exceed total liabilities. Guards
    // against pathological XBRL amendments that mix parent/child tags across
    // filings. If it triggers we prefer an under-statement to a fabrication.
    if (tl > 0 && td > tl) td = tl;
    const so = sharesOutstanding.get(end) ?? 0;

    return {
      date: end,
      period: fiscalYearLabel(end),
      totalAssets: ta,
      totalLiabilities: tl,
      totalEquity: eq,
      cash: c + sti,
      totalDebt: td,
      netDebt: Math.max(0, td - (c + sti)),
      bookValuePerShare: so > 0 ? eq / so : 0,
    };
  });
}

/**
 * Map companyfacts → CashFlowItem[].
 *
 * Returns up to 5 fiscal years, most-recent first. Yahoo reports CapEx as a
 * negative number ("payments to acquire PPE"); SEC's XBRL concept
 * `PaymentsToAcquirePropertyPlantAndEquipment` is reported as a positive
 * outflow amount. We negate to match the existing convention so FCF math
 * stays consistent: FCF = OperatingCF + CapEx (with CapEx negative).
 */
export function mapSecCashFlow(cf: SecCompanyFacts): CashFlowItem[] {
  const f = cf.facts?.["us-gaap"];

  const ocf = latestPerEndDate(
    collectAnnualEntries(f, ["NetCashProvidedByUsedInOperatingActivities"]),
  );
  const icf = latestPerEndDate(
    collectAnnualEntries(f, ["NetCashProvidedByUsedInInvestingActivities"]),
  );
  const fcf = latestPerEndDate(
    collectAnnualEntries(f, ["NetCashProvidedByUsedInFinancingActivities"]),
  );
  const capexPositive = latestPerEndDate(
    collectAnnualEntries(f, [
      "PaymentsToAcquirePropertyPlantAndEquipment",
      "PaymentsToAcquireProductiveAssets",
    ]),
  );
  const dividends = latestPerEndDate(
    collectAnnualEntries(f, [
      "PaymentsOfDividendsCommonStock",
      "PaymentsOfDividends",
    ]),
  );

  const endDates = take(unionEndDates([ocf, icf, fcf]), MAX_PERIODS);

  return endDates.map((end) => {
    const operating = ocf.get(end) ?? 0;
    const investing = icf.get(end) ?? 0;
    const financing = fcf.get(end) ?? 0;
    // SEC reports positive outflow; flip to match Yahoo's signed convention.
    const capex = -(capexPositive.get(end) ?? 0);
    const divPaid = -(dividends.get(end) ?? 0);
    return {
      date: end,
      period: fiscalYearLabel(end),
      operatingCashFlow: operating,
      investingCashFlow: investing,
      financingCashFlow: financing,
      freeCashFlow: operating + capex, // capex ≤ 0
      capex,
      dividendsPaid: divPaid,
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Emptiness checks — used by routes to decide whether to fall back
// ─────────────────────────────────────────────────────────────────────────────

/**
 * True when the income-statement result from Yahoo has no usable revenue
 * series (empty array OR every row's revenue == 0). Signals that we should
 * try SEC.
 */
export function isFinancialsEmpty(rows: FinancialStatement[]): boolean {
  if (!Array.isArray(rows) || rows.length === 0) return true;
  return rows.every((r) => !Number.isFinite(r.revenue) || r.revenue === 0);
}

/**
 * True when the balance-sheet result has nothing useful (empty OR all rows
 * show zero total assets).
 */
export function isBalanceSheetEmpty(rows: BalanceSheetItem[]): boolean {
  if (!Array.isArray(rows) || rows.length === 0) return true;
  return rows.every((r) => !Number.isFinite(r.totalAssets) || r.totalAssets === 0);
}

/** True when the cash-flow result has nothing useful. */
export function isCashFlowEmpty(rows: CashFlowItem[]): boolean {
  if (!Array.isArray(rows) || rows.length === 0) return true;
  return rows.every(
    (r) =>
      (!Number.isFinite(r.operatingCashFlow) || r.operatingCashFlow === 0) &&
      (!Number.isFinite(r.investingCashFlow) || r.investingCashFlow === 0) &&
      (!Number.isFinite(r.financingCashFlow) || r.financingCashFlow === 0),
  );
}
