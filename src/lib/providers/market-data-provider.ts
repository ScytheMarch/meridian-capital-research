import type {
  MarketSummary,
  StockQuote,
  StockProfile,
  HistoricalPrice,
  FinancialStatement,
  BalanceSheetItem,
  CashFlowItem,
  EarningsData,
  AnalystRating,
  NewsItem,
  ScreenerResult,
  ScreenerFilter,
  TreasuryYield,
  CommodityPrice,
  ForexRate,
  CryptoPrice,
  SectorPerformance,
  OptionsChain,
  EconomicEvent,
  EarningsCalendarEntry,
  SearchResult,
} from './types';

import {
  usIndices,
  internationalIndices,
  vixIndex,
  treasuryYields,
  commodities,
  forexRates,
  cryptoPrices,
  sectorPerformance,
  stockProfiles,
  topGainers,
  topLosers,
  mostActive,
  screenerResults,
  financialStatements,
  balanceSheets,
  cashFlowStatements,
  analystRatings,
  earningsHistory,
  earningsCalendar,
  newsItems,
  economicCalendar,
  aaplOptionsChain,
  generateHistoricalPrices,
  searchStocks,
} from './sample-market-data';

// ─── Interface ────────────────────────────────────────────────────────────────

export interface MarketDataProvider {
  getMarketSummary(): Promise<MarketSummary>;
  getQuote(symbol: string): Promise<StockQuote | null>;
  getProfile(symbol: string): Promise<StockProfile | null>;
  getHistoricalPrices(symbol: string, days?: number): Promise<HistoricalPrice[]>;
  getFinancials(symbol: string): Promise<FinancialStatement[]>;
  getBalanceSheet(symbol: string): Promise<BalanceSheetItem[]>;
  getCashFlow(symbol: string): Promise<CashFlowItem[]>;
  getEarningsHistory(symbol: string): Promise<EarningsData[]>;
  getAnalystRating(symbol: string): Promise<AnalystRating | null>;
  getNews(symbol?: string): Promise<NewsItem[]>;
  getScreenerResults(filter?: ScreenerFilter): Promise<ScreenerResult[]>;
  getTreasuryYields(): Promise<TreasuryYield[]>;
  getCommodities(): Promise<CommodityPrice[]>;
  getForex(): Promise<ForexRate[]>;
  getCrypto(): Promise<CryptoPrice[]>;
  getSectorPerformance(): Promise<SectorPerformance[]>;
  getOptionsChain(symbol: string): Promise<OptionsChain | null>;
  getEconomicCalendar(): Promise<EconomicEvent[]>;
  getEarningsCalendar(): Promise<EarningsCalendarEntry[]>;
  search(query: string): Promise<SearchResult[]>;
}

// ─── Simulated Network Delay ──────────────────────────────────────────────────

function delay(ms = 80): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── SampleDataProvider ───────────────────────────────────────────────────────

class SampleDataProvider implements MarketDataProvider {
  // Build a combined quote lookup from all the quote-like collections
  private readonly quoteMap: Map<string, StockQuote>;

  constructor() {
    this.quoteMap = new Map<string, StockQuote>();

    const allQuotes: StockQuote[] = [
      ...Object.values(stockProfiles),
      ...topGainers,
      ...topLosers,
      ...mostActive,
      ...screenerResults.map((r): StockQuote => ({
        symbol: r.symbol,
        name: r.name,
        price: r.price,
        change: r.change,
        changePercent: r.changePercent,
        volume: r.volume,
        marketCap: r.marketCap,
        pe: r.pe,
        eps: r.eps,
        high52w: r.high52w,
        low52w: r.low52w,
        dayHigh: r.high52w * 0.98,
        dayLow: r.low52w * 1.02,
        open: r.price - r.change * 0.8,
        previousClose: r.price - r.change,
        exchange: r.exchange,
        sector: r.sector,
        industry: r.industry,
      })),
    ];

    for (const q of allQuotes) {
      // stockProfiles take precedence (most complete)
      if (!this.quoteMap.has(q.symbol)) {
        this.quoteMap.set(q.symbol, q);
      }
    }
  }

  async getMarketSummary(): Promise<MarketSummary> {
    await delay(60);
    return {
      indices: [...usIndices, ...internationalIndices],
      usIndices,
      internationalIndices,
      topGainers,
      topLosers,
      mostActive,
      sectorPerformance,
      treasuryYields,
      commodities,
      forex: forexRates,
      crypto: cryptoPrices,
      vix: vixIndex,
    };
  }

  async getQuote(symbol: string): Promise<StockQuote | null> {
    await delay(40);
    return this.quoteMap.get(symbol.toUpperCase()) ?? null;
  }

  async getProfile(symbol: string): Promise<StockProfile | null> {
    await delay(50);
    return stockProfiles[symbol.toUpperCase()] ?? null;
  }

