import type {
  MarketIndex,
  StockQuote,
  StockProfile,
  FinancialStatement,
  BalanceSheetItem,
  CashFlowItem,
  HistoricalPrice,
  ScreenerResult,
  EarningsData,
  EarningsCalendarEntry,
  AnalystRating,
  NewsItem,
  TreasuryYield,
  CommodityPrice,
  ForexRate,
  CryptoPrice,
  SectorPerformance,
  OptionsContract,
  OptionsChain,
  EconomicEvent,
  SearchResult,
} from './types';

// ─── US Indices ───────────────────────────────────────────────────────────────

export const usIndices: MarketIndex[] = [
  {
    name: 'S&P 500',
    symbol: '^GSPC',
    value: 5421.03,
    change: 18.74,
    changePercent: 0.35,
    previousClose: 5402.29,
    dayHigh: 5432.15,
    dayLow: 5398.40,
    ytdChangePercent: 11.42,
    region: 'US',
  },
  {
    name: 'Dow Jones Industrial Average',
    symbol: '^DJI',
    value: 39847.21,
    change: -42.53,
    changePercent: -0.11,
    previousClose: 39889.74,
    dayHigh: 39954.80,
    dayLow: 39782.60,
    ytdChangePercent: 4.18,
    region: 'US',
  },
  {
    name: 'NASDAQ Composite',
    symbol: '^IXIC',
    value: 16920.79,
    change: 95.34,
    changePercent: 0.57,
    previousClose: 16825.45,
    dayHigh: 16948.22,
    dayLow: 16804.11,
    ytdChangePercent: 8.93,
    region: 'US',
  },
  {
    name: 'Russell 2000',
    symbol: '^RUT',
    value: 2052.16,
    change: -8.31,
    changePercent: -0.40,
    previousClose: 2060.47,
    dayHigh: 2071.88,
    dayLow: 2044.53,
    ytdChangePercent: 0.87,
    region: 'US',
  },
];

// ─── International Indices ────────────────────────────────────────────────────

export const internationalIndices: MarketIndex[] = [
  {
    name: 'FTSE 100',
    symbol: '^FTSE',
    value: 7648.30,
    change: 22.10,
    changePercent: 0.29,
    previousClose: 7626.20,
    dayHigh: 7661.45,
    dayLow: 7618.90,
    ytdChangePercent: 3.74,
    region: 'Europe',
  },
  {
    name: 'DAX',
    symbol: '^GDAXI',
    value: 18234.56,
    change: 87.33,
    changePercent: 0.48,
    previousClose: 18147.23,
    dayHigh: 18267.80,
    dayLow: 18122.40,
    ytdChangePercent: 9.61,
    region: 'Europe',
  },
  {
    name: 'Nikkei 225',
    symbol: '^N225',
    value: 38512.40,
    change: -183.62,
    changePercent: -0.47,
    previousClose: 38696.02,
    dayHigh: 38754.10,
    dayLow: 38456.20,
    ytdChangePercent: 14.82,
    region: 'Asia',
  },
  {
    name: 'Hang Seng Index',
    symbol: '^HSI',
    value: 17203.57,
    change: 128.44,
    changePercent: 0.75,
    previousClose: 17075.13,
    dayHigh: 17251.80,
    dayLow: 17064.30,
    ytdChangePercent: 5.23,
    region: 'Asia',
  },
  {
    name: 'Shanghai Composite',
    symbol: '000001.SS',
    value: 3104.82,
    change: -12.47,
    changePercent: -0.40,
    previousClose: 3117.29,
    dayHigh: 3124.60,
    dayLow: 3096.40,
    ytdChangePercent: 2.15,
    region: 'Asia',
  },
  {
    name: 'CAC 40',
    symbol: '^FCHI',
    value: 7512.34,
    change: 41.22,
    changePercent: 0.55,
    previousClose: 7471.12,
    dayHigh: 7528.90,
    dayLow: 7462.30,
    ytdChangePercent: 7.88,
    region: 'Europe',
  },
  {
    name: 'EURO STOXX 600',
    symbol: '^STOXX',
    value: 511.24,
    change: 2.18,
    changePercent: 0.43,
    previousClose: 509.06,
    dayHigh: 512.80,
    dayLow: 508.20,
    ytdChangePercent: 6.93,
    region: 'Europe',
  },
];

// ─── VIX ──────────────────────────────────────────────────────────────────────

export const vixIndex: MarketIndex = {
  name: 'CBOE Volatility Index',
  symbol: '^VIX',
  value: 14.52,
  change: -0.38,
  changePercent: -2.55,
  previousClose: 14.90,
  dayHigh: 15.24,
  dayLow: 14.21,
  ytdChangePercent: -8.40,
  region: 'US',
};

// ─── Treasury Yields ──────────────────────────────────────────────────────────

export const treasuryYields: TreasuryYield[] = [
  { maturity: '1M',  label: '1 Month',   yield: 5.30, previousYield: 5.31, change: -0.01 },
  { maturity: '3M',  label: '3 Month',   yield: 5.25, previousYield: 5.24, change:  0.01 },
  { maturity: '6M',  label: '6 Month',   yield: 5.18, previousYield: 5.20, change: -0.02 },
  { maturity: '1Y',  label: '1 Year',    yield: 5.05, previousYield: 5.07, change: -0.02 },
  { maturity: '2Y',  label: '2 Year',    yield: 4.72, previousYield: 4.75, change: -0.03 },
  { maturity: '3Y',  label: '3 Year',    yield: 4.45, previousYield: 4.47, change: -0.02 },
  { maturity: '5Y',  label: '5 Year',    yield: 4.28, previousYield: 4.30, change: -0.02 },
  { maturity: '7Y',  label: '7 Year',    yield: 4.32, previousYield: 4.34, change: -0.02 },
  { maturity: '10Y', label: '10 Year',   yield: 4.38, previousYield: 4.41, change: -0.03 },
  { maturity: '20Y', label: '20 Year',   yield: 4.65, previousYield: 4.67, change: -0.02 },
  { maturity: '30Y', label: '30 Year',   yield: 4.52, previousYield: 4.54, change: -0.02 },
];

// ─── Commodities ──────────────────────────────────────────────────────────────

export const commodities: CommodityPrice[] = [
  {
    name: 'Gold',
    symbol: 'GC=F',
    price: 2342.80,
    change: 12.40,
    changePercent: 0.53,
    unit: 'USD/oz',
    exchange: 'COMEX',
  },
  {
    name: 'Silver',
    symbol: 'SI=F',
    price: 29.52,
    change: 0.31,
    changePercent: 1.06,
    unit: 'USD/oz',
    exchange: 'COMEX',
  },
  {
    name: 'WTI Crude Oil',
    symbol: 'CL=F',
    price: 78.14,
    change: -0.62,
    changePercent: -0.79,
    unit: 'USD/bbl',
    exchange: 'NYMEX',
  },
  {
    name: 'Brent Crude Oil',
    symbol: 'BZ=F',
    price: 82.37,
    change: -0.44,
    changePercent: -0.53,
    unit: 'USD/bbl',
    exchange: 'ICE',
  },
  {
    name: 'Natural Gas',
    symbol: 'NG=F',
    price: 2.452,
    change: 0.038,
    changePercent: 1.57,
    unit: 'USD/MMBtu',
    exchange: 'NYMEX',
  },
  {
    name: 'Copper',
    symbol: 'HG=F',
    price: 4.521,
    change: 0.043,
    changePercent: 0.96,
    unit: 'USD/lb',
    exchange: 'COMEX',
  },
];

// ─── Forex ────────────────────────────────────────────────────────────────────

export const forexRates: ForexRate[] = [
  { pair: 'EUR/USD', baseCurrency: 'EUR', quoteCurrency: 'USD', rate: 1.0845, change:  0.0012, changePercent:  0.11 },
  { pair: 'GBP/USD', baseCurrency: 'GBP', quoteCurrency: 'USD', rate: 1.2640, change:  0.0028, changePercent:  0.22 },
  { pair: 'USD/JPY', baseCurrency: 'USD', quoteCurrency: 'JPY', rate: 154.20, change: -0.34,   changePercent: -0.22 },
  { pair: 'USD/CHF', baseCurrency: 'USD', quoteCurrency: 'CHF', rate: 0.9050, change: -0.0018, changePercent: -0.20 },
  { pair: 'AUD/USD', baseCurrency: 'AUD', quoteCurrency: 'USD', rate: 0.6620, change:  0.0009, changePercent:  0.14 },
  { pair: 'USD/CAD', baseCurrency: 'USD', quoteCurrency: 'CAD', rate: 1.3680, change:  0.0022, changePercent:  0.16 },
];

// ─── Crypto ───────────────────────────────────────────────────────────────────

export const cryptoPrices: CryptoPrice[] = [
  {
    name: 'Bitcoin',
    symbol: 'BTC',
    price: 67_482.50,
    change: 1_243.20,
    changePercent: 1.88,
    marketCap: 1_327_400_000_000,
    volume24h: 28_940_000_000,
  },
  {
    name: 'Ethereum',
    symbol: 'ETH',
    price: 3_352.40,
    change: -42.60,
    changePercent: -1.25,
    marketCap: 402_800_000_000,
    volume24h: 14_620_000_000,
  },
  {
    name: 'BNB',
    symbol: 'BNB',
    price: 592.30,
    change: 8.40,
    changePercent: 1.44,
    marketCap: 86_200_000_000,
    volume24h: 1_840_000_000,
  },
  {
    name: 'Solana',
    symbol: 'SOL',
    price: 174.80,
    change: 3.20,
    changePercent: 1.86,
    marketCap: 80_600_000_000,
    volume24h: 3_210_000_000,
  },
];

// ─── Sector Performance ───────────────────────────────────────────────────────

