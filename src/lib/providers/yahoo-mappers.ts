/**
 * Yahoo → domain type mappers.
 *
 * Every function in this file takes a raw response shape from `yahoo-finance2`
 * and converts it to the strictly-typed shape defined in `./types.ts`. All the
 * brittle field-plucking lives here so the rest of the codebase stays clean
 * and the mappers are the one place to touch when Yahoo changes their schema.
 *
 * The inputs are typed loosely (`any`) because:
 *   1. yahoo-finance2 responses often have `[key: string]: unknown` bags
 *   2. different symbol types (EQUITY / CURRENCY / CRYPTOCURRENCY / ETF) have
 *      different fields, and Yahoo isn't always consistent
 *   3. validation happens in the routes before these mappers run
 */

import type {
  AnalystRating,
  BalanceSheetItem,
  CashFlowItem,
  CommodityPrice,
  CryptoPrice,
  EarningsData,
  FinancialStatement,
  ForexRate,
  HistoricalPrice,
  MarketIndex,
  NewsItem,
  OptionsChain,
  OptionsContract,
  ScreenerResult,
  SearchResult,
  SectorPerformance,
  StockProfile,
  StockQuote,
} from "./types";
import { blackScholes } from "@/lib/finance/black-scholes";

// ─────────────────────────────────────────────────────────────────────────────
// Small utilities
// ─────────────────────────────────────────────────────────────────────────────

/** Safe numeric accessor — returns `fallback` for non-finite / null / undefined. */
function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return fallback;
}