  async getHistoricalPrices(symbol: string, days = 252): Promise<HistoricalPrice[]> {
    await delay(80);
    const quote = this.quoteMap.get(symbol.toUpperCase());
    const basePrice = quote?.price ?? 100;

    // Use consistent volatility by ticker category
    const profile = stockProfiles[symbol.toUpperCase()];
    const beta = (screenerResults.find((r) => r.symbol === symbol.toUpperCase())?.beta) ?? 1.0;
    const volatility = 0.012 + (beta - 1) * 0.006;

    return generateHistoricalPrices(basePrice, days, volatility);
  }

  async getFinancials(symbol: string): Promise<FinancialStatement[]> {
    await delay(60);
    return financialStatements[symbol.toUpperCase()] ?? [];
  }

  async getBalanceSheet(symbol: string): Promise<BalanceSheetItem[]> {
    await delay(60);
    return balanceSheets[symbol.toUpperCase()] ?? [];
  }

  async getCashFlow(symbol: string): Promise<CashFlowItem[]> {
    await delay(60);
    return cashFlowStatements[symbol.toUpperCase()] ?? [];
  }

  async getEarningsHistory(symbol: string): Promise<EarningsData[]> {
    await delay(50);
    return earningsHistory[symbol.toUpperCase()] ?? [];
  }

  async getAnalystRating(symbol: string): Promise<AnalystRating | null> {
    await delay(40);
    return analystRatings[symbol.toUpperCase()] ?? null;
  }

  async getNews(symbol?: string): Promise<NewsItem[]> {
    await delay(60);
    if (!symbol) return newsItems;
    const sym = symbol.toUpperCase();
    return newsItems.filter((n) => n.relatedTickers.includes(sym));
  }

  async getScreenerResults(filter?: ScreenerFilter): Promise<ScreenerResult[]> {
    await delay(80);
    let results = [...screenerResults];

    if (!filter) return results;

    // Apply filters
    if (filter.sector) {
      results = results.filter((r) => r.sector === filter.sector);
    }
    if (filter.industry) {
      results = results.filter((r) => r.industry === filter.industry);
    }
    if (filter.exchange) {
      results = results.filter((r) => r.exchange === filter.exchange);
    }
    if (filter.country) {
      results = results.filter((r) => r.country === filter.country);
    }
    if (filter.minMarketCap !== undefined) {
      results = results.filter((r) => r.marketCap >= filter.minMarketCap!);
    }
    if (filter.maxMarketCap !== undefined) {
      results = results.filter((r) => r.marketCap <= filter.maxMarketCap!);
    }
    if (filter.minPrice !== undefined) {
      results = results.filter((r) => r.price >= filter.minPrice!);
    }
    if (filter.maxPrice !== undefined) {
      results = results.filter((r) => r.price <= filter.maxPrice!);
    }
    if (filter.minPe !== undefined) {
      results = results.filter((r) => r.pe !== null && r.pe >= filter.minPe!);
    }
    if (filter.maxPe !== undefined) {
      results = results.filter((r) => r.pe !== null && r.pe <= filter.maxPe!);
    }
    if (filter.minDividendYield !== undefined) {
      results = results.filter(
        (r) => r.dividendYield !== null && r.dividendYield >= filter.minDividendYield!,
      );
    }
    if (filter.minBeta !== undefined) {
      results = results.filter((r) => r.beta >= filter.minBeta!);
    }
    if (filter.maxBeta !== undefined) {
      results = results.filter((r) => r.beta <= filter.maxBeta!);
    }
    if (filter.minRevenueGrowth !== undefined) {
      results = results.filter(
        (r) => r.revenueGrowth !== null && r.revenueGrowth >= filter.minRevenueGrowth!,
      );
    }
    if (filter.minEarningsGrowth !== undefined) {
      results = results.filter(
        (r) => r.earningsGrowth !== null && r.earningsGrowth >= filter.minEarningsGrowth!,
      );
    }

    // Sort
    if (filter.sortBy) {
      const key = filter.sortBy;
      const dir = filter.sortDir === 'asc' ? 1 : -1;
      results.sort((a, b) => {
        const av = a[key] as number | null;
        const bv = b[key] as number | null;
        if (av === null && bv === null) return 0;
        if (av === null) return 1;
        if (bv === null) return -1;
        return (av > bv ? 1 : av < bv ? -1 : 0) * dir;
      });
    }

    // Limit
    if (filter.limit !== undefined) {
      results = results.slice(0, filter.limit);
    }

    return results;
  }

  async getTreasuryYields(): Promise<TreasuryYield[]> {
    await delay(40);
    return treasuryYields;
  }

  async getCommodities(): Promise<CommodityPrice[]> {
    await delay(40);
    return commodities;
  }

  async getForex(): Promise<ForexRate[]> {
    await delay(40);
    return forexRates;
  }

  async getCrypto(): Promise<CryptoPrice[]> {
    await delay(40);
    return cryptoPrices;
  }