export const sectorPerformance: SectorPerformance[] = [
  { sector: 'Information Technology', etfSymbol: 'XLK',  changePercent:  0.82, ytdChangePercent: 12.40, marketCap: 14_200_000_000_000, volume: 48_300_000 },
  { sector: 'Health Care',            etfSymbol: 'XLV',  changePercent:  0.31, ytdChangePercent:  6.20, marketCap:  5_900_000_000_000, volume: 21_100_000 },
  { sector: 'Financials',             etfSymbol: 'XLF',  changePercent:  0.18, ytdChangePercent:  8.70, marketCap:  7_800_000_000_000, volume: 62_400_000 },
  { sector: 'Consumer Discretionary', etfSymbol: 'XLY',  changePercent:  0.44, ytdChangePercent:  4.10, marketCap:  4_100_000_000_000, volume: 16_700_000 },
  { sector: 'Communication Services', etfSymbol: 'XLC',  changePercent:  0.67, ytdChangePercent: 14.80, marketCap:  4_600_000_000_000, volume: 19_200_000 },
  { sector: 'Industrials',            etfSymbol: 'XLI',  changePercent: -0.12, ytdChangePercent:  5.90, marketCap:  4_800_000_000_000, volume: 24_500_000 },
  { sector: 'Consumer Staples',       etfSymbol: 'XLP',  changePercent: -0.22, ytdChangePercent:  1.30, marketCap:  3_400_000_000_000, volume: 18_900_000 },
  { sector: 'Energy',                 etfSymbol: 'XLE',  changePercent: -0.48, ytdChangePercent:  9.60, marketCap:  3_200_000_000_000, volume: 31_200_000 },
  { sector: 'Real Estate',            etfSymbol: 'XLRE', changePercent: -0.35, ytdChangePercent: -3.40, marketCap:  1_200_000_000_000, volume: 12_100_000 },
  { sector: 'Materials',              etfSymbol: 'XLB',  changePercent:  0.09, ytdChangePercent:  4.20, marketCap:  2_100_000_000_000, volume: 10_800_000 },
  { sector: 'Utilities',              etfSymbol: 'XLU',  changePercent: -0.15, ytdChangePercent: -1.80, marketCap:  1_500_000_000_000, volume: 14_300_000 },
];

// ─── Stock Profiles ───────────────────────────────────────────────────────────

export const stockProfiles: Record<string, StockProfile> = {
  AAPL: {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 189.30,
    change: 1.24,
    changePercent: 0.66,
    volume: 54_320_000,
    marketCap: 2_910_000_000_000,
    pe: 29.4,
    eps: 6.43,
    high52w: 199.62,
    low52w: 164.08,
    dayHigh: 190.54,
    dayLow: 187.68,
    open: 187.92,
    previousClose: 188.06,
    exchange: 'NASDAQ',
    sector: 'Information Technology',
    industry: 'Consumer Electronics',
    description:
      'Apple Inc. designs, manufactures, and markets smartphones, personal computers, tablets, wearables, and accessories worldwide. The company offers iPhone, Mac, iPad, and wearable product lines, as well as services including App Store, Apple Music, iCloud, Apple TV+, and Apple Pay.',
    website: 'https://www.apple.com',
    ceo: 'Timothy D. Cook',
    employees: 161_000,
    fullTimeEmployees: 161_000,
    ipoDate: '1980-12-12',
    founded: '1976',
    country: 'US',
    address: 'One Apple Park Way, Cupertino, CA 95014',
  },
  MSFT: {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    price: 414.67,
    change: 3.82,
    changePercent: 0.93,
    volume: 22_140_000,
    marketCap: 3_085_000_000_000,
    pe: 36.8,
    eps: 11.27,
    high52w: 430.82,
    low52w: 309.45,
    dayHigh: 416.34,
    dayLow: 410.88,
    open: 411.22,
    previousClose: 410.85,
    exchange: 'NASDAQ',
    sector: 'Information Technology',
    industry: 'Software—Infrastructure',
    description:
      'Microsoft Corporation develops, licenses, and supports software, services, devices, and solutions worldwide. The company segments include Productivity and Business Processes, Intelligent Cloud, and More Personal Computing, offering products such as Office 365, Azure, Windows, Xbox, and LinkedIn.',
    website: 'https://www.microsoft.com',
    ceo: 'Satya Nadella',
    employees: 221_000,
    fullTimeEmployees: 221_000,
    ipoDate: '1986-03-13',
    founded: '1975',
    country: 'US',
    address: 'One Microsoft Way, Redmond, WA 98052',
  },
  GOOGL: {
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    price: 173.92,
    change: 2.14,
    changePercent: 1.25,
    volume: 20_880_000,
    marketCap: 2_170_000_000_000,
    pe: 26.2,
    eps: 6.64,
    high52w: 180.25,
    low52w: 120.21,
    dayHigh: 174.80,
    dayLow: 171.44,
    open: 171.78,
    previousClose: 171.78,
    exchange: 'NASDAQ',
    sector: 'Communication Services',
    industry: 'Internet Content & Information',
    description:
      "Alphabet Inc. provides online advertising services in the United States, Europe, the Middle East, Africa, the Asia-Pacific, Canada, and Latin America. It operates through Google Services, Google Cloud, and Other Bets segments, offering search, maps, Gmail, YouTube, Android, Chrome, and cloud computing services.",
    website: 'https://abc.xyz',
    ceo: 'Sundar Pichai',
    employees: 182_502,
    fullTimeEmployees: 182_502,
    ipoDate: '2004-08-19',
    founded: '1998',
    country: 'US',
    address: '1600 Amphitheatre Parkway, Mountain View, CA 94043',
  },
  AMZN: {
    symbol: 'AMZN',
    name: 'Amazon.com, Inc.',
    price: 182.40,
    change: -0.88,
    changePercent: -0.48,
    volume: 38_210_000,
    marketCap: 1_900_000_000_000,
    pe: 52.1,
    eps: 3.50,
    high52w: 191.70,
    low52w: 118.35,
    dayHigh: 184.22,
    dayLow: 181.14,
    open: 183.10,
    previousClose: 183.28,
    exchange: 'NASDAQ',
    sector: 'Consumer Discretionary',
    industry: 'Internet Retail',
    description:
      'Amazon.com, Inc. engages in the retail sale of consumer products and subscriptions through online and physical stores in North America and internationally. It operates through three segments: North America, International, and Amazon Web Services (AWS), offering e-commerce, cloud computing, digital streaming, and artificial intelligence solutions.',
    website: 'https://www.amazon.com',
    ceo: 'Andrew R. Jassy',
    employees: 1_525_000,
    fullTimeEmployees: 1_525_000,
    ipoDate: '1997-05-15',
    founded: '1994',
    country: 'US',
    address: '410 Terry Avenue North, Seattle, WA 98109',
  },
  NVDA: {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    price: 875.40,
    change: 22.34,
    changePercent: 2.62,
    volume: 43_180_000,
    marketCap: 2_158_000_000_000,
    pe: 74.2,
    eps: 11.80,
    high52w: 974.00,
    low52w: 373.28,
    dayHigh: 882.64,
    dayLow: 852.10,
    open: 855.22,
    previousClose: 853.06,
    exchange: 'NASDAQ',
    sector: 'Information Technology',
    industry: 'Semiconductors',
    description:
      'NVIDIA Corporation provides graphics, computing, and networking solutions in the United States, Taiwan, China, and internationally. The company operates through Graphics and Compute & Networking segments, offering GPUs for gaming, professional visualization, data center computing, and automotive platforms. It is a leader in AI accelerator chips.',
    website: 'https://www.nvidia.com',
    ceo: 'Jen-Hsun Huang',
    employees: 29_600,
    fullTimeEmployees: 29_600,
    ipoDate: '1999-01-22',
    founded: '1993',
    country: 'US',
    address: '2788 San Tomas Expressway, Santa Clara, CA 95051',
  },
  JPM: {
    symbol: 'JPM',
    name: 'JPMorgan Chase & Co.',
    price: 196.74,
    change: 0.52,
    changePercent: 0.26,
    volume: 9_840_000,
    marketCap: 568_000_000_000,
    pe: 11.8,
    eps: 16.68,
    high52w: 205.88,
    low52w: 135.19,
    dayHigh: 197.82,
    dayLow: 195.10,
    open: 196.30,
    previousClose: 196.22,
    exchange: 'NYSE',
    sector: 'Financials',
    industry: 'Diversified Banks',
    description:
      'JPMorgan Chase & Co. operates as a financial services company worldwide. The company operates through Consumer & Community Banking, Commercial Banking, Corporate & Investment Bank, and Asset & Wealth Management segments, offering investment banking, commercial banking, financial transaction processing, asset management, and private banking services.',
    website: 'https://www.jpmorganchase.com',
    ceo: 'James Dimon',
    employees: 309_926,
    fullTimeEmployees: 309_926,
    ipoDate: '1978-03-01',
    founded: '1799',
    country: 'US',
    address: '383 Madison Avenue, New York, NY 10179',
  },
  JNJ: {
    symbol: 'JNJ',
    name: 'Johnson & Johnson',
    price: 147.82,
    change: -0.38,
    changePercent: -0.26,
    volume: 6_720_000,
    marketCap: 355_800_000_000,
    pe: 14.2,
    eps: 10.41,
    high52w: 167.96,
    low52w: 143.13,
    dayHigh: 148.60,
    dayLow: 147.02,
    open: 148.24,
    previousClose: 148.20,
    exchange: 'NYSE',
    sector: 'Health Care',
    industry: 'Drug Manufacturers—General',
    description:
      'Johnson & Johnson researches, develops, manufactures, and sells various products in the health care field worldwide. The company operates through Innovative Medicine and MedTech segments, offering pharmaceuticals, medical devices, and surgical equipment. Its products include Stelara, Darzalex, Tremfya, and Invega.',
    website: 'https://www.jnj.com',
    ceo: 'Joaquin Duato',
    employees: 131_900,
    fullTimeEmployees: 131_900,
    ipoDate: '1944-09-25',
    founded: '1886',
    country: 'US',
    address: 'One Johnson & Johnson Plaza, New Brunswick, NJ 08933',
  },
  XOM: {
    symbol: 'XOM',
    name: 'Exxon Mobil Corporation',
    price: 118.42,
    change: -0.94,
    changePercent: -0.79,
    volume: 15_340_000,
    marketCap: 474_000_000_000,
    pe: 13.4,
    eps: 8.84,
    high52w: 123.75,
    low52w: 95.77,
    dayHigh: 119.88,
    dayLow: 117.92,
    open: 119.36,
    previousClose: 119.36,
    exchange: 'NYSE',
    sector: 'Energy',
    industry: 'Oil & Gas Integrated',
    description:
      'Exxon Mobil Corporation explores for and produces crude oil and natural gas in the United States and internationally. The company operates through Upstream, Energy Products, Chemical Products, and Specialty Products segments, offering refined petroleum products, lubricants, petrochemicals, and specialty products.',
    website: 'https://www.exxonmobil.com',
    ceo: 'Darren W. Woods',
    employees: 61_500,
    fullTimeEmployees: 61_500,
    ipoDate: '1970-01-02',
    founded: '1999',
    country: 'US',
    address: '22777 Springwoods Village Parkway, Spring, TX 77389',
  },
  META: {
    symbol: 'META',
    name: 'Meta Platforms, Inc.',
    price: 484.10,
    change: 6.32,
    changePercent: 1.32,
    volume: 13_220_000,
    marketCap: 1_238_000_000_000,
    pe: 26.8,
    eps: 18.06,
    high52w: 531.49,
    low52w: 274.38,
    dayHigh: 488.30,
    dayLow: 478.64,
    open: 479.10,
    previousClose: 477.78,
    exchange: 'NASDAQ',
    sector: 'Communication Services',
    industry: 'Internet Content & Information',
    description:
      'Meta Platforms, Inc. develops products that enable people to connect and share with friends and family through mobile devices, personal computers, virtual reality headsets, and wearables worldwide. The company operates through Family of Apps (Facebook, Instagram, WhatsApp, Messenger) and Reality Labs segments.',
    website: 'https://investor.fb.com',
    ceo: 'Mark Zuckerberg',
    employees: 67_317,
    fullTimeEmployees: 67_317,
    ipoDate: '2012-05-18',
    founded: '2004',
    country: 'US',
    address: '1 Hacker Way, Menlo Park, CA 94025',
  },
  TSLA: {
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    price: 172.63,
    change: -3.14,
    changePercent: -1.79,
    volume: 92_450_000,
    marketCap: 551_000_000_000,
    pe: 45.2,
    eps: 3.82,
    high52w: 299.29,
    low52w: 138.80,
    dayHigh: 177.22,
    dayLow: 171.40,
    open: 176.80,
    previousClose: 175.77,
    exchange: 'NASDAQ',
    sector: 'Consumer Discretionary',
    industry: 'Auto Manufacturers',
    description:
      'Tesla, Inc. designs, develops, manufactures, leases, and sells electric vehicles, energy generation and storage systems, and related services in the United States, China, and internationally. The company offers Model 3, Model X, Model S, Model Y, Cybertruck, and energy storage products such as Powerwall and Megapack.',
    website: 'https://www.tesla.com',
    ceo: 'Elon Musk',
    employees: 140_473,
    fullTimeEmployees: 140_473,
    ipoDate: '2010-06-29',
    founded: '2003',
    country: 'US',
    address: '1 Tesla Road, Austin, TX 78725',
  },
};