/** Safe nullable numeric accessor — returns null instead of zero. */
function numOrNull(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return null;
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function toDateString(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "string") return v.slice(0, 10);
  if (typeof v === "number") {
    // Epoch seconds → ms heuristic
    const ms = v > 1e12 ? v : v * 1000;
    return new Date(ms).toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function toIsoString(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string") return v;
  if (typeof v === "number") {
    const ms = v > 1e12 ? v : v * 1000;
    return new Date(ms).toISOString();
  }
  return new Date().toISOString();
}

/** Heuristic sentiment scoring over a news headline. */
function scoreSentiment(title: string): "positive" | "negative" | "neutral" {
  const pos = /\b(surge|beat|gain|rally|record|upgrade|jump|soar|high|profit|win)\b/i;
  const neg = /\b(fall|miss|drop|plunge|downgrade|loss|cut|decline|low|concern|risk|warn)\b/i;
  if (pos.test(title)) return "positive";
  if (neg.test(title)) return "negative";
  return "neutral";
}

// ─────────────────────────────────────────────────────────────────────────────
// Quote
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Map a `yahoo.quote(symbol)` result into our StockQuote shape.
 * Works for EQUITY, ETF, INDEX, FUTURE, CURRENCY, CRYPTOCURRENCY quotes.
 */
export function mapQuote(y: any): StockQuote {
  const price = num(y?.regularMarketPrice ?? y?.postMarketPrice ?? y?.preMarketPrice);
  const previousClose = num(y?.regularMarketPreviousClose ?? price);
  const change = num(y?.regularMarketChange, price - previousClose);
  const changePercent = num(
    y?.regularMarketChangePercent,
    previousClose === 0 ? 0 : (change / previousClose) * 100,
  );

  return {
    symbol: str(y?.symbol).toUpperCase(),
    name: str(y?.longName ?? y?.shortName ?? y?.displayName ?? y?.symbol),
    price,
    change,
    changePercent,
    volume: num(y?.regularMarketVolume ?? y?.volume),
    marketCap: num(y?.marketCap),
    pe: numOrNull(y?.trailingPE),
    eps: numOrNull(y?.epsTrailingTwelveMonths),
    high52w: num(y?.fiftyTwoWeekHigh),
    low52w: num(y?.fiftyTwoWeekLow),
    dayHigh: num(y?.regularMarketDayHigh ?? y?.dayHigh ?? price),
    dayLow: num(y?.regularMarketDayLow ?? y?.dayLow ?? price),
    open: num(y?.regularMarketOpen ?? previousClose),
    previousClose,
    exchange: str(y?.fullExchangeName ?? y?.exchange),
    sector: "",
    industry: "",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Profile
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Merge `yahoo.quote(symbol)` + `yahoo.quoteSummary(symbol, {
 *   modules: ['assetProfile','summaryProfile','price','summaryDetail','defaultKeyStatistics']
 * })` into our StockProfile shape.
 */
export function mapProfile(quoteRaw: any, summary: any): StockProfile {
  const quote = mapQuote(quoteRaw);
  const asset = summary?.assetProfile ?? summary?.summaryProfile ?? {};
  const price = summary?.price ?? {};
  const summaryDetail = summary?.summaryDetail ?? {};

  const officers: any[] = Array.isArray(asset?.companyOfficers)
    ? asset.companyOfficers
    : [];
  const ceoOfficer = officers.find((o) => /CEO|Chief Executive/i.test(str(o?.title)));

  // Address assembly (fallback to partial fields)
  const addressParts = [
    str(asset?.address1),
    str(asset?.city),
    str(asset?.state),
    str(asset?.zip),
    str(asset?.country),
  ].filter(Boolean);

  const employees = num(asset?.fullTimeEmployees);

  // Yahoo's `summaryDetail.dividendYield` is a fraction (0.1306 = 13.06%).
  // We store as a percent across the codebase (the screener stores 13.06,
  // the sample data stores 0.54 for AAPL meaning 0.54%). Multiply by 100
  // here so the profile tile and screener row read the same scale.
  const divYieldFraction = numOrNull(
    summaryDetail?.dividendYield ?? summaryDetail?.trailingAnnualDividendYield,
  );
  const dividendYield =
    divYieldFraction !== null && Number.isFinite(divYieldFraction)
      ? divYieldFraction * 100
      : null;

  return {
    ...quote,
    sector: str(asset?.sector ?? asset?.sectorDisp),
    industry: str(asset?.industry ?? asset?.industryDisp),
    exchange: str(price?.exchangeName ?? price?.exchange ?? quote.exchange),
    description: str(asset?.longBusinessSummary ?? asset?.description),
    website: str(asset?.website),
    ceo: str(ceoOfficer?.name),
    employees,
    fullTimeEmployees: employees,
    ipoDate: "",
    founded: "",
    country: str(asset?.country),
    address: addressParts.join(", "),
    dividendYield,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Historical
// ─────────────────────────────────────────────────────────────────────────────

export function mapHistorical(rows: any[]): HistoricalPrice[] {
  if (!Array.isArray(rows)) return [];
  const out: HistoricalPrice[] = [];
  for (const r of rows) {
    const open = numOrNull(r?.open);
    const close = numOrNull(r?.close);
    if (open === null || close === null) continue;
    out.push({
      date: toDateString(r?.date),
      open,
      high: num(r?.high, close),
      low: num(r?.low, close),
      close,
      volume: num(r?.volume),
      adjustedClose: num(r?.adjClose ?? r?.adjclose ?? close, close),
    });
  }
  // Yahoo returns oldest-first; keep that so chart consumers iterate chronologically.
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// Financials — income statement history
// ─────────────────────────────────────────────────────────────────────────────

function ratio(a: number, b: number): number {
  return b === 0 ? 0 : a / b;
}

/**
 * Map Yahoo's `fundamentalsTimeSeries` annual rows into our FinancialStatement
 * shape. Yahoo deprecated the per-row fields on `incomeStatementHistory` in
 * Nov 2024 — `costOfRevenue`, `grossProfit`, `operatingIncome`, and `ebit`
 * now arrive as zero or null on that legacy module. `fundamentalsTimeSeries`
 * publishes the same data as a real time series with all fields populated:
 * five years of revenue, gross profit, operating income, EBITDA, EPS, etc.
 *
 * Quirk: a handful of fields in the time-series payload arrive in UPPERCASE
 * (`EBIT`, `EBITDA`) rather than camelCase. The `firstNum` helper checks both
 * conventions plus a `normalizedEBITDA` fallback.
 *
 * `summary` (the regular quoteSummary response) is still passed in for the
 * cross-statement ratios (ROE, ROA, D/E, current ratio, FCF) which only
 * publish a single TTM value via `financialData`.
 */
export function mapFinancials(
  summary: any,
  timeSeriesRows?: any[],
): FinancialStatement[] {
  const rows: any[] = Array.isArray(timeSeriesRows) ? timeSeriesRows : [];

  // Cross-statement metrics from financialData are TTM only; we backfill all
  // historical rows with the same value because Yahoo doesn't publish a
  // historical series for these ratios.
  const fin = summary?.financialData ?? {};

  if (rows.length === 0) {
    return [];
  }

  /** Pick the first defined-and-finite numeric value from a list of keys. */
  const firstNum = (r: any, keys: string[], fallback = 0): number => {
    for (const k of keys) {
      const v = r?.[k];
      if (typeof v === "number" && Number.isFinite(v)) return v;
    }
    return fallback;
  };

  return rows.map((r) => {
    const revenue = firstNum(r, ["totalRevenue", "operatingRevenue"]);
    const costOfRevenue = firstNum(r, ["costOfRevenue", "reconciledCostOfRevenue"]);
    const grossProfit = firstNum(r, ["grossProfit"], revenue - costOfRevenue);
    const operatingIncome = firstNum(
      r,
      ["operatingIncome", "totalOperatingIncomeAsReported", "EBIT", "ebit"],
      grossProfit - firstNum(r, ["operatingExpense", "totalExpenses"]),
    );
    const netIncome = firstNum(r, [
      "netIncome",
      "netIncomeCommonStockholders",
      "netIncomeContinuousOperations",
    ]);
    const eps = firstNum(r, ["dilutedEPS", "basicEPS"]);
    const ebitda = firstNum(r, ["EBITDA", "ebitda", "normalizedEBITDA"], 0);

    return {
      date: toDateString(r?.date),
      period: periodLabel(r?.date),
      revenue,
      costOfRevenue,
      grossProfit,
      operatingIncome,
      netIncome,
      eps,
      ebitda,
      operatingMargin: ratio(operatingIncome, revenue),
      netMargin: ratio(netIncome, revenue),
      roe: num(fin?.returnOnEquity),
      roa: num(fin?.returnOnAssets),
      debtToEquity: num(fin?.debtToEquity),
      currentRatio: num(fin?.currentRatio),
      freeCashFlow: num(fin?.freeCashflow),
    };
  });
}

// Annual-only: `incomeStatementHistory`, `balanceSheetHistory`, and
// `cashflowStatementHistory` each cover full fiscal years. The fiscal year-end
// month describes *when* the year ends, not a sub-period within it, so a 10-K
// for a September-fiscal-year-end filer is still annual data and a "Q3"
// suffix would be misleading noise. This label matches SEC's
// `fiscalYearLabel` so Yahoo and SEC rows merge cleanly in the financials
// route. Quarterly data would come from a separate module and warrant its
// own helper (e.g. `quarterLabel → "Q3 FY2025"`) — out of scope here.
function periodLabel(endDate: unknown): string {
  const d = endDate instanceof Date ? endDate : new Date(toIsoString(endDate));
  return `FY${d.getUTCFullYear()}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Balance sheet
// ─────────────────────────────────────────────────────────────────────────────

export function mapBalanceSheet(summary: any): BalanceSheetItem[] {
  const rows: any[] = summary?.balanceSheetHistory?.balanceSheetStatements ?? [];
  if (!Array.isArray(rows)) return [];

  return rows.map((r) => {
    const totalAssets = num(r?.totalAssets);
    const totalLiabilities = num(r?.totalLiab ?? r?.totalLiabilities);
    const cash = num(r?.cash ?? r?.cashAndShortTermInvestments);
    const totalDebt = num(
      r?.totalDebt ??
        num(r?.shortLongTermDebt) + num(r?.longTermDebt),
    );
    const commonStock = num(r?.commonStock);
    const totalEquity = num(r?.totalStockholderEquity ?? r?.stockholdersEquity);
    const sharesOutstanding = num(r?.commonStockSharesOutstanding);

    return {
      date: toDateString(r?.endDate),
      period: periodLabel(r?.endDate),
      totalAssets,
      totalLiabilities,
      totalEquity,
      cash,
      totalDebt,
      netDebt: Math.max(0, totalDebt - cash),
      bookValuePerShare:
        sharesOutstanding > 0
          ? totalEquity / sharesOutstanding
          : commonStock > 0
            ? totalEquity / commonStock
            : 0,
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Cash flow
// ─────────────────────────────────────────────────────────────────────────────

export function mapCashFlow(summary: any): CashFlowItem[] {
  const rows: any[] = summary?.cashflowStatementHistory?.cashflowStatements ?? [];
  if (!Array.isArray(rows)) return [];

  return rows.map((r) => {
    const operatingCashFlow = num(r?.totalCashFromOperatingActivities);
    const investingCashFlow = num(r?.totalCashflowsFromInvestingActivities);
    const financingCashFlow = num(r?.totalCashFromFinancingActivities);
    const capex = num(r?.capitalExpenditures);
    const dividendsPaid = num(r?.dividendsPaid);

    return {
      date: toDateString(r?.endDate),
      period: periodLabel(r?.endDate),
      operatingCashFlow,
      investingCashFlow,
      financingCashFlow,
      freeCashFlow: operatingCashFlow + capex, // capex is negative in Yahoo's data
      capex,
      dividendsPaid,
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Earnings history
// ─────────────────────────────────────────────────────────────────────────────

export function mapEarnings(summary: any): EarningsData[] {
  const rows: any[] = summary?.earningsHistory?.history ?? [];
  if (!Array.isArray(rows)) return [];

  // Also pull the revenue estimate from earningsTrend, matched by period.
  const trendRows: any[] = summary?.earningsTrend?.trend ?? [];
  const trendByPeriod = new Map<string, any>();
  for (const t of trendRows) trendByPeriod.set(str(t?.period), t);

  return rows
    .map((r) => {
      const period = str(r?.period);
      const trend = trendByPeriod.get(period);
      const epsActual = numOrNull(r?.epsActual);
      const epsEstimate = numOrNull(r?.epsEstimate);
      const surprise = numOrNull(r?.epsDifference);
      const surprisePercent = numOrNull(r?.surprisePercent);

      return {
        date: toDateString(r?.quarter),
        quarter: period,
        epsEstimate,
        epsActual,
        surprise,
        surprisePercent,
        revenueEstimate: numOrNull(trend?.revenueEstimate?.avg),
        revenueActual: null, // not exposed directly
      };
    })
    // Yahoo returns oldest-first; reverse so newest comes first for UI.
    .reverse();
}

// ─────────────────────────────────────────────────────────────────────────────
// Analyst rating
// ─────────────────────────────────────────────────────────────────────────────

function mapRecommendationKey(key: string): AnalystRating["rating"] {
  const k = key.toLowerCase();
  if (k.includes("strong") && k.includes("buy")) return "Strong Buy";
  if (k.includes("strong") && k.includes("sell")) return "Strong Sell";
  if (k.includes("buy") || k === "outperform") return "Buy";
  if (k.includes("sell") || k === "underperform") return "Sell";
  return "Hold";
}

export function mapAnalyst(symbol: string, summary: any): AnalystRating | null {
  const fin = summary?.financialData ?? null;
  const trend: any[] = summary?.recommendationTrend?.trend ?? [];
  if (!fin && trend.length === 0) return null;

  // Latest recommendation trend row (period "0m" = current)
  const latest =
    trend.find((t) => str(t?.period) === "0m") ?? trend[0] ?? {
      strongBuy: 0,
      buy: 0,
      hold: 0,
      sell: 0,
      strongSell: 0,
    };

  const strongBuy = num(latest?.strongBuy);
  const buy = num(latest?.buy);
  const hold = num(latest?.hold);
  const sell = num(latest?.sell);
  const strongSell = num(latest?.strongSell);

  return {
    symbol: symbol.toUpperCase(),
    rating: mapRecommendationKey(str(fin?.recommendationKey, "hold")),
    targetPrice: num(fin?.targetMeanPrice),
    targetPriceLow: num(fin?.targetLowPrice),
    targetPriceHigh: num(fin?.targetHighPrice),
    numAnalysts: num(fin?.numberOfAnalystOpinions),
    strongBuy,
    buy,
    hold,
    sell,
    strongSell,
    lastUpdated: new Date().toISOString(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// News
// ─────────────────────────────────────────────────────────────────────────────

export function mapNews(news: any[], requestedSymbol?: string): NewsItem[] {
  if (!Array.isArray(news)) return [];
  const sym = requestedSymbol?.toUpperCase();

  return news
    .map((n): NewsItem => {
      const relatedTickers = Array.isArray(n?.relatedTickers)
        ? n.relatedTickers.map((t: unknown) => str(t).toUpperCase())
        : sym
          ? [sym]
          : [];
      const title = str(n?.title);
      const image =
        str(n?.thumbnail?.resolutions?.[0]?.url) ||
        (Array.isArray(n?.thumbnail?.resolutions) && n.thumbnail.resolutions.length > 0
          ? str(n.thumbnail.resolutions[n.thumbnail.resolutions.length - 1]?.url)
          : "");

      return {
        id: str(n?.uuid ?? n?.link ?? title),
        title,
        source: str(n?.publisher),
        url: str(n?.link),
        publishedAt: toIsoString(n?.providerPublishTime),
        summary: str(n?.summary ?? title),
        image: image || null,
        relatedTickers,
        sentiment: scoreSentiment(title),
      };
    })
    .filter((n) => n.title && n.url);
}

// ─────────────────────────────────────────────────────────────────────────────
// Search
// ─────────────────────────────────────────────────────────────────────────────

function mapQuoteTypeToOurType(qt: string): SearchResult["type"] {
  switch (qt) {
    case "EQUITY":
      return "stock";
    case "ETF":
      return "etf";
    case "INDEX":
      return "index";
    case "CRYPTOCURRENCY":
      return "crypto";
    case "CURRENCY":
      return "forex";
    case "FUTURE":
      return "future";
    default:
      return "stock";
  }
}

export function mapSearch(quotes: any[]): SearchResult[] {
  if (!Array.isArray(quotes)) return [];
  return quotes
    .filter((q) => q?.isYahooFinance && q?.symbol)
    .map((q) => ({
      symbol: str(q.symbol).toUpperCase(),
      name: str(q?.longname ?? q?.shortname ?? q.symbol),
      exchange: str(q?.exchange ?? q?.exchDisp),
      type: mapQuoteTypeToOurType(str(q?.quoteType)),
      sector: str(q?.sector) || undefined,
    }));
}

// ─────────────────────────────────────────────────────────────────────────────
// Screener
// ─────────────────────────────────────────────────────────────────────────────

export function mapScreenerQuote(q: any): ScreenerResult {
  const price = num(q?.regularMarketPrice);
  const previousClose = num(q?.regularMarketPreviousClose, price);
  const change = num(q?.regularMarketChange, price - previousClose);
  const changePercent = num(
    q?.regularMarketChangePercent,
    previousClose === 0 ? 0 : (change / previousClose) * 100,
  );

  return {
    symbol: str(q?.symbol).toUpperCase(),
    name: str(q?.longName ?? q?.shortName ?? q?.displayName ?? q?.symbol),
    price,
    change,
    changePercent,
    marketCap: num(q?.marketCap),
    volume: num(q?.regularMarketVolume),
    avgVolume: num(q?.averageDailyVolume3Month ?? q?.averageDailyVolume10Day),
    pe: numOrNull(q?.trailingPE),
    forwardPe: numOrNull(q?.forwardPE),
    eps: numOrNull(q?.epsTrailingTwelveMonths),
    // Yahoo's `quote.dividendYield` is already a percent (13.06 = 13.06%);
    // `trailingAnnualDividendYield` is a fraction (0.1306) — we don't fall
    // back to it because the scale mismatch silently produces a 100× too
    // small value. The screener route's quoteSummary backfill overwrites
    // this with `summaryDetail.dividendYield * 100` for every symbol that
    // returns one, so missing values here are repaired downstream.
    dividendYield: numOrNull(q?.dividendYield),
    beta: num(q?.beta, 1),
    high52w: num(q?.fiftyTwoWeekHigh),
    low52w: num(q?.fiftyTwoWeekLow),
    priceToBook: numOrNull(q?.priceToBook),
    priceToSales: null,
    debtToEquity: null,
    roe: null,
    revenueGrowth: null,
    earningsGrowth: null,
    sector: "",
    industry: "",
    exchange: str(q?.fullExchangeName ?? q?.exchange),
    country: str(q?.region ?? q?.market).toUpperCase(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Market Index
// ─────────────────────────────────────────────────────────────────────────────

export function mapIndex(name: string, y: any): MarketIndex {
  const value = num(y?.regularMarketPrice);
  const previousClose = num(y?.regularMarketPreviousClose, value);
  const change = num(y?.regularMarketChange, value - previousClose);
  const changePercent = num(
    y?.regularMarketChangePercent,
    previousClose === 0 ? 0 : (change / previousClose) * 100,
  );

  return {
    name,
    symbol: str(y?.symbol),
    value,
    change,
    changePercent,
    previousClose,
    dayHigh: y?.regularMarketDayHigh !== undefined ? num(y?.regularMarketDayHigh) : undefined,
    dayLow: y?.regularMarketDayLow !== undefined ? num(y?.regularMarketDayLow) : undefined,
    region: str(y?.region),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Sector performance (sector ETFs)
// ─────────────────────────────────────────────────────────────────────────────

export const SECTOR_ETFS: Array<{ etf: string; sector: string }> = [
  { etf: "XLK", sector: "Technology" },
  { etf: "XLV", sector: "Healthcare" },
  { etf: "XLF", sector: "Financials" },
  { etf: "XLE", sector: "Energy" },
  { etf: "XLI", sector: "Industrials" },
  { etf: "XLP", sector: "Consumer Staples" },
  { etf: "XLY", sector: "Consumer Discretionary" },
  { etf: "XLB", sector: "Materials" },
  { etf: "XLU", sector: "Utilities" },
  { etf: "XLC", sector: "Communication Services" },
  { etf: "XLRE", sector: "Real Estate" },
];

export function mapSectors(etfQuotes: any[]): SectorPerformance[] {
  const bySymbol = new Map<string, any>();
  for (const q of etfQuotes) bySymbol.set(str(q?.symbol).toUpperCase(), q);

  return SECTOR_ETFS.map(({ etf, sector }) => {
    const q = bySymbol.get(etf);
    const price = num(q?.regularMarketPrice);
    const previousClose = num(q?.regularMarketPreviousClose, price);
    const changePercent = num(
      q?.regularMarketChangePercent,
      previousClose === 0 ? 0 : ((price - previousClose) / previousClose) * 100,
    );
    const ytd = num(q?.ytdReturn) * 100;
    return {
      sector,
      etfSymbol: etf,
      changePercent,
      ytdChangePercent: ytd || num(q?.fiftyTwoWeekChangePercent),
      marketCap: num(q?.marketCap),
      volume: num(q?.regularMarketVolume),
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Commodities / Forex / Crypto
// ─────────────────────────────────────────────────────────────────────────────

export const COMMODITY_SYMBOLS: Array<{
  symbol: string;
  name: string;
  unit: string;
  exchange: string;
}> = [
  { symbol: "GC=F", name: "Gold", unit: "USD/oz", exchange: "COMEX" },
  { symbol: "SI=F", name: "Silver", unit: "USD/oz", exchange: "COMEX" },
  { symbol: "CL=F", name: "Crude Oil (WTI)", unit: "USD/bbl", exchange: "NYMEX" },
  { symbol: "NG=F", name: "Natural Gas", unit: "USD/MMBtu", exchange: "NYMEX" },
  { symbol: "HG=F", name: "Copper", unit: "USD/lb", exchange: "COMEX" },
];

export function mapCommodities(quotes: any[]): CommodityPrice[] {
  const bySymbol = new Map<string, any>();
  for (const q of quotes) bySymbol.set(str(q?.symbol), q);

  return COMMODITY_SYMBOLS.map(({ symbol, name, unit, exchange }) => {
    const q = bySymbol.get(symbol);
    const price = num(q?.regularMarketPrice);
    const previousClose = num(q?.regularMarketPreviousClose, price);
    const change = num(q?.regularMarketChange, price - previousClose);
    const changePercent = num(
      q?.regularMarketChangePercent,
      previousClose === 0 ? 0 : (change / previousClose) * 100,
    );
    return { name, symbol, price, change, changePercent, unit, exchange };
  });
}

export const FOREX_SYMBOLS: Array<{
  symbol: string;
  pair: string;
  base: string;
  quote: string;
}> = [
  { symbol: "EURUSD=X", pair: "EUR/USD", base: "EUR", quote: "USD" },
  { symbol: "GBPUSD=X", pair: "GBP/USD", base: "GBP", quote: "USD" },
  { symbol: "USDJPY=X", pair: "USD/JPY", base: "USD", quote: "JPY" },
  { symbol: "USDCHF=X", pair: "USD/CHF", base: "USD", quote: "CHF" },
  { symbol: "AUDUSD=X", pair: "AUD/USD", base: "AUD", quote: "USD" },
  { symbol: "USDCAD=X", pair: "USD/CAD", base: "USD", quote: "CAD" },
];

export function mapForex(quotes: any[]): ForexRate[] {
  const bySymbol = new Map<string, any>();
  for (const q of quotes) bySymbol.set(str(q?.symbol), q);

  return FOREX_SYMBOLS.map(({ symbol, pair, base, quote }) => {
    const q = bySymbol.get(symbol);
    const rate = num(q?.regularMarketPrice);
    const previousClose = num(q?.regularMarketPreviousClose, rate);
    const change = num(q?.regularMarketChange, rate - previousClose);
    const changePercent = num(
      q?.regularMarketChangePercent,
      previousClose === 0 ? 0 : (change / previousClose) * 100,
    );
    return {
      pair,
      baseCurrency: base,
      quoteCurrency: quote,
      rate,
      change,
      changePercent,
    };
  });
}

export const CRYPTO_SYMBOLS: Array<{ symbol: string; name: string }> = [
  { symbol: "BTC-USD", name: "Bitcoin" },
  { symbol: "ETH-USD", name: "Ethereum" },
  { symbol: "BNB-USD", name: "BNB" },
  { symbol: "SOL-USD", name: "Solana" },
  { symbol: "XRP-USD", name: "XRP" },
];

export function mapCrypto(quotes: any[]): CryptoPrice[] {
  const bySymbol = new Map<string, any>();
  for (const q of quotes) bySymbol.set(str(q?.symbol), q);

  return CRYPTO_SYMBOLS.map(({ symbol, name }) => {
    const q = bySymbol.get(symbol);
    const price = num(q?.regularMarketPrice);
    const previousClose = num(q?.regularMarketPreviousClose, price);
    const change = num(q?.regularMarketChange, price - previousClose);
    const changePercent = num(
      q?.regularMarketChangePercent,
      previousClose === 0 ? 0 : (change / previousClose) * 100,
    );
    return {
      name,
      symbol,
      price,
      change,
      changePercent,
      marketCap: num(q?.marketCap),
      volume24h: num(q?.regularMarketVolume ?? q?.volume24Hr),
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Market Summary (indices + VIX)
// ─────────────────────────────────────────────────────────────────────────────

export const INDEX_SYMBOLS: Array<{ symbol: string; name: string }> = [
  { symbol: "^GSPC", name: "S&P 500" },
  { symbol: "^IXIC", name: "Nasdaq Composite" },
  { symbol: "^DJI", name: "Dow Jones" },
  { symbol: "^RUT", name: "Russell 2000" },
];

export const INTL_INDEX_SYMBOLS: Array<{ symbol: string; name: string }> = [
  { symbol: "^FTSE", name: "FTSE 100" },
  { symbol: "^GDAXI", name: "DAX" },
  { symbol: "^N225", name: "Nikkei 225" },
  { symbol: "^HSI", name: "Hang Seng" },
];

export const VIX_SYMBOL = "^VIX";

// ─────────────────────────────────────────────────────────────────────────────
// Ticker Tape (landing-page scrolling strip)
//
// The tape shows a heterogenous strip of indices, rates, commodities, FX, and
// crypto, each formatted to its native convention (percent for yields, USD for
// commodities/crypto, 4dp for FX, etc.). Rather than ask the component to
// carry that switch logic, we format server-side and hand the component a list
// of `{ symbol, name, price, change, type }` records ready to render.
//
// Yahoo caret tickers for rates (^TNX/^TYX/^FVX) return the yield *directly*
// as `regularMarketPrice` — e.g. 4.328 means 4.328%. No ÷10 math needed; the
// older YIOpsin-style ×10 encoding is no longer present on yahoo-finance2.
// ─────────────────────────────────────────────────────────────────────────────

export type TickerTapeType =
  | "index"
  | "equity"
  | "bond"
  | "commodity"
  | "fx"
  | "crypto";

export interface TickerTapeItem {
  symbol: string;          // Display symbol (e.g. "SPX", "US10Y")
  yahooSymbol: string;     // Yahoo lookup symbol (e.g. "^GSPC", "^TNX")
  name: string;
  /** Pre-formatted price string ready for display. "—" when unavailable. */
  price: string;
  /** Day change as a percentage (e.g. -0.74 for -0.74%). */
  change: number;
  type: TickerTapeType;
}

/**
 * Registry of everything we surface on the tape. Order matters — items render
 * in this order inside the looping strip.
 */
export const TICKER_TAPE_SYMBOLS: Array<{
  symbol: string;
  yahooSymbol: string;
  name: string;
  type: TickerTapeType;
  format: "comma" | "percent" | "currency" | "fx" | "fx-jpy";
}> = [
  // US Indices
  { symbol: "SPX",   yahooSymbol: "^GSPC", name: "S&P 500",     type: "index",     format: "comma" },
  { symbol: "DJIA",  yahooSymbol: "^DJI",  name: "Dow Jones",   type: "index",     format: "comma" },
  { symbol: "IXIC",  yahooSymbol: "^IXIC", name: "NASDAQ",      type: "index",     format: "comma" },
  { symbol: "RUT",   yahooSymbol: "^RUT",  name: "Russell 2000",type: "index",     format: "comma" },
  { symbol: "VIX",   yahooSymbol: "^VIX",  name: "VIX",         type: "index",     format: "comma" },
  // Rates (Yahoo returns yield in percent as the "price")
  { symbol: "US5Y",  yahooSymbol: "^FVX",  name: "5Y Treasury", type: "bond",      format: "percent" },
  { symbol: "US10Y", yahooSymbol: "^TNX",  name: "10Y Treasury",type: "bond",      format: "percent" },
  { symbol: "US30Y", yahooSymbol: "^TYX",  name: "30Y Treasury",type: "bond",      format: "percent" },
  // Commodities
  { symbol: "GC=F",  yahooSymbol: "GC=F",  name: "Gold",        type: "commodity", format: "currency" },
  { symbol: "CL=F",  yahooSymbol: "CL=F",  name: "Crude Oil",   type: "commodity", format: "currency" },
  { symbol: "SI=F",  yahooSymbol: "SI=F",  name: "Silver",      type: "commodity", format: "currency" },
  { symbol: "NG=F",  yahooSymbol: "NG=F",  name: "Nat Gas",     type: "commodity", format: "currency" },
  // FX
  { symbol: "EURUSD",yahooSymbol: "EURUSD=X", name: "EUR/USD",  type: "fx",        format: "fx" },
  { symbol: "GBPUSD",yahooSymbol: "GBPUSD=X", name: "GBP/USD",  type: "fx",        format: "fx" },
  { symbol: "USDJPY",yahooSymbol: "USDJPY=X", name: "USD/JPY",  type: "fx",        format: "fx-jpy" },
  { symbol: "DXY",   yahooSymbol: "DX-Y.NYB", name: "USD Index",type: "fx",        format: "comma" },
  // Crypto
  { symbol: "BTCUSD",yahooSymbol: "BTC-USD",  name: "Bitcoin",  type: "crypto",    format: "currency" },
  { symbol: "ETHUSD",yahooSymbol: "ETH-USD",  name: "Ethereum", type: "crypto",    format: "currency" },
];

/**
 * Format a raw numeric price according to its native convention. Mirrors the
 * look of the original dummy data so the switch to live data doesn't visually
 * shift the tape.
 */
function formatTickerPrice(
  value: number | null,
  format: "comma" | "percent" | "currency" | "fx" | "fx-jpy",
): string {
  if (value === null || !Number.isFinite(value)) return "—";
  switch (format) {
    case "comma":
      return value.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    case "percent":
      return `${value.toFixed(3)}%`;
    case "currency":
      // Dynamic decimals: sub-$10 → 3 decimals, else 2. Keeps Nat Gas at $2.187
      // while keeping Gold at $2,384.60 and BTC at $67,412.00.
      return `$${value.toLocaleString("en-US", {
        minimumFractionDigits: value < 10 ? 3 : 2,
        maximumFractionDigits: value < 10 ? 3 : 2,
      })}`;
    case "fx":
      return value.toFixed(4);
    case "fx-jpy":
      return value.toFixed(2);
  }
}

/**
 * Turn a batch `yf.quote([...])` response into the tape's display records.
 * Preserves the configured order; missing quotes still produce a row (with
 * `price = "—"` and `change = 0`) so the tape width stays stable.
 */
export function mapTickerTape(quotes: any[]): TickerTapeItem[] {
  const bySymbol = new Map<string, any>();
  for (const q of quotes) bySymbol.set(str(q?.symbol), q);

  return TICKER_TAPE_SYMBOLS.map(({ symbol, yahooSymbol, name, type, format }) => {
    const q = bySymbol.get(yahooSymbol);
    const rawPrice = numOrNull(q?.regularMarketPrice);
    const previousClose = num(q?.regularMarketPreviousClose, rawPrice ?? 0);
    const changePercent = num(
      q?.regularMarketChangePercent,
      previousClose === 0 || rawPrice === null
        ? 0
        : ((rawPrice - previousClose) / previousClose) * 100,
    );
    return {
      symbol,
      yahooSymbol,
      name,
      price: formatTickerPrice(rawPrice, format),
      change: changePercent,
      type,
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Options chain
// ─────────────────────────────────────────────────────────────────────────────

const RISK_FREE_RATE = 0.045; // ~4.5% — approximate 3M T-bill. Acceptable for option greeks display.

function computeGreeks(args: {
  underlyingPrice: number;
  strike: number;
  expirationMs: number;
  iv: number;
  type: "call" | "put";
}): { delta: number; gamma: number; theta: number; vega: number } {
  const now = Date.now();
  const T = Math.max(1 / 365 / 24, (args.expirationMs - now) / (365.25 * 24 * 60 * 60 * 1000));
  const sigma = args.iv > 0 ? args.iv : 0.3;
  try {
    const bs = blackScholes({
      S: args.underlyingPrice,
      K: args.strike,
      T,
      r: RISK_FREE_RATE,
      sigma,
      q: 0,
      type: args.type,
    });
    return {
      delta: Number(bs.delta.toFixed(4)),
      gamma: Number(bs.gamma.toFixed(4)),
      theta: Number(bs.theta.toFixed(4)),
      vega: Number(bs.vega.toFixed(4)),
    };
  } catch {
    return { delta: 0, gamma: 0, theta: 0, vega: 0 };
  }
}

function contractFromRaw(
  raw: any,
  type: "call" | "put",
  underlyingPrice: number,
  expirationIso: string,
  expirationMs: number,
): OptionsContract {
  const strike = num(raw?.strike);
  const iv = num(raw?.impliedVolatility, 0);
  const greeks = computeGreeks({
    underlyingPrice,
    strike,
    expirationMs,
    iv,
    type,
  });

  return {
    strike,
    expiration: expirationIso,
    bid: num(raw?.bid),
    ask: num(raw?.ask),
    last: num(raw?.lastPrice),
    volume: num(raw?.volume),
    openInterest: num(raw?.openInterest),
    impliedVolatility: Number((iv * 100).toFixed(2)),
    delta: greeks.delta,
    gamma: greeks.gamma,
    theta: greeks.theta,
    vega: greeks.vega,
    inTheMoney: Boolean(raw?.inTheMoney),
  };
}

/**
 * Yahoo returns one expiration per request. We call `yahoo.options(symbol)` once
 * to get the list of expiration dates, then loop over each calling it again.
 * This mapper handles a *single* expiration's raw response plus the `symbol`
 * and `underlyingPrice` that come from the first call.
 *
 * For a full chain the route handler will concat results across expirations.
 */
export function mapOptionsChain(
  symbol: string,
  underlyingPrice: number,
  expirations: Date[],
  perExpirationResults: Array<{ expirationDate: Date; calls: any[]; puts: any[] }>,
): OptionsChain {
  const allCalls: OptionsContract[] = [];
  const allPuts: OptionsContract[] = [];

  for (const r of perExpirationResults) {
    const iso = toDateString(r.expirationDate);
    const ms = r.expirationDate instanceof Date ? r.expirationDate.getTime() : new Date(iso).getTime();

    for (const call of r.calls ?? []) {
      allCalls.push(contractFromRaw(call, "call", underlyingPrice, iso, ms));
    }
    for (const put of r.puts ?? []) {
      allPuts.push(contractFromRaw(put, "put", underlyingPrice, iso, ms));
    }
  }

  return {
    symbol: symbol.toUpperCase(),
    expirations: expirations.map((d) => toDateString(d)),
    calls: allCalls,
    puts: allPuts,
    underlyingPrice,
  };
}
