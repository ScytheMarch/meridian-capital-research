/**
 * Treasury Data Provider — Barrel Export
 *
 * Usage:
 *   import { createTreasuryProvider } from '@/lib/providers/treasury';
 *   const treasury = createTreasuryProvider();
 *   const curve = await treasury.getYieldCurve();
 */

// Provider
export { LiveTreasuryProvider, createTreasuryProvider } from "./provider";

// Types
export type {
  TreasuryDataProvider,
  TreasuryDataEnvelope,
  TreasurySecurity,
  TreasurySecurityType,
  MaturityBucket,
  YieldCurvePoint,
  YieldCurveSnapshot,
  CurveSlopes,
  DataFeedState,
  DataFeedStatus,
  DataSourceInfo,
  DataSourceId,
  FedInvestRow,
  FREDObservation,
  FREDSeriesConfig,
} from "./types";

// Status Engine
export {
  buildFeedStatus,
  determineFeedState,
  minutesToNextRelease,
  getEasternTime,
  isBusinessDay,
  getMostRecentBusinessDay,
  getPreviousBusinessDay,
  PUBLISH_TIMES,
} from "./status-engine";

// Bill Analytics
export {
  bankDiscountYield,
  bondEquivalentYield,
  moneyMarketYield,
  computeBillYields,
  priceFromBankDiscount,
  enrichBillYields,
} from "./bill-analytics";

// Relative Value
export {
  interpolateYield,
  computeRelativeValue,
  enrichRelativeValue,
} from "./relative-value";

// Parsers
export { parseFedInvestCSV, normalizeFedInvestRows, fedInvestCSVURL } from "./parsers/fed-invest";
export { fiscalDataAuctionsURL, parseFiscalDataAuctions } from "./parsers/fiscal-data";
export type {
  FiscalDataAuctionRow,
  FiscalDataAuctionsResponse,
} from "./parsers/fiscal-data";
export { FREDClient, computeCurveSlopes, parseTreasuryGovCSV, treasuryGovCSVURL, FRED_TREASURY_SERIES } from "./parsers/fred";

// Cache
export { getTreasuryCache, CACHE_TTL } from "./cache";