// ─── Top Gainers ──────────────────────────────────────────────────────────────

export const topGainers: StockQuote[] = [
  {
    symbol: 'SMCI',
    name: 'Super Micro Computer, Inc.',
    price: 892.40,
    change: 62.80,
    changePercent: 7.57,
    volume: 8_920_000,
    marketCap: 52_400_000_000,
    pe: 32.1,
    eps: 27.80,
    high52w: 1_229.00,
    low52w: 230.15,
    dayHigh: 898.60,
    dayLow: 831.44,
    open: 832.10,
    previousClose: 829.60,
    exchange: 'NASDAQ',
    sector: 'Information Technology',
    industry: 'Computer Hardware',
  },
  {
    symbol: 'ANET',
    name: 'Arista Networks, Inc.',
    price: 264.30,
    change: 14.22,
    changePercent: 5.69,
    volume: 3_140_000,
    marketCap: 83_200_000_000,
    pe: 44.6,
    eps: 5.93,
    high52w: 319.88,
    low52w: 164.38,
    dayHigh: 266.40,
    dayLow: 250.88,
    open: 251.10,
    previousClose: 250.08,
    exchange: 'NYSE',
    sector: 'Information Technology',
    industry: 'Computer Networking Products',
  },
  {
    symbol: 'CRWD',
    name: 'CrowdStrike Holdings, Inc.',
    price: 310.48,
    change: 13.82,
    changePercent: 4.66,
    volume: 4_280_000,
    marketCap: 74_800_000_000,
    pe: 78.4,
    eps: 3.96,
    high52w: 398.83,
    low52w: 184.40,
    dayHigh: 313.20,
    dayLow: 297.44,
    open: 298.10,
    previousClose: 296.66,
    exchange: 'NASDAQ',
    sector: 'Information Technology',
    industry: 'Software—Infrastructure',
  },
  {
    symbol: 'SQ',
    name: 'Block, Inc.',
    price: 74.82,
    change: 2.76,
    changePercent: 3.83,
    volume: 7_640_000,
    marketCap: 45_200_000_000,
    pe: 42.3,
    eps: 1.77,
    high52w: 91.42,
    low52w: 47.52,
    dayHigh: 75.60,
    dayLow: 72.22,
    open: 72.40,
    previousClose: 72.06,
    exchange: 'NYSE',
    sector: 'Financials',
    industry: 'Financial Technology & Payments',
  },
  {
    symbol: 'ABNB',
    name: 'Airbnb, Inc.',
    price: 163.20,
    change: 5.14,
    changePercent: 3.25,
    volume: 5_380_000,
    marketCap: 103_400_000_000,
    pe: 18.7,
    eps: 8.73,
    high52w: 172.94,
    low52w: 110.38,
    dayHigh: 164.80,
    dayLow: 157.88,
    open: 158.30,
    previousClose: 158.06,
    exchange: 'NASDAQ',
    sector: 'Consumer Discretionary',
    industry: 'Internet Content & Information',
  },
];

// ─── Top Losers ───────────────────────────────────────────────────────────────

export const topLosers: StockQuote[] = [
  {
    symbol: 'PFE',
    name: 'Pfizer Inc.',
    price: 25.84,
    change: -1.88,
    changePercent: -6.78,
    volume: 42_100_000,
    marketCap: 146_400_000_000,
    pe: 24.6,
    eps: 1.05,
    high52w: 34.76,
    low52w: 25.20,
    dayHigh: 27.32,
    dayLow: 25.66,
    open: 27.40,
    previousClose: 27.72,
    exchange: 'NYSE',
    sector: 'Health Care',
    industry: 'Drug Manufacturers—General',
  },
  {
    symbol: 'BA',
    name: 'The Boeing Company',
    price: 182.46,
    change: -9.24,
    changePercent: -4.82,
    volume: 14_320_000,
    marketCap: 112_800_000_000,
    pe: null,
    eps: -10.82,
    high52w: 267.54,
    low52w: 159.70,
    dayHigh: 191.80,
    dayLow: 181.22,
    open: 191.42,
    previousClose: 191.70,
    exchange: 'NYSE',
    sector: 'Industrials',
    industry: 'Aerospace & Defense',
  },
  {
    symbol: 'NKE',
    name: 'NIKE, Inc.',
    price: 91.42,
    change: -3.24,
    changePercent: -3.42,
    volume: 10_880_000,
    marketCap: 138_800_000_000,
    pe: 22.4,
    eps: 4.08,
    high52w: 119.91,
    low52w: 70.75,
    dayHigh: 94.80,
    dayLow: 90.88,
    open: 94.80,
    previousClose: 94.66,
    exchange: 'NYSE',
    sector: 'Consumer Discretionary',
    industry: 'Footwear & Accessories',
  },
  {
    symbol: 'SNAP',
    name: 'Snap Inc.',
    price: 10.24,
    change: -0.32,
    changePercent: -3.03,
    volume: 29_400_000,
    marketCap: 16_800_000_000,
    pe: null,
    eps: -0.52,
    high52w: 17.90,
    low52w: 8.28,
    dayHigh: 10.64,
    dayLow: 10.08,
    open: 10.62,
    previousClose: 10.56,
    exchange: 'NYSE',
    sector: 'Communication Services',
    industry: 'Internet Content & Information',
  },
  {
    symbol: 'COIN',
    name: 'Coinbase Global, Inc.',
    price: 218.60,
    change: -5.22,
    changePercent: -2.33,
    volume: 8_940_000,
    marketCap: 54_200_000_000,
    pe: 32.8,
    eps: 6.67,
    high52w: 283.50,
    low52w: 60.00,
    dayHigh: 225.40,
    dayLow: 217.40,
    open: 224.80,
    previousClose: 223.82,
    exchange: 'NASDAQ',
    sector: 'Financials',
    industry: 'Financial Technology & Payments',
  },
];

// ─── Most Active ──────────────────────────────────────────────────────────────

