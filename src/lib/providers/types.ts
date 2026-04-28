// ─── Market Overview ─────────────────────────────────────────────────────────

export interface MarketIndex {
  name: string;
  symbol: string;
  value: number;
  change: number;
  changePercent: number;
  previousClose: number;
  /** Optional — available for some indices */
  dayHigh?: number;
  dayLow?: number;
  ytdChangePercent?: number;
  region?: string;
}

// ─── Quotes & Profiles ───────────────────────────────────────────────────────

export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  pe: number | null;
  eps: number | null;
  high52w: number;
  low52w: number;
  dayHigh: number;
  dayLow: number;
  open: number;
  previousClose: number;
  exchange: string;
  sector: string;
  industry: string;
}

export interface StockProfile extends StockQuote {
  description: string;
  website: string;
  ceo: string;
  employees: number;
  fullTimeEmployees: number;
  ipoDate: string;
  founded: string;
  country: string;
  address: string;
  /**
   * Annualised dividend yield as a percentage (matches the ScreenerResult
   * convention — `13.06` means 13.06%, not 1306%). Sourced from
   * `quoteSummary.summaryDetail.dividendYield` (a fraction at the wire),
   * scaled ×100 by the mapper. Null/undefined when the security pays no
   * dividend, Yahoo doesn't publish a yield for it, or this is sample data
   * that pre-dates the field.
   */
  dividendYield?: number | null;
}

// ─── Financials ──────────────────────────────────────────────────────────────

export interface FinancialStatement {
  date: string;
  /** Annual or quarterly period label, e.g. "FY2024", "Q2 2024" */
  period: string;
  revenue: number;
  costOfRevenue: number;
  grossProfit: number;
  operatingIncome: number;
  netIncome: number;
  eps: number;
  ebitda: number;
  operatingMargin: number;
  netMargin: number;
  roe: number;
  roa: number;
  debtToEquity: number;
  currentRatio: number;
  freeCashFlow: number;
}

export interface BalanceSheetItem {
  date: string;
  period: string;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  cash: number;
  totalDebt: number;
  netDebt: number;
  bookValuePerShare: number;
}

export interface CashFlowItem {
  date: string;
  period: string;
  operatingCashFlow: number;
  investingCashFlow: number;
  financingCashFlow: number;
  freeCashFlow: number;
  capex: number;
  dividendsPaid: number;
}

// ─── Historical Prices ────────────────────────────────────────────────────────

export interface HistoricalPrice {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  adjustedClose: number;
}

// ─── Screener ────────────────────────────────────────────────────────────────

export interface ScreenerResult {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  marketCap: number;
  volume: number;
  avgVolume: number;
  pe: number | null;
  forwardPe: number | null;
  eps: number | null;
  dividendYield: number | null;
  beta: number;
  high52w: number;
  low52w: number;
  priceToBook: number | null;
  priceToSales: number | null;
  debtToEquity: number | null;
  roe: number | null;
  revenueGrowth: number | null;
  earningsGrowth: number | null;
  sector: string;
  industry: string;
  exchange: string;
  country: string;
}

export interface ScreenerFilter {
  sector?: string;
  industry?: string;
  exchange?: string;
  country?: string;
  minMarketCap?: number;
  maxMarketCap?: number;
  minPrice?: number;
  maxPrice?: number;
  minPe?: number;
  maxPe?: number;
  minDividendYield?: number;
  minBeta?: number;
  maxBeta?: number;
  minRevenueGrowth?: number;
  minEarningsGrowth?: number;
  sortBy?: keyof ScreenerResult;
  sortDir?: 'asc' | 'desc';
  limit?: number;
}

// ─── Earnings ────────────────────────────────────────────────────────────────

export interface EarningsData {
  date: string;
  quarter: string;
  epsEstimate: number | null;
  epsActual: number | null;
  surprise: number | null;
  surprisePercent: number | null;
  revenueEstimate: number | null;
  revenueActual: number | null;
}