  async getSectorPerformance(): Promise<SectorPerformance[]> {
    await delay(40);
    return sectorPerformance;
  }

  async getOptionsChain(symbol: string): Promise<OptionsChain | null> {
    await delay(80);
    if (symbol.toUpperCase() === 'AAPL') return aaplOptionsChain;
    // For other symbols, generate a synthetic chain based on their price
    const quote = this.quoteMap.get(symbol.toUpperCase());
    if (!quote) return null;

    const underlyingPrice = quote.price;
    const exp1 = '2024-04-19';
    const exp2 = '2024-05-17';
    const exps = [exp1, exp2];

    // Build strikes around ATM
    const atmStrike = Math.round(underlyingPrice / 5) * 5;
    const strikeStep = underlyingPrice > 200 ? 5 : underlyingPrice > 50 ? 2.5 : 1;
    const strikes = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(
      (n) => Math.round((atmStrike + n * strikeStep) * 100) / 100,
    );

    const calls: import('./types').OptionsContract[] = [];
    const puts: import('./types').OptionsContract[] = [];

    for (const exp of exps) {
      for (const strike of strikes) {
        const isITMCall = strike < underlyingPrice;
        const isITMPut = strike > underlyingPrice;
        const daysToExp = exp === exp1 ? 11 : 39;
        const timeDecay = Math.sqrt(daysToExp / 252);
        const iv = 0.25 + Math.abs((underlyingPrice - strike) / underlyingPrice) * 0.3;
        const delta = Math.max(0.01, Math.min(0.99, 0.5 + ((underlyingPrice - strike) / underlyingPrice) * 3));
        const gamma = 0.02;
        const theta = -iv * underlyingPrice * gamma * 0.4;
        const vega = underlyingPrice * gamma * timeDecay * 100;

        const callIntrinsic = Math.max(0, underlyingPrice - strike);
        const putIntrinsic = Math.max(0, strike - underlyingPrice);
        const timeVal = iv * underlyingPrice * timeDecay * 0.4;
        const callMid = Math.max(0.01, callIntrinsic + timeVal);
        const putMid = Math.max(0.01, putIntrinsic + timeVal);
        const spread = callMid * 0.03;

        calls.push({
          strike, expiration: exp,
          bid: Math.round((callMid - spread) * 100) / 100,
          ask: Math.round((callMid + spread) * 100) / 100,
          last: Math.round(callMid * 100) / 100,
          volume: Math.round(100 + Math.random() * 2000),
          openInterest: Math.round(200 + Math.random() * 5000),
          impliedVolatility: Math.round(iv * 10000) / 100,
          delta: Math.round(delta * 1000) / 1000,
          gamma: Math.round(gamma * 10000) / 10000,
          theta: Math.round(theta * 1000) / 1000,
          vega: Math.round(vega * 1000) / 1000,
          inTheMoney: isITMCall,
        });
        puts.push({
          strike, expiration: exp,
          bid: Math.round((putMid - spread) * 100) / 100,
          ask: Math.round((putMid + spread) * 100) / 100,
          last: Math.round(putMid * 100) / 100,
          volume: Math.round(100 + Math.random() * 2000),
          openInterest: Math.round(200 + Math.random() * 5000),
          impliedVolatility: Math.round(iv * 10000) / 100,
          delta: Math.round((delta - 1) * 1000) / 1000,
          gamma: Math.round(gamma * 10000) / 10000,
          theta: Math.round(theta * 1000) / 1000,
          vega: Math.round(vega * 1000) / 1000,
          inTheMoney: isITMPut,
        });
      }
    }

    return { symbol: symbol.toUpperCase(), expirations: exps, calls, puts, underlyingPrice };
  }

  async getEconomicCalendar(): Promise<EconomicEvent[]> {
    await delay(40);
    return economicCalendar;
  }

  async getEarningsCalendar(): Promise<EarningsCalendarEntry[]> {
    await delay(40);
    return earningsCalendar;
  }

  async search(query: string): Promise<SearchResult[]> {
    await delay(30);
    return searchStocks(query);
  }
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export { SampleDataProvider };
export {
  YahooMarketDataProvider,
  MarketDataUnavailableError,
} from './yahoo-market-data-provider';

// ─── Singleton Export ─────────────────────────────────────────────────────────
//
// Default: live Yahoo-backed provider. Set NEXT_PUBLIC_USE_LIVE_DATA=0 in
// .env.local to force sample data (offline dev, deterministic tests, etc.).
// Note: NEXT_PUBLIC_* env vars are inlined at build time, so the selection is
// baked into the bundle — to flip modes, restart `npm run dev`.

import { YahooMarketDataProvider } from './yahoo-market-data-provider';

const useLiveData = process.env.NEXT_PUBLIC_USE_LIVE_DATA !== '0';

export const marketData: MarketDataProvider = useLiveData
  ? new YahooMarketDataProvider()
  : new SampleDataProvider();