export const mostActive: StockQuote[] = [
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    price: 875.40,
    change: 22.34,
    changePercent: 2.62,
    volume: 43_180_000,
    marketCap: 2_158_000_000_000,
    pe: 74.2,
    eps: 11.80,
    high52w: 974.00,
    low52w: 373.28,
    dayHigh: 882.64,
    dayLow: 852.10,
    open: 855.22,
    previousClose: 853.06,
    exchange: 'NASDAQ',
    sector: 'Information Technology',
    industry: 'Semiconductors',
  },
  {
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    price: 172.63,
    change: -3.14,
    changePercent: -1.79,
    volume: 92_450_000,
    marketCap: 551_000_000_000,
    pe: 45.2,
    eps: 3.82,
    high52w: 299.29,
    low52w: 138.80,
    dayHigh: 177.22,
    dayLow: 171.40,
    open: 176.80,
    previousClose: 175.77,
    exchange: 'NASDAQ',
    sector: 'Consumer Discretionary',
    industry: 'Auto Manufacturers',
  },
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 189.30,
    change: 1.24,
    changePercent: 0.66,
    volume: 54_320_000,
    marketCap: 2_910_000_000_000,
    pe: 29.4,
    eps: 6.43,
    high52w: 199.62,
    low52w: 164.08,
    dayHigh: 190.54,
    dayLow: 187.68,
    open: 187.92,
    previousClose: 188.06,
    exchange: 'NASDAQ',
    sector: 'Information Technology',
    industry: 'Consumer Electronics',
  },
  {
    symbol: 'AMD',
    name: 'Advanced Micro Devices, Inc.',
    price: 152.42,
    change: 4.18,
    changePercent: 2.82,
    volume: 48_760_000,
    marketCap: 246_400_000_000,
    pe: 42.8,
    eps: 3.56,
    high52w: 227.30,
    low52w: 95.85,
    dayHigh: 154.40,
    dayLow: 148.44,
    open: 148.80,
    previousClose: 148.24,
    exchange: 'NASDAQ',
    sector: 'Information Technology',
    industry: 'Semiconductors',
  },
  {
    symbol: 'SPY',
    name: 'SPDR S&P 500 ETF Trust',
    price: 540.82,
    change: 1.88,
    changePercent: 0.35,
    volume: 68_120_000,
    marketCap: 498_000_000_000,
    pe: 22.1,
    eps: 24.47,
    high52w: 543.58,
    low52w: 410.44,
    dayHigh: 543.10,
    dayLow: 538.80,
    open: 539.40,
    previousClose: 538.94,
    exchange: 'NYSE Arca',
    sector: 'ETF',
    industry: 'ETF',
  },
];

// ─── Screener Results ─────────────────────────────────────────────────────────

export const screenerResults: ScreenerResult[] = [
  {
    symbol: 'AAPL', name: 'Apple Inc.', price: 189.30, change: 1.24, changePercent: 0.66,
    marketCap: 2_910_000_000_000, volume: 54_320_000, avgVolume: 58_400_000,
    pe: 29.4, forwardPe: 27.2, eps: 6.43, dividendYield: 0.54, beta: 1.21,
    high52w: 199.62, low52w: 164.08, priceToBook: 45.2, priceToSales: 8.10,
    debtToEquity: 1.99, roe: 160.6, revenueGrowth: 2.1, earningsGrowth: 7.8,
    sector: 'Information Technology', industry: 'Consumer Electronics', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'MSFT', name: 'Microsoft Corporation', price: 414.67, change: 3.82, changePercent: 0.93,
    marketCap: 3_085_000_000_000, volume: 22_140_000, avgVolume: 24_200_000,
    pe: 36.8, forwardPe: 31.4, eps: 11.27, dividendYield: 0.72, beta: 0.88,
    high52w: 430.82, low52w: 309.45, priceToBook: 13.2, priceToSales: 13.4,
    debtToEquity: 0.42, roe: 38.5, revenueGrowth: 17.6, earningsGrowth: 20.4,
    sector: 'Information Technology', industry: 'Software—Infrastructure', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'GOOGL', name: 'Alphabet Inc.', price: 173.92, change: 2.14, changePercent: 1.25,
    marketCap: 2_170_000_000_000, volume: 20_880_000, avgVolume: 22_100_000,
    pe: 26.2, forwardPe: 21.8, eps: 6.64, dividendYield: null, beta: 1.05,
    high52w: 180.25, low52w: 120.21, priceToBook: 6.80, priceToSales: 6.40,
    debtToEquity: 0.10, roe: 27.8, revenueGrowth: 15.4, earningsGrowth: 52.1,
    sector: 'Communication Services', industry: 'Internet Content & Information', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'AMZN', name: 'Amazon.com, Inc.', price: 182.40, change: -0.88, changePercent: -0.48,
    marketCap: 1_900_000_000_000, volume: 38_210_000, avgVolume: 42_800_000,
    pe: 52.1, forwardPe: 38.6, eps: 3.50, dividendYield: null, beta: 1.18,
    high52w: 191.70, low52w: 118.35, priceToBook: 8.40, priceToSales: 3.20,
    debtToEquity: 0.54, roe: 18.2, revenueGrowth: 12.5, earningsGrowth: 214.5,
    sector: 'Consumer Discretionary', industry: 'Internet Retail', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'NVDA', name: 'NVIDIA Corporation', price: 875.40, change: 22.34, changePercent: 2.62,
    marketCap: 2_158_000_000_000, volume: 43_180_000, avgVolume: 48_600_000,
    pe: 74.2, forwardPe: 38.4, eps: 11.80, dividendYield: 0.04, beta: 1.68,
    high52w: 974.00, low52w: 373.28, priceToBook: 36.8, priceToSales: 31.2,
    debtToEquity: 0.44, roe: 91.2, revenueGrowth: 122.4, earningsGrowth: 769.0,
    sector: 'Information Technology', industry: 'Semiconductors', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'META', name: 'Meta Platforms, Inc.', price: 484.10, change: 6.32, changePercent: 1.32,
    marketCap: 1_238_000_000_000, volume: 13_220_000, avgVolume: 16_400_000,
    pe: 26.8, forwardPe: 22.4, eps: 18.06, dividendYield: 0.41, beta: 1.22,
    high52w: 531.49, low52w: 274.38, priceToBook: 8.80, priceToSales: 9.20,
    debtToEquity: 0.20, roe: 37.2, revenueGrowth: 27.3, earningsGrowth: 113.8,
    sector: 'Communication Services', industry: 'Internet Content & Information', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'TSLA', name: 'Tesla, Inc.', price: 172.63, change: -3.14, changePercent: -1.79,
    marketCap: 551_000_000_000, volume: 92_450_000, avgVolume: 105_200_000,
    pe: 45.2, forwardPe: 52.8, eps: 3.82, dividendYield: null, beta: 2.32,
    high52w: 299.29, low52w: 138.80, priceToBook: 9.40, priceToSales: 6.80,
    debtToEquity: 0.18, roe: 22.8, revenueGrowth: -9.0, earningsGrowth: -55.0,
    sector: 'Consumer Discretionary', industry: 'Auto Manufacturers', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'JPM', name: 'JPMorgan Chase & Co.', price: 196.74, change: 0.52, changePercent: 0.26,
    marketCap: 568_000_000_000, volume: 9_840_000, avgVolume: 11_200_000,
    pe: 11.8, forwardPe: 12.2, eps: 16.68, dividendYield: 2.24, beta: 1.08,
    high52w: 205.88, low52w: 135.19, priceToBook: 1.88, priceToSales: 3.20,
    debtToEquity: null, roe: 17.2, revenueGrowth: 22.0, earningsGrowth: 3.2,
    sector: 'Financials', industry: 'Diversified Banks', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'JNJ', name: 'Johnson & Johnson', price: 147.82, change: -0.38, changePercent: -0.26,
    marketCap: 355_800_000_000, volume: 6_720_000, avgVolume: 7_800_000,
    pe: 14.2, forwardPe: 15.4, eps: 10.41, dividendYield: 3.02, beta: 0.54,
    high52w: 167.96, low52w: 143.13, priceToBook: 4.80, priceToSales: 3.60,
    debtToEquity: 0.52, roe: 21.2, revenueGrowth: 7.4, earningsGrowth: -18.2,
    sector: 'Health Care', industry: 'Drug Manufacturers—General', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'XOM', name: 'Exxon Mobil Corporation', price: 118.42, change: -0.94, changePercent: -0.79,
    marketCap: 474_000_000_000, volume: 15_340_000, avgVolume: 17_800_000,
    pe: 13.4, forwardPe: 13.8, eps: 8.84, dividendYield: 3.06, beta: 0.82,
    high52w: 123.75, low52w: 95.77, priceToBook: 2.04, priceToSales: 1.30,
    debtToEquity: 0.18, roe: 16.0, revenueGrowth: -4.2, earningsGrowth: -35.0,
    sector: 'Energy', industry: 'Oil & Gas Integrated', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'UNH', name: 'UnitedHealth Group Incorporated', price: 497.62, change: 2.88, changePercent: 0.58,
    marketCap: 459_200_000_000, volume: 3_480_000, avgVolume: 4_100_000,
    pe: 21.2, forwardPe: 18.4, eps: 23.47, dividendYield: 1.46, beta: 0.52,
    high52w: 557.45, low52w: 442.26, priceToBook: 5.60, priceToSales: 0.72,
    debtToEquity: 0.80, roe: 27.4, revenueGrowth: 14.6, earningsGrowth: 12.4,
    sector: 'Health Care', industry: 'Managed Health Care', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'V', name: 'Visa Inc.', price: 276.34, change: 1.42, changePercent: 0.52,
    marketCap: 571_000_000_000, volume: 5_620_000, avgVolume: 6_400_000,
    pe: 29.8, forwardPe: 26.2, eps: 9.27, dividendYield: 0.77, beta: 0.96,
    high52w: 290.96, low52w: 227.84, priceToBook: 13.4, priceToSales: 15.2,
    debtToEquity: 0.62, roe: 46.8, revenueGrowth: 9.6, earningsGrowth: 15.2,
    sector: 'Financials', industry: 'Credit Services', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'MA', name: 'Mastercard Incorporated', price: 458.90, change: 3.22, changePercent: 0.71,
    marketCap: 432_000_000_000, volume: 2_940_000, avgVolume: 3_400_000,
    pe: 34.2, forwardPe: 29.6, eps: 13.42, dividendYield: 0.57, beta: 1.10,
    high52w: 480.34, low52w: 370.72, priceToBook: 56.4, priceToSales: 17.8,
    debtToEquity: 2.28, roe: 181.4, revenueGrowth: 12.2, earningsGrowth: 14.8,
    sector: 'Financials', industry: 'Credit Services', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'AVGO', name: 'Broadcom Inc.', price: 1_342.80, change: 18.42, changePercent: 1.39,
    marketCap: 628_000_000_000, volume: 4_320_000, avgVolume: 5_100_000,
    pe: 30.4, forwardPe: 24.8, eps: 44.17, dividendYield: 1.28, beta: 1.24,
    high52w: 1_977.00, low52w: 756.00, priceToBook: 12.4, priceToSales: 14.6,
    debtToEquity: 1.72, roe: 46.2, revenueGrowth: 51.2, earningsGrowth: 18.4,
    sector: 'Information Technology', industry: 'Semiconductors', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'LLY', name: 'Eli Lilly and Company', price: 784.20, change: 12.40, changePercent: 1.61,
    marketCap: 743_000_000_000, volume: 3_180_000, avgVolume: 3_800_000,
    pe: 62.4, forwardPe: 44.2, eps: 12.57, dividendYield: 0.64, beta: 0.38,
    high52w: 838.94, low52w: 448.42, priceToBook: 55.8, priceToSales: 24.6,
    debtToEquity: 2.20, roe: 62.2, revenueGrowth: 28.4, earningsGrowth: 12.4,
    sector: 'Health Care', industry: 'Drug Manufacturers—General', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'PG', name: 'The Procter & Gamble Company', price: 162.84, change: -0.42, changePercent: -0.26,
    marketCap: 382_400_000_000, volume: 5_840_000, avgVolume: 6_600_000,
    pe: 25.4, forwardPe: 23.8, eps: 6.42, dividendYield: 2.32, beta: 0.56,
    high52w: 169.24, low52w: 139.47, priceToBook: 8.20, priceToSales: 4.40,
    debtToEquity: 0.68, roe: 32.4, revenueGrowth: 4.2, earningsGrowth: 6.8,
    sector: 'Consumer Staples', industry: 'Household & Personal Products', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'HD', name: 'The Home Depot, Inc.', price: 342.60, change: -1.88, changePercent: -0.55,
    marketCap: 340_800_000_000, volume: 3_640_000, avgVolume: 4_200_000,
    pe: 22.8, forwardPe: 21.4, eps: 15.02, dividendYield: 2.44, beta: 1.04,
    high52w: 396.26, low52w: 274.27, priceToBook: null, priceToSales: 2.20,
    debtToEquity: null, roe: null, revenueGrowth: 1.4, earningsGrowth: -1.2,
    sector: 'Consumer Discretionary', industry: 'Home Improvement Retail', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'CVX', name: 'Chevron Corporation', price: 154.22, change: -1.24, changePercent: -0.80,
    marketCap: 290_600_000_000, volume: 8_240_000, avgVolume: 9_400_000,
    pe: 13.8, forwardPe: 14.6, eps: 11.18, dividendYield: 4.12, beta: 0.92,
    high52w: 168.96, low52w: 135.40, priceToBook: 1.72, priceToSales: 1.48,
    debtToEquity: 0.16, roe: 13.2, revenueGrowth: -8.4, earningsGrowth: -22.0,
    sector: 'Energy', industry: 'Oil & Gas Integrated', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'ABBV', name: 'AbbVie Inc.', price: 162.40, change: 1.22, changePercent: 0.76,
    marketCap: 286_800_000_000, volume: 4_820_000, avgVolume: 5_600_000,
    pe: 48.2, forwardPe: 13.2, eps: 3.37, dividendYield: 3.68, beta: 0.70,
    high52w: 182.26, low52w: 134.34, priceToBook: null, priceToSales: 4.80,
    debtToEquity: null, roe: null, revenueGrowth: 4.4, earningsGrowth: -43.2,
    sector: 'Health Care', industry: 'Drug Manufacturers—General', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'MRK', name: 'Merck & Co., Inc.', price: 128.42, change: 0.84, changePercent: 0.66,
    marketCap: 325_600_000_000, volume: 6_920_000, avgVolume: 8_200_000,
    pe: 18.2, forwardPe: 14.8, eps: 7.06, dividendYield: 2.28, beta: 0.42,
    high52w: 131.53, low52w: 97.72, priceToBook: 7.20, priceToSales: 4.00,
    debtToEquity: 0.78, roe: 45.4, revenueGrowth: 7.4, earningsGrowth: 52.4,
    sector: 'Health Care', industry: 'Drug Manufacturers—General', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'AMD', name: 'Advanced Micro Devices, Inc.', price: 152.42, change: 4.18, changePercent: 2.82,
    marketCap: 246_400_000_000, volume: 48_760_000, avgVolume: 52_400_000,
    pe: 42.8, forwardPe: 28.4, eps: 3.56, dividendYield: null, beta: 1.88,
    high52w: 227.30, low52w: 95.85, priceToBook: 3.44, priceToSales: 8.20,
    debtToEquity: 0.04, roe: 3.80, revenueGrowth: 21.6, earningsGrowth: 80.4,
    sector: 'Information Technology', industry: 'Semiconductors', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'INTC', name: 'Intel Corporation', price: 30.62, change: -0.42, changePercent: -1.35,
    marketCap: 130_200_000_000, volume: 32_480_000, avgVolume: 38_400_000,
    pe: null, forwardPe: 64.2, eps: -4.22, dividendYield: null, beta: 1.02,
    high52w: 51.28, low52w: 26.86, priceToBook: 0.92, priceToSales: 2.00,
    debtToEquity: 0.44, roe: -16.4, revenueGrowth: -14.2, earningsGrowth: null,
    sector: 'Information Technology', industry: 'Semiconductors', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'CRM', name: 'Salesforce, Inc.', price: 274.80, change: 2.44, changePercent: 0.90,
    marketCap: 264_000_000_000, volume: 4_380_000, avgVolume: 5_200_000,
    pe: 46.2, forwardPe: 28.4, eps: 5.95, dividendYield: 0.58, beta: 1.36,
    high52w: 318.71, low52w: 212.00, priceToBook: 3.64, priceToSales: 7.00,
    debtToEquity: 0.20, roe: 9.40, revenueGrowth: 11.0, earningsGrowth: 36.4,
    sector: 'Information Technology', industry: 'Software—Application', exchange: 'NYSE', country: 'US',
  },
  {
    symbol: 'NFLX', name: 'Netflix, Inc.', price: 628.40, change: 8.22, changePercent: 1.33,
    marketCap: 272_800_000_000, volume: 3_820_000, avgVolume: 4_400_000,
    pe: 46.8, forwardPe: 36.4, eps: 13.43, dividendYield: null, beta: 1.28,
    high52w: 700.99, low52w: 344.73, priceToBook: 16.4, priceToSales: 8.40,
    debtToEquity: 0.72, roe: 37.4, revenueGrowth: 12.5, earningsGrowth: 79.8,
    sector: 'Communication Services', industry: 'Entertainment', exchange: 'NASDAQ', country: 'US',
  },
  {
    symbol: 'ADBE', name: 'Adobe Inc.', price: 452.20, change: 3.44, changePercent: 0.77,
    marketCap: 198_400_000_000, volume: 2_640_000, avgVolume: 3_100_000,
    pe: 44.2, forwardPe: 26.8, eps: 10.23, dividendYield: null, beta: 1.22,
    high52w: 587.98, low52w: 433.95, priceToBook: 14.8, priceToSales: 10.4,
    debtToEquity: 0.56, roe: 35.4, revenueGrowth: 10.2, earningsGrowth: 14.4,
    sector: 'Information Technology', industry: 'Software—Application', exchange: 'NASDAQ', country: 'US',
  },
];