export interface EarningsCalendarEntry {
  symbol: string;
  name: string;
  reportDate: string;
  /** 'BMO' = before market open, 'AMC' = after market close */
  timing: 'BMO' | 'AMC' | 'Unknown';
  epsEstimate: number | null;
  revenueEstimate: number | null;
}

// ─── Analyst Ratings ─────────────────────────────────────────────────────────

export interface AnalystRating {
  symbol: string;
  rating: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';
  targetPrice: number;
  targetPriceLow: number;
  targetPriceHigh: number;
  numAnalysts: number;
  strongBuy: number;
  buy: number;
  hold: number;
  sell: number;
  strongSell: number;
  lastUpdated: string;
}

// ─── News ─────────────────────────────────────────────────────────────────────

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  summary: string;
  image: string | null;
  relatedTickers: string[];
  sentiment: 'positive' | 'negative' | 'neutral';
}

// ─── Macro Data ───────────────────────────────────────────────────────────────

export interface TreasuryYield {
  maturity: string;
  /** E.g. "1M", "3M", "6M", "1Y", "2Y", "5Y", "10Y", "30Y" */
  label: string;
  yield: number;
  previousYield: number;
  change: number;
}

export interface CommodityPrice {
  name: string;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  unit: string;
  exchange: string;
}

export interface ForexRate {
  pair: string;
  baseCurrency: string;
  quoteCurrency: string;
  rate: number;
  change: number;
  changePercent: number;
}

export interface CryptoPrice {
  name: string;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  marketCap: number;
  volume24h: number;
}

export interface SectorPerformance {
  sector: string;
  etfSymbol: string;
  changePercent: number;
  ytdChangePercent: number;
  marketCap: number;
  volume: number;
}

// ─── Options ─────────────────────────────────────────────────────────────────

export interface OptionsContract {
  strike: number;
  expiration: string;
  bid: number;
  ask: number;
  last: number;
  volume: number;
  openInterest: number;
  impliedVolatility: number;
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  inTheMoney: boolean;
}

export interface OptionsChain {
  symbol: string;
  expirations: string[];
  calls: OptionsContract[];
  puts: OptionsContract[];
  underlyingPrice: number;
}

// ─── Economic Calendar ────────────────────────────────────────────────────────

export interface EconomicEvent {
  id: string;
  date: string;
  time: string;
  event: string;
  country: string;
  /** 'high' | 'medium' | 'low' */
  impact: 'high' | 'medium' | 'low';
  actual: string | null;
  estimate: string | null;
  previous: string | null;
  unit: string;
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface SearchResult {
  symbol: string;
  name: string;
  exchange: string;
  type: 'stock' | 'etf' | 'index' | 'crypto' | 'forex' | 'future';
  sector?: string;
}

// ─── Market Summary ───────────────────────────────────────────────────────────

export interface MarketSummary {
  indices: MarketIndex[];
  usIndices: MarketIndex[];
  internationalIndices: MarketIndex[];
  topGainers: StockQuote[];
  topLosers: StockQuote[];
  mostActive: StockQuote[];
  sectorPerformance: SectorPerformance[];
  treasuryYields: TreasuryYield[];
  commodities: CommodityPrice[];
  forex: ForexRate[];
  crypto: CryptoPrice[];
  vix: MarketIndex;
}

// ─── SEC Filings ──────────────────────────────────────────────────────────────

/**
 * One SEC filing in a company's recent submission history. Shape is derived
 * from SEC's `data.sec.gov/submissions/CIK{cik}.json` parallel-array response.
 */
export interface SecFilingSummary {
  /** Filing form type, e.g. "10-K", "10-Q", "8-K", "DEF 14A". */
  form: string;
  /** Date the filing was submitted to SEC, ISO YYYY-MM-DD. */
  filingDate: string;
  /** Fiscal period end the filing covers (empty string for non-periodic forms). */
  reportDate: string;
  /** Accession number, e.g. "0001564590-26-004371". */
  accession: string;
  /** Primary-document filename on SEC's archive. */
  primaryDoc: string;
  /** Short human-readable label, e.g. "Annual Report". */
  description: string;
  /** Direct URL to the primary document on sec.gov. */
  url: string;
}