// ─── Financial Statements ─────────────────────────────────────────────────────

export const financialStatements: Record<string, FinancialStatement[]> = {
  AAPL: [
    {
      date: '2023-09-30', period: 'FY2023',
      revenue: 383_285_000_000, costOfRevenue: 214_137_000_000, grossProfit: 169_148_000_000,
      operatingIncome: 114_301_000_000, netIncome: 96_995_000_000,
      eps: 6.16, ebitda: 123_140_000_000,
      operatingMargin: 29.82, netMargin: 25.31, roe: 171.95, roa: 28.28,
      debtToEquity: 1.76, currentRatio: 0.99, freeCashFlow: 99_584_000_000,
    },
    {
      date: '2022-09-24', period: 'FY2022',
      revenue: 394_328_000_000, costOfRevenue: 223_546_000_000, grossProfit: 170_782_000_000,
      operatingIncome: 119_437_000_000, netIncome: 99_803_000_000,
      eps: 6.11, ebitda: 129_556_000_000,
      operatingMargin: 30.29, netMargin: 25.31, roe: 196.96, roa: 28.29,
      debtToEquity: 1.98, currentRatio: 0.88, freeCashFlow: 111_443_000_000,
    },
    {
      date: '2021-09-25', period: 'FY2021',
      revenue: 365_817_000_000, costOfRevenue: 212_981_000_000, grossProfit: 152_836_000_000,
      operatingIncome: 108_949_000_000, netIncome: 94_680_000_000,
      eps: 5.61, ebitda: 120_233_000_000,
      operatingMargin: 29.78, netMargin: 25.88, roe: 150.07, roa: 26.97,
      debtToEquity: 1.99, currentRatio: 1.07, freeCashFlow: 92_953_000_000,
    },
  ],
  MSFT: [
    {
      date: '2023-06-30', period: 'FY2023',
      revenue: 211_915_000_000, costOfRevenue: 65_863_000_000, grossProfit: 146_052_000_000,
      operatingIncome: 88_523_000_000, netIncome: 72_361_000_000,
      eps: 9.72, ebitda: 104_356_000_000,
      operatingMargin: 41.77, netMargin: 34.15, roe: 36.68, roa: 17.44,
      debtToEquity: 0.36, currentRatio: 1.77, freeCashFlow: 59_475_000_000,
    },
    {
      date: '2022-06-30', period: 'FY2022',
      revenue: 198_270_000_000, costOfRevenue: 62_650_000_000, grossProfit: 135_620_000_000,
      operatingIncome: 83_383_000_000, netIncome: 72_738_000_000,
      eps: 9.65, ebitda: 97_982_000_000,
      operatingMargin: 42.06, netMargin: 36.69, roe: 43.72, roa: 18.67,
      debtToEquity: 0.42, currentRatio: 1.78, freeCashFlow: 65_149_000_000,
    },
    {
      date: '2021-06-30', period: 'FY2021',
      revenue: 168_088_000_000, costOfRevenue: 52_232_000_000, grossProfit: 115_856_000_000,
      operatingIncome: 69_916_000_000, netIncome: 61_271_000_000,
      eps: 8.05, ebitda: 81_671_000_000,
      operatingMargin: 41.59, netMargin: 36.45, roe: 43.15, roa: 16.76,
      debtToEquity: 0.52, currentRatio: 2.08, freeCashFlow: 56_118_000_000,
    },
  ],
};

// ─── Balance Sheets ───────────────────────────────────────────────────────────

export const balanceSheets: Record<string, BalanceSheetItem[]> = {
  AAPL: [
    {
      date: '2023-09-30', period: 'FY2023',
      totalAssets: 352_583_000_000, totalLiabilities: 290_437_000_000, totalEquity: 62_146_000_000,
      cash: 29_965_000_000, totalDebt: 111_088_000_000, netDebt: 81_123_000_000,
      bookValuePerShare: 3.95,
    },
    {
      date: '2022-09-24', period: 'FY2022',
      totalAssets: 352_755_000_000, totalLiabilities: 302_083_000_000, totalEquity: 50_672_000_000,
      cash: 23_646_000_000, totalDebt: 120_069_000_000, netDebt: 96_423_000_000,
      bookValuePerShare: 3.07,
    },
    {
      date: '2021-09-25', period: 'FY2021',
      totalAssets: 351_002_000_000, totalLiabilities: 287_912_000_000, totalEquity: 63_090_000_000,
      cash: 34_940_000_000, totalDebt: 124_719_000_000, netDebt: 89_779_000_000,
      bookValuePerShare: 3.61,
    },
  ],
  MSFT: [
    {
      date: '2023-06-30', period: 'FY2023',
      totalAssets: 411_976_000_000, totalLiabilities: 205_753_000_000, totalEquity: 206_223_000_000,
      cash: 111_262_000_000, totalDebt: 59_965_000_000, netDebt: -51_297_000_000,
      bookValuePerShare: 27.68,
    },
    {
      date: '2022-06-30', period: 'FY2022',
      totalAssets: 364_840_000_000, totalLiabilities: 198_298_000_000, totalEquity: 166_542_000_000,
      cash: 104_757_000_000, totalDebt: 61_270_000_000, netDebt: -43_487_000_000,
      bookValuePerShare: 22.10,
    },
    {
      date: '2021-06-30', period: 'FY2021',
      totalAssets: 333_779_000_000, totalLiabilities: 191_791_000_000, totalEquity: 141_988_000_000,
      cash: 130_334_000_000, totalDebt: 67_775_000_000, netDebt: -62_559_000_000,
      bookValuePerShare: 18.74,
    },
  ],
};

// ─── Cash Flow Statements ─────────────────────────────────────────────────────

export const cashFlowStatements: Record<string, CashFlowItem[]> = {
  AAPL: [
    {
      date: '2023-09-30', period: 'FY2023',
      operatingCashFlow: 113_261_000_000, investingCashFlow: -3_677_000_000,
      financingCashFlow: -108_488_000_000, freeCashFlow: 99_584_000_000,
      capex: -10_959_000_000, dividendsPaid: -15_025_000_000,
    },
    {
      date: '2022-09-24', period: 'FY2022',
      operatingCashFlow: 122_151_000_000, investingCashFlow: -22_354_000_000,
      financingCashFlow: -110_749_000_000, freeCashFlow: 111_443_000_000,
      capex: -10_708_000_000, dividendsPaid: -14_841_000_000,
    },
    {
      date: '2021-09-25', period: 'FY2021',
      operatingCashFlow: 104_038_000_000, investingCashFlow: -14_545_000_000,
      financingCashFlow: -93_353_000_000, freeCashFlow: 92_953_000_000,
      capex: -11_085_000_000, dividendsPaid: -14_467_000_000,
    },
  ],
  MSFT: [
    {
      date: '2023-06-30', period: 'FY2023',
      operatingCashFlow: 87_582_000_000, investingCashFlow: -22_680_000_000,
      financingCashFlow: -43_935_000_000, freeCashFlow: 59_475_000_000,
      capex: -28_107_000_000, dividendsPaid: -20_988_000_000,
    },
    {
      date: '2022-06-30', period: 'FY2022',
      operatingCashFlow: 89_035_000_000, investingCashFlow: -30_311_000_000,
      financingCashFlow: -58_876_000_000, freeCashFlow: 65_149_000_000,
      capex: -23_886_000_000, dividendsPaid: -18_135_000_000,
    },
    {
      date: '2021-06-30', period: 'FY2021',
      operatingCashFlow: 76_740_000_000, investingCashFlow: -27_577_000_000,
      financingCashFlow: -48_198_000_000, freeCashFlow: 56_118_000_000,
      capex: -20_622_000_000, dividendsPaid: -16_521_000_000,
    },
  ],
};

// ─── Analyst Ratings ──────────────────────────────────────────────────────────

export const analystRatings: Record<string, AnalystRating> = {
  AAPL: {
    symbol: 'AAPL', rating: 'Buy', targetPrice: 210.00, targetPriceLow: 180.00, targetPriceHigh: 240.00,
    numAnalysts: 38, strongBuy: 12, buy: 16, hold: 8, sell: 2, strongSell: 0, lastUpdated: '2024-04-05',
  },
  MSFT: {
    symbol: 'MSFT', rating: 'Strong Buy', targetPrice: 470.00, targetPriceLow: 410.00, targetPriceHigh: 520.00,
    numAnalysts: 42, strongBuy: 24, buy: 14, hold: 4, sell: 0, strongSell: 0, lastUpdated: '2024-04-04',
  },
  GOOGL: {
    symbol: 'GOOGL', rating: 'Strong Buy', targetPrice: 195.00, targetPriceLow: 165.00, targetPriceHigh: 220.00,
    numAnalysts: 40, strongBuy: 22, buy: 12, hold: 6, sell: 0, strongSell: 0, lastUpdated: '2024-04-05',
  },
  AMZN: {
    symbol: 'AMZN', rating: 'Strong Buy', targetPrice: 210.00, targetPriceLow: 185.00, targetPriceHigh: 240.00,
    numAnalysts: 44, strongBuy: 28, buy: 14, hold: 2, sell: 0, strongSell: 0, lastUpdated: '2024-04-05',
  },
  NVDA: {
    symbol: 'NVDA', rating: 'Strong Buy', targetPrice: 1_000.00, targetPriceLow: 750.00, targetPriceHigh: 1_200.00,
    numAnalysts: 42, strongBuy: 30, buy: 10, hold: 2, sell: 0, strongSell: 0, lastUpdated: '2024-04-04',
  },
  META: {
    symbol: 'META', rating: 'Strong Buy', targetPrice: 560.00, targetPriceLow: 480.00, targetPriceHigh: 640.00,
    numAnalysts: 40, strongBuy: 26, buy: 12, hold: 2, sell: 0, strongSell: 0, lastUpdated: '2024-04-05',
  },
  TSLA: {
    symbol: 'TSLA', rating: 'Hold', targetPrice: 195.00, targetPriceLow: 120.00, targetPriceHigh: 320.00,
    numAnalysts: 36, strongBuy: 6, buy: 8, hold: 12, sell: 8, strongSell: 2, lastUpdated: '2024-04-03',
  },
  JPM: {
    symbol: 'JPM', rating: 'Buy', targetPrice: 218.00, targetPriceLow: 190.00, targetPriceHigh: 245.00,
    numAnalysts: 28, strongBuy: 10, buy: 14, hold: 4, sell: 0, strongSell: 0, lastUpdated: '2024-04-05',
  },
  JNJ: {
    symbol: 'JNJ', rating: 'Hold', targetPrice: 155.00, targetPriceLow: 140.00, targetPriceHigh: 170.00,
    numAnalysts: 22, strongBuy: 2, buy: 6, hold: 12, sell: 2, strongSell: 0, lastUpdated: '2024-04-03',
  },
  XOM: {
    symbol: 'XOM', rating: 'Buy', targetPrice: 130.00, targetPriceLow: 112.00, targetPriceHigh: 148.00,
    numAnalysts: 26, strongBuy: 8, buy: 12, hold: 6, sell: 0, strongSell: 0, lastUpdated: '2024-04-04',
  },
};

// ─── Earnings History ─────────────────────────────────────────────────────────

export const earningsHistory: Record<string, EarningsData[]> = {
  AAPL: [
    {
      date: '2024-02-01', quarter: 'Q1 FY2024',
      epsEstimate: 2.10, epsActual: 2.18, surprise: 0.08, surprisePercent: 3.81,
      revenueEstimate: 117_900_000_000, revenueActual: 119_575_000_000,
    },
    {
      date: '2023-11-02', quarter: 'Q4 FY2023',
      epsEstimate: 1.39, epsActual: 1.46, surprise: 0.07, surprisePercent: 5.04,
      revenueEstimate: 89_400_000_000, revenueActual: 89_498_000_000,
    },
    {
      date: '2023-08-03', quarter: 'Q3 FY2023',
      epsEstimate: 1.19, epsActual: 1.26, surprise: 0.07, surprisePercent: 5.88,
      revenueEstimate: 81_700_000_000, revenueActual: 81_797_000_000,
    },
    {
      date: '2023-05-04', quarter: 'Q2 FY2023',
      epsEstimate: 1.43, epsActual: 1.52, surprise: 0.09, surprisePercent: 6.29,
      revenueEstimate: 92_700_000_000, revenueActual: 94_836_000_000,
    },
  ],
  MSFT: [
    {
      date: '2024-01-30', quarter: 'Q2 FY2024',
      epsEstimate: 2.78, epsActual: 2.93, surprise: 0.15, surprisePercent: 5.40,
      revenueEstimate: 61_000_000_000, revenueActual: 62_020_000_000,
    },
    {
      date: '2023-10-24', quarter: 'Q1 FY2024',
      epsEstimate: 2.65, epsActual: 2.99, surprise: 0.34, surprisePercent: 12.83,
      revenueEstimate: 54_500_000_000, revenueActual: 56_517_000_000,
    },
    {
      date: '2023-07-25', quarter: 'Q4 FY2023',
      epsEstimate: 2.55, epsActual: 2.69, surprise: 0.14, surprisePercent: 5.49,
      revenueEstimate: 55_500_000_000, revenueActual: 56_189_000_000,
    },
    {
      date: '2023-04-25', quarter: 'Q3 FY2023',
      epsEstimate: 2.23, epsActual: 2.45, surprise: 0.22, surprisePercent: 9.87,
      revenueEstimate: 50_900_000_000, revenueActual: 52_857_000_000,
    },
  ],
};

// ─── Earnings Calendar ────────────────────────────────────────────────────────

export const earningsCalendar: EarningsCalendarEntry[] = [
  { symbol: 'JPM',  name: 'JPMorgan Chase & Co.',     reportDate: '2024-04-12', timing: 'BMO', epsEstimate: 4.17,  revenueEstimate: 41_900_000_000 },
  { symbol: 'WFC',  name: 'Wells Fargo & Company',    reportDate: '2024-04-12', timing: 'BMO', epsEstimate: 1.09,  revenueEstimate: 20_200_000_000 },
  { symbol: 'GS',   name: 'The Goldman Sachs Group',  reportDate: '2024-04-15', timing: 'BMO', epsEstimate: 8.56,  revenueEstimate: 12_900_000_000 },
  { symbol: 'BAC',  name: 'Bank of America Corp.',    reportDate: '2024-04-16', timing: 'BMO', epsEstimate: 0.75,  revenueEstimate: 25_700_000_000 },
  { symbol: 'NFLX', name: 'Netflix, Inc.',             reportDate: '2024-04-18', timing: 'AMC', epsEstimate: 4.52,  revenueEstimate: 9_200_000_000  },
  { symbol: 'TSLA', name: 'Tesla, Inc.',               reportDate: '2024-04-23', timing: 'AMC', epsEstimate: 0.52,  revenueEstimate: 22_300_000_000 },
  { symbol: 'META', name: 'Meta Platforms, Inc.',     reportDate: '2024-04-24', timing: 'AMC', epsEstimate: 4.32,  revenueEstimate: 36_100_000_000 },
  { symbol: 'MSFT', name: 'Microsoft Corporation',    reportDate: '2024-04-25', timing: 'AMC', epsEstimate: 2.83,  revenueEstimate: 60_900_000_000 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.',            reportDate: '2024-04-25', timing: 'AMC', epsEstimate: 1.53,  revenueEstimate: 79_000_000_000 },
  { symbol: 'AAPL', name: 'Apple Inc.',                reportDate: '2024-05-02', timing: 'AMC', epsEstimate: 1.50,  revenueEstimate: 90_200_000_000 },
];

// ─── News ─────────────────────────────────────────────────────────────────────

export const newsItems: NewsItem[] = [
  {
    id: 'news-001',
    title: 'Fed Officials Signal Patience on Rate Cuts as Inflation Progress Stalls',
    source: 'The Wall Street Journal',
    url: 'https://wsj.com',
    publishedAt: '2024-04-08T14:32:00Z',
    summary: 'Federal Reserve officials indicated they are in no rush to cut interest rates, citing persistent inflation and a resilient labor market. Several policymakers suggested the central bank may need to hold rates higher for longer than markets had anticipated.',
    image: null,
    relatedTickers: ['SPY', 'TLT', 'GLD'],
    sentiment: 'negative',
  },
  {
    id: 'news-002',
    title: 'NVIDIA Reports Record Data Center Revenue, Shares Surge in After-Hours Trading',
    source: 'Bloomberg',
    url: 'https://bloomberg.com',
    publishedAt: '2024-04-08T12:15:00Z',
    summary: 'NVIDIA Corporation posted record quarterly revenue driven by surging demand for AI accelerator chips. Data center revenue more than tripled year-over-year as cloud providers and enterprise customers raced to build AI infrastructure.',
    image: null,
    relatedTickers: ['NVDA', 'AMD', 'INTC', 'SMCI'],
    sentiment: 'positive',
  },
  {
    id: 'news-003',
    title: 'Apple Vision Pro Faces Demand Headwinds, Analyst Cuts Price Target',
    source: 'Reuters',
    url: 'https://reuters.com',
    publishedAt: '2024-04-08T10:48:00Z',
    summary: 'An analyst at a major investment bank lowered the price target on Apple shares following reports of weaker-than-expected demand for the Vision Pro headset. Return rates have reportedly exceeded initial expectations, raising concerns about the product\'s near-term prospects.',
    image: null,
    relatedTickers: ['AAPL'],
    sentiment: 'negative',
  },
  {
    id: 'news-004',
    title: 'Microsoft Azure Growth Accelerates, Cloud Market Share Gains Continue',
    source: 'Financial Times',
    url: 'https://ft.com',
    publishedAt: '2024-04-08T09:22:00Z',
    summary: 'Microsoft\'s Azure cloud platform posted accelerating growth for the third consecutive quarter, fueled by AI services integration. The company\'s partnership with OpenAI continues to drive enterprise adoption of AI-powered cloud services.',
    image: null,
    relatedTickers: ['MSFT', 'GOOGL', 'AMZN'],
    sentiment: 'positive',
  },
  {
    id: 'news-005',
    title: 'Oil Prices Slip on Demand Concerns Despite Middle East Tensions',
    source: 'Reuters',
    url: 'https://reuters.com',
    publishedAt: '2024-04-08T08:55:00Z',
    summary: 'Crude oil prices edged lower as concerns about global demand growth outweighed geopolitical risk premiums. China\'s economic recovery has disappointed market expectations, weighing on the demand outlook despite ongoing supply constraints.',
    image: null,
    relatedTickers: ['XOM', 'CVX', 'CL=F', 'BZ=F'],
    sentiment: 'negative',
  },
  {
    id: 'news-006',
    title: 'JPMorgan, Wells Fargo Set to Kick Off Bank Earnings Season This Week',
    source: 'CNBC',
    url: 'https://cnbc.com',
    publishedAt: '2024-04-08T07:30:00Z',
    summary: 'Major U.S. banks are scheduled to report quarterly results this week, with investors focused on net interest income trends, credit quality, and expense management. Analysts expect net interest income to peak as rate cut expectations have been pushed back.',
    image: null,
    relatedTickers: ['JPM', 'WFC', 'GS', 'BAC', 'C'],
    sentiment: 'neutral',
  },
  {
    id: 'news-007',
    title: 'Tesla Cuts Prices Again in Europe and China Amid Intensifying Competition',
    source: 'Bloomberg',
    url: 'https://bloomberg.com',
    publishedAt: '2024-04-07T18:44:00Z',
    summary: 'Tesla reduced vehicle prices across several European and Asian markets in response to growing competition from Chinese electric vehicle manufacturers. The price cuts are expected to weigh on already-compressed gross margins in the near term.',
    image: null,
    relatedTickers: ['TSLA', 'GM', 'F'],
    sentiment: 'negative',
  },
  {
    id: 'news-008',
    title: 'Meta Platforms Announces $50 Billion Share Buyback Program',
    source: 'The Wall Street Journal',
    url: 'https://wsj.com',
    publishedAt: '2024-04-07T16:20:00Z',
    summary: 'Meta Platforms announced a new $50 billion share repurchase authorization and increased its quarterly dividend, signaling confidence in the company\'s financial position. The announcement comes ahead of the company\'s first-quarter earnings report later this month.',
    image: null,
    relatedTickers: ['META'],
    sentiment: 'positive',
  },
  {
    id: 'news-009',
    title: 'Gold Hits All-Time High Amid Dollar Weakness and Safe-Haven Demand',
    source: 'Barron\'s',
    url: 'https://barrons.com',
    publishedAt: '2024-04-07T14:10:00Z',
    summary: 'Gold prices surged to a fresh record high as the dollar weakened and investors sought safe-haven assets amid geopolitical uncertainty. Central bank buying and retail investor demand in Asia have been key drivers of the precious metal\'s strong performance.',
    image: null,
    relatedTickers: ['GLD', 'GC=F', 'NEM', 'GOLD'],
    sentiment: 'positive',
  },
  {
    id: 'news-010',
    title: 'Pfizer Shares Tumble After Company Withdraws Obesity Drug From Late-Stage Trials',
    source: 'Reuters',
    url: 'https://reuters.com',
    publishedAt: '2024-04-07T12:00:00Z',
    summary: 'Pfizer shares fell sharply after the pharmaceutical company announced it was discontinuing development of an experimental obesity pill due to safety concerns. The withdrawal is a significant setback for Pfizer as it sought to compete in the lucrative weight-loss drug market.',
    image: null,
    relatedTickers: ['PFE', 'LLY', 'NVO'],
    sentiment: 'negative',
  },
];

// ─── Economic Calendar ────────────────────────────────────────────────────────

export const economicCalendar: EconomicEvent[] = [
  {
    id: 'econ-001', date: '2024-04-10', time: '08:30', event: 'Consumer Price Index (CPI) MoM',
    country: 'US', impact: 'high', actual: null, estimate: '0.3%', previous: '0.4%', unit: '%',
  },
  {
    id: 'econ-002', date: '2024-04-10', time: '08:30', event: 'Core CPI MoM',
    country: 'US', impact: 'high', actual: null, estimate: '0.3%', previous: '0.4%', unit: '%',
  },
  {
    id: 'econ-003', date: '2024-04-11', time: '08:30', event: 'Initial Jobless Claims',
    country: 'US', impact: 'medium', actual: null, estimate: '215K', previous: '221K', unit: 'K',
  },
  {
    id: 'econ-004', date: '2024-04-11', time: '08:30', event: 'Producer Price Index (PPI) MoM',
    country: 'US', impact: 'high', actual: null, estimate: '0.3%', previous: '0.6%', unit: '%',
  },
  {
    id: 'econ-005', date: '2024-04-12', time: '10:00', event: 'University of Michigan Consumer Sentiment',
    country: 'US', impact: 'medium', actual: null, estimate: '79.5', previous: '79.4', unit: '',
  },
  {
    id: 'econ-006', date: '2024-04-15', time: '08:30', event: 'Retail Sales MoM',
    country: 'US', impact: 'high', actual: null, estimate: '0.4%', previous: '0.6%', unit: '%',
  },
  {
    id: 'econ-007', date: '2024-04-16', time: '08:30', event: 'Housing Starts',
    country: 'US', impact: 'medium', actual: null, estimate: '1.46M', previous: '1.52M', unit: 'M',
  },
  {
    id: 'econ-008', date: '2024-04-17', time: '14:00', event: 'Fed Beige Book',
    country: 'US', impact: 'medium', actual: null, estimate: null, previous: null, unit: '',
  },
];

// ─── Options Chain ────────────────────────────────────────────────────────────

const aaplPrice = 189.30;

function buildOptionsStrike(
  strike: number,
  expiration: string,
  underlyingPrice: number,
): { call: OptionsContract; put: OptionsContract } {
  const isITMCall = strike < underlyingPrice;
  const isITMPut = strike > underlyingPrice;
  const moneyness = (underlyingPrice - strike) / underlyingPrice;
  const daysToExp = expiration === '2024-04-19' ? 11 : 39;
  const timeDecay = Math.sqrt(daysToExp / 252);

  // Implied vol with smile
  const baseIV = 0.22;
  const ivSkew = Math.abs(moneyness) * 0.4;
  const iv = baseIV + ivSkew;

  // Rough Black-Scholes approximation for ATM, simplified for demo
  const callDelta = Math.max(0.01, Math.min(0.99, 0.5 + moneyness * 3));
  const putDelta = callDelta - 1;
  const gamma = 0.015 / (Math.abs(moneyness) * 10 + 1);
  const theta = -iv * underlyingPrice * gamma * 0.4;
  const vega = underlyingPrice * gamma * timeDecay * 100;

  const callIntrinsic = Math.max(0, underlyingPrice - strike);
  const putIntrinsic = Math.max(0, strike - underlyingPrice);
  const timeVal = iv * underlyingPrice * timeDecay * 0.4;

  const callMid = Math.max(0.01, callIntrinsic + timeVal * (1 - Math.abs(moneyness)));
  const putMid = Math.max(0.01, putIntrinsic + timeVal * (1 - Math.abs(moneyness)));
  const spread = callMid * 0.03;

  return {
    call: {
      strike, expiration,
      bid: Math.round((callMid - spread) * 100) / 100,
      ask: Math.round((callMid + spread) * 100) / 100,
      last: Math.round(callMid * 100) / 100,
      volume: Math.round(500 + Math.random() * 4500),
      openInterest: Math.round(1000 + Math.random() * 9000),
      impliedVolatility: Math.round(iv * 10000) / 100,
      delta: Math.round(callDelta * 1000) / 1000,
      gamma: Math.round(gamma * 10000) / 10000,
      theta: Math.round(theta * 1000) / 1000,
      vega: Math.round(vega * 1000) / 1000,
      inTheMoney: isITMCall,
    },
    put: {
      strike, expiration,
      bid: Math.round((putMid - spread) * 100) / 100,
      ask: Math.round((putMid + spread) * 100) / 100,
      last: Math.round(putMid * 100) / 100,
      volume: Math.round(500 + Math.random() * 4500),
      openInterest: Math.round(1000 + Math.random() * 9000),
      impliedVolatility: Math.round(iv * 10000) / 100,
      delta: Math.round(putDelta * 1000) / 1000,
      gamma: Math.round(gamma * 10000) / 10000,
      theta: Math.round(theta * 1000) / 1000,
      vega: Math.round(vega * 1000) / 1000,
      inTheMoney: isITMPut,
    },
  };
}

const aaplStrikes = [160, 165, 170, 175, 180, 185, 190, 195, 200, 205, 210];
const expiration1 = '2024-04-19';
const expiration2 = '2024-05-17';
const expirations = [expiration1, expiration2];

const aaplCalls: OptionsContract[] = [];
const aaplPuts: OptionsContract[] = [];

for (const exp of expirations) {
  for (const strike of aaplStrikes) {
    const { call, put } = buildOptionsStrike(strike, exp, aaplPrice);
    aaplCalls.push(call);
    aaplPuts.push(put);
  }
}

export const aaplOptionsChain: OptionsChain = {
  symbol: 'AAPL',
  expirations,
  calls: aaplCalls,
  puts: aaplPuts,
  underlyingPrice: aaplPrice,
};

// ─── Historical Price Generator ──────────────────────────────────────────────

/**
 * Generates realistic OHLCV historical prices using a random walk with
 * mean-reversion, realistic intraday ranges, and volume patterns.
 *
 * @param basePrice   The approximate ending / current price
 * @param days        Number of trading days to generate (default 252 = 1yr)
 * @param volatility  Daily volatility as a decimal (default 0.015 = 1.5%)
 */
export function generateHistoricalPrices(
  basePrice: number,
  days = 252,
  volatility = 0.015,
): HistoricalPrice[] {
  const prices: HistoricalPrice[] = [];

  // Work backward so that the last generated price ≈ basePrice
  let price = basePrice;

  // Pre-seed the walk in reverse to arrive at basePrice at the end
  const closes: number[] = [basePrice];
  for (let i = 1; i < days; i++) {
    const shock = (Math.random() * 2 - 1) * volatility;
    // Mild mean-reversion toward basePrice
    const drift = (basePrice - price) * 0.001;
    price = closes[i - 1] * (1 - shock - drift);
    closes.push(price);
  }
  closes.reverse();

  const today = new Date('2024-04-08');

  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    // Walk back calendar days, skipping weekends
    let tradingDays = days - 1 - i;
    let calendarOffset = 0;
    while (tradingDays > 0) {
      calendarOffset++;
      const t = new Date(today);
      t.setDate(today.getDate() - calendarOffset);
      const dow = t.getDay();
      if (dow !== 0 && dow !== 6) tradingDays--;
    }
    d.setDate(today.getDate() - calendarOffset);

    const close = closes[i];
    const prevClose = i > 0 ? closes[i - 1] : close * (1 - volatility);
    const intraRange = close * volatility * (0.5 + Math.random() * 1.5);

    const open = prevClose * (1 + (Math.random() - 0.5) * volatility * 0.6);
    const high = Math.max(open, close) + intraRange * Math.random();
    const low = Math.min(open, close) - intraRange * Math.random();

    // Volume: higher on Monday/Friday-ish, spikes on big moves
    const pctChange = Math.abs((close - prevClose) / prevClose);
    const baseVolume = basePrice > 500 ? 15_000_000 : 30_000_000;
    const volMultiplier = 1 + pctChange * 20 + (Math.random() - 0.5) * 0.4;
    const volume = Math.round(baseVolume * volMultiplier);

    prices.push({
      date: d.toISOString().split('T')[0],
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume,
      adjustedClose: Math.round(close * 100) / 100,
    });
  }

  return prices.sort((a, b) => a.date.localeCompare(b.date));
}

// ─── Search ───────────────────────────────────────────────────────────────────

const searchIndex: SearchResult[] = [
  ...Object.values(stockProfiles).map((p) => ({
    symbol: p.symbol, name: p.name, exchange: p.exchange, type: 'stock' as const, sector: p.sector,
  })),
  ...screenerResults
    .filter((s) => !stockProfiles[s.symbol])
    .map((s) => ({
      symbol: s.symbol, name: s.name, exchange: s.exchange, type: 'stock' as const, sector: s.sector,
    })),
  { symbol: 'SPY',  name: 'SPDR S&P 500 ETF Trust',      exchange: 'NYSE Arca', type: 'etf'   },
  { symbol: 'QQQ',  name: 'Invesco QQQ Trust',            exchange: 'NASDAQ',    type: 'etf'   },
  { symbol: 'IWM',  name: 'iShares Russell 2000 ETF',     exchange: 'NYSE Arca', type: 'etf'   },
  { symbol: 'GLD',  name: 'SPDR Gold Shares',             exchange: 'NYSE Arca', type: 'etf'   },
  { symbol: 'TLT',  name: 'iShares 20+ Year Treasury ETF', exchange: 'NASDAQ',   type: 'etf'   },
  { symbol: '^GSPC', name: 'S&P 500',                     exchange: 'SNP',       type: 'index' },
  { symbol: '^DJI',  name: 'Dow Jones Industrial Average', exchange: 'DJI',      type: 'index' },
  { symbol: '^IXIC', name: 'NASDAQ Composite',            exchange: 'NASDAQ',    type: 'index' },
  { symbol: 'BTC',  name: 'Bitcoin',                      exchange: 'Crypto',    type: 'crypto'},
  { symbol: 'ETH',  name: 'Ethereum',                     exchange: 'Crypto',    type: 'crypto'},
];

export function searchStocks(query: string): SearchResult[] {
  if (!query || query.trim().length < 1) return [];
  const q = query.trim().toLowerCase();
  return searchIndex
    .filter(
      (r) =>
        r.symbol.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q),
    )
    .slice(0, 15);
}
