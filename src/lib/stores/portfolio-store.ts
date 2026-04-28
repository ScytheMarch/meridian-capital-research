import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Holding {
  ticker: string;
  shares: number;
  costBasis: number; // Per-share cost basis in USD
  dateAdded: string; // ISO date string e.g. "2024-01-15"
}

export interface Transaction {
  id: string;
  date: string;       // ISO date string
  action: 'buy' | 'sell' | 'dividend';
  ticker: string;
  shares: number;     // For dividends, this is the share count at time of payment.
  price: number;      // Per-share price; for dividends, the per-share dividend.
}

/** Cost-basis matching method. Used for tax-lot derivation. */
export type CostMethod = 'fifo' | 'lifo' | 'avg';

export interface Portfolio {
  id: string;
  name: string;
  holdings: Holding[];
  transactions: Transaction[];
  targetWeights: Record<string, number>; // ticker → target weight (0-100%)
  benchmark: string; // e.g. "SPY"
  createdAt: string; // ISO date string
  /** Method used to match sells against open lots. Defaults to FIFO. */
  costMethod?: CostMethod;
}

export interface PortfolioState {
  portfolios: Portfolio[];

  // Portfolio CRUD
  createPortfolio: (name: string, benchmark?: string) => Portfolio;
  deletePortfolio: (id: string) => void;
  renamePortfolio: (id: string, name: string) => void;

  // Holding CRUD
  addHolding: (portfolioId: string, holding: Omit<Holding, 'dateAdded'> & { dateAdded?: string }) => void;
  removeHolding: (portfolioId: string, ticker: string) => void;
  updateHolding: (portfolioId: string, ticker: string, updates: Partial<Omit<Holding, 'ticker'>>) => void;

  // Target weights
  setTargetWeight: (portfolioId: string, ticker: string, weight: number) => void;

  // Dividends — tracked as a third Transaction action.
  addDividend: (portfolioId: string, ticker: string, perShare: number, date?: string) => void;

  // Cost-basis preference for tax-lot accounting.
  setCostMethod: (portfolioId: string, method: CostMethod) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId(): string {
  return `portfolio_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function today(): string {
  return new Date().toISOString().split('T')[0];
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const usePortfolioStore = create<PortfolioState>()(
  persist(
    (set, get) => ({
      portfolios: [],

      // ── Portfolio CRUD ─────────────────────────────────────────────────────

      createPortfolio: (name, benchmark = 'SPY') => {
        const portfolio: Portfolio = {
          id: generateId(),
          name: name.trim() || 'Untitled Portfolio',
          holdings: [],
          transactions: [],
          targetWeights: {},
          benchmark,
          createdAt: today(),
        };
        set((state) => ({ portfolios: [...state.portfolios, portfolio] }));
        return portfolio;
      },

      deletePortfolio: (id) =>
        set((state) => ({
          portfolios: state.portfolios.filter((p) => p.id !== id),
        })),

      renamePortfolio: (id, name) =>
        set((state) => ({
          portfolios: state.portfolios.map((p) =>
            p.id === id ? { ...p, name: name.trim() || p.name } : p,
          ),
        })),

      // ── Holding CRUD ───────────────────────────────────────────────────────

      addHolding: (portfolioId, holding) => {
        const ticker = holding.ticker.toUpperCase().trim();
        if (!ticker) return;

        const txn: Transaction = {
          id: generateId(),
          date: today(),
          action: 'buy',
          ticker,
          shares: holding.shares,
          price: holding.costBasis,
        };

        set((state) => ({
          portfolios: state.portfolios.map((p) => {
            if (p.id !== portfolioId) return p;

            const existingIndex = p.holdings.findIndex((h) => h.ticker === ticker);

            if (existingIndex !== -1) {
              // Merge into existing holding using weighted average cost basis
              const existing = p.holdings[existingIndex];
              const totalShares = existing.shares + holding.shares;
              const avgCostBasis =
                (existing.shares * existing.costBasis + holding.shares * holding.costBasis) /
                totalShares;
              const updatedHoldings = [...p.holdings];
              updatedHoldings[existingIndex] = {
                ...existing,
                shares: totalShares,
                costBasis: Math.round(avgCostBasis * 10000) / 10000,
              };
              return { ...p, holdings: updatedHoldings, transactions: [...(p.transactions ?? []), txn] };
            }

            const newHolding: Holding = {
              ticker,
              shares: holding.shares,
              costBasis: holding.costBasis,
              dateAdded: holding.dateAdded ?? today(),
            };
            return { ...p, holdings: [...p.holdings, newHolding], transactions: [...(p.transactions ?? []), txn] };
          }),
        }));
      },

      removeHolding: (portfolioId, ticker) => {
        const sym = ticker.toUpperCase().trim();
        set((state) => ({
          portfolios: state.portfolios.map((p) => {
            if (p.id !== portfolioId) return p;
            const holding = p.holdings.find((h) => h.ticker === sym);
            const txn: Transaction = {
              id: generateId(),
              date: today(),
              action: 'sell',
              ticker: sym,
              shares: holding?.shares ?? 0,
              price: holding?.costBasis ?? 0,
            };
            return {
              ...p,
              holdings: p.holdings.filter((h) => h.ticker !== sym),
              transactions: [...(p.transactions ?? []), txn],
            };
          }),
        }));
      },

      updateHolding: (portfolioId, ticker, updates) => {
        const sym = ticker.toUpperCase().trim();
        set((state) => ({
          portfolios: state.portfolios.map((p) =>
            p.id !== portfolioId
              ? p
              : {
                  ...p,
                  holdings: p.holdings.map((h) =>
                    h.ticker === sym ? { ...h, ...updates } : h,
                  ),
                },
          ),
        }));
      },

      setTargetWeight: (portfolioId, ticker, weight) => {
        const sym = ticker.toUpperCase().trim();
        set((state) => ({
          portfolios: state.portfolios.map((p) =>
            p.id !== portfolioId
              ? p
              : {
                  ...p,
                  targetWeights: { ...(p.targetWeights ?? {}), [sym]: weight },
                },
          ),
        }));
      },

      addDividend: (portfolioId, ticker, perShare, date) => {
        const sym = ticker.toUpperCase().trim();
        if (!sym || !Number.isFinite(perShare) || perShare <= 0) return;
        set((state) => ({
          portfolios: state.portfolios.map((p) => {
            if (p.id !== portfolioId) return p;
            // Use the current open share count at time of payment as the
            // shares-on-the-record-date proxy.
            const currentShares =
              p.holdings.find((h) => h.ticker === sym)?.shares ?? 0;
            const txn: Transaction = {
              id: generateId(),
              date: date ?? today(),
              action: 'dividend',
              ticker: sym,
              shares: currentShares,
              price: perShare,
            };
            return { ...p, transactions: [...(p.transactions ?? []), txn] };
          }),
        }));
      },

      setCostMethod: (portfolioId, method) => {
        set((state) => ({
          portfolios: state.portfolios.map((p) =>
            p.id !== portfolioId ? p : { ...p, costMethod: method },
          ),
        }));
      },
    }),
    {
      name: 'meridian-portfolio-store',
    },
  ),
);

// ─── Derived Selectors ────────────────────────────────────────────────────────

/** Returns a portfolio by id, or undefined. */
export function selectPortfolio(portfolios: Portfolio[], id: string): Portfolio | undefined {
  return portfolios.find((p) => p.id === id);
}

/** Returns total cost basis for a portfolio given current price map. */
export function selectPortfolioCost(portfolio: Portfolio): number {
  return portfolio.holdings.reduce((sum, h) => sum + h.shares * h.costBasis, 0);
}

/** Returns total market value for a portfolio given a price map { TICKER: price }. */
export function selectPortfolioValue(
  portfolio: Portfolio,
  prices: Record<string, number>,
): number {
  return portfolio.holdings.reduce(
    (sum, h) => sum + h.shares * (prices[h.ticker] ?? h.costBasis),
    0,
  );
}

// ─── Tax-lot accounting ──────────────────────────────────────────────────────

/** A single open lot — shares from one buy that haven't been sold yet. */
export interface OpenLot {
  ticker: string;
  /** Buy date. */
  acquiredOn: string;
  /** Shares remaining in this lot (after partial sells matched). */
  shares: number;
  /** Per-share cost basis. */
  costBasis: number;
  /** ISO source transaction id. */
  sourceTxnId: string;
}

/** A realized (closed) gain/loss from a sell matched against earlier buys. */
export interface RealizedGain {
  ticker: string;
  /** When the closing sale happened. */
  closedOn: string;
  /** When the originally matched buy happened. */
  acquiredOn: string;
  shares: number;
  /** Cost basis per share for the matched buy. */
  costBasis: number;
  /** Sale price per share. */
  salePrice: number;
  /** $ realized = shares × (salePrice − costBasis). */
  gainDollars: number;
  /** > 365 days held = long-term. */
  longTerm: boolean;
}

/** Result envelope for a tax-lot run. */
export interface TaxLotReport {
  /** Open lots remaining after FIFO/LIFO matching, grouped by ticker. */
  openLots: OpenLot[];
  /** Closed gains/losses produced by sells against earlier buys. */
  realized: RealizedGain[];
  /** Sum of realized $ gain across all sells. */
  totalRealizedGain: number;
  /** Of the realized total, how much qualifies as long-term capital gains. */
  longTermRealizedGain: number;
  /** Of the realized total, how much is short-term. */
  shortTermRealizedGain: number;
  /** Method actually used to produce this report. */
  method: CostMethod;
}

/**
 * Compute open lots and realized gains from a transaction history.
 *
 * Walks the buys/sells in chronological order. Each sell is matched
 * against open lots according to the chosen method:
 *   - FIFO: oldest lot first (default; standard IRS assumption)
 *   - LIFO: newest lot first
 *   - AVG : weighted-average cost basis across all open lots for the ticker
 *
 * Dividend transactions are ignored here — they don't affect basis.
 *
 * Note: this is best-effort accounting for personal/educational use, not
 * IRS-compliant. Wash-sale rules, lot-by-lot specific identification, and
 * reinvested dividends are not modeled.
 */
export function computeTaxLots(
  transactions: Transaction[],
  method: CostMethod = 'fifo',
): TaxLotReport {
  // Stable chronological order; ties broken by id so identical-date txns
  // don't reorder run-to-run.
  const sorted = [...transactions].sort((a, b) =>
    a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date),
  );

  // Per-ticker open-lot queues.
  const openByTicker = new Map<string, OpenLot[]>();
  const realized: RealizedGain[] = [];

  const dayDiff = (later: string, earlier: string): number => {
    const ms = new Date(later).getTime() - new Date(earlier).getTime();
    return Math.round(ms / 86_400_000);
  };

  for (const txn of sorted) {
    if (txn.action === 'dividend') continue;
    const sym = txn.ticker;

    if (txn.action === 'buy') {
      const lot: OpenLot = {
        ticker: sym,
        acquiredOn: txn.date,
        shares: txn.shares,
        costBasis: txn.price,
        sourceTxnId: txn.id,
      };
      const existing = openByTicker.get(sym) ?? [];
      openByTicker.set(sym, [...existing, lot]);
      continue;
    }

    // Sell — match against open lots.
    let remaining = txn.shares;
    const lots = openByTicker.get(sym) ?? [];
    if (lots.length === 0) continue; // Sell with no inventory; ignore.

    if (method === 'avg') {
      // Average-cost: collapse all open lots into one synthetic lot with the
      // weighted-average basis, sell against it, then re-spread proportionally.
      const totalShares = lots.reduce((s, l) => s + l.shares, 0);
      if (totalShares === 0) continue;
      const totalCost = lots.reduce((s, l) => s + l.shares * l.costBasis, 0);
      const avgBasis = totalCost / totalShares;
      const sharesSold = Math.min(remaining, totalShares);

      // Use the oldest acquisition date for the sold portion to bias toward
      // long-term gains (IRS-friendly approximation for AVG).
      const oldest = lots.reduce((min, l) =>
        l.acquiredOn < min.acquiredOn ? l : min,
      );

      realized.push({
        ticker: sym,
        closedOn: txn.date,
        acquiredOn: oldest.acquiredOn,
        shares: sharesSold,
        costBasis: avgBasis,
        salePrice: txn.price,
        gainDollars: sharesSold * (txn.price - avgBasis),
        longTerm: dayDiff(txn.date, oldest.acquiredOn) > 365,
      });

      // Reduce each lot proportionally.
      const reduceFactor = (totalShares - sharesSold) / totalShares;
      const updated = lots
        .map((l) => ({ ...l, shares: l.shares * reduceFactor }))
        .filter((l) => l.shares > 1e-9);
      openByTicker.set(sym, updated);
      continue;
    }

    // FIFO / LIFO walk.
    const queue = method === 'fifo' ? [...lots] : [...lots].reverse();
    const surviving: OpenLot[] = [];
    while (remaining > 1e-9 && queue.length > 0) {
      const lot = queue.shift()!;
      const take = Math.min(lot.shares, remaining);
      realized.push({
        ticker: sym,
        closedOn: txn.date,
        acquiredOn: lot.acquiredOn,
        shares: take,
        costBasis: lot.costBasis,
        salePrice: txn.price,
        gainDollars: take * (txn.price - lot.costBasis),
        longTerm: dayDiff(txn.date, lot.acquiredOn) > 365,
      });
      remaining -= take;
      const left = lot.shares - take;
      if (left > 1e-9) surviving.push({ ...lot, shares: left });
    }
    // Remaining queue entries (if any) survive too.
    while (queue.length > 0) surviving.push(queue.shift()!);
    // For LIFO we walked newest-first, so reverse back to chronological.
    openByTicker.set(sym, method === 'lifo' ? surviving.reverse() : surviving);
  }

  const allOpen = [...openByTicker.values()].flat();
  const totalRealizedGain = realized.reduce((s, r) => s + r.gainDollars, 0);
  const longTermRealizedGain = realized
    .filter((r) => r.longTerm)
    .reduce((s, r) => s + r.gainDollars, 0);
  const shortTermRealizedGain = totalRealizedGain - longTermRealizedGain;

  return {
    openLots: allOpen,
    realized,
    totalRealizedGain,
    longTermRealizedGain,
    shortTermRealizedGain,
    method,
  };
}

// ─── Dividend selectors ──────────────────────────────────────────────────────

export interface DividendRollup {
  ticker: string;
  /** Sum of (perShare × shares) across all dividend payments. */
  totalReceived: number;
  /** Number of recorded payments. */
  paymentCount: number;
  /** Most recent payment date. */
  lastPaidOn: string;
  /** Annualized estimate: (last 4 quarters' total) / current shares. */
  trailingAnnualPerShare: number;
}

/**
 * Group dividend transactions by ticker, summing dollar amounts and
 * approximating a trailing-12-month per-share rate from the last 4 payments.
 */
export function selectDividendRollup(
  portfolio: Portfolio,
): DividendRollup[] {
  const dividends = (portfolio.transactions ?? []).filter(
    (t) => t.action === 'dividend',
  );
  if (dividends.length === 0) return [];

  const byTicker = new Map<string, Transaction[]>();
  for (const t of dividends) {
    const arr = byTicker.get(t.ticker) ?? [];
    arr.push(t);
    byTicker.set(t.ticker, arr);
  }

  return [...byTicker.entries()]
    .map(([ticker, txns]) => {
      const sortedByDate = [...txns].sort((a, b) =>
        b.date.localeCompare(a.date),
      );
      const totalReceived = txns.reduce(
        (s, t) => s + t.shares * t.price,
        0,
      );
      const last4 = sortedByDate.slice(0, 4);
      const trailingAnnualPerShare = last4.reduce(
        (s, t) => s + t.price,
        0,
      );
      return {
        ticker,
        totalReceived,
        paymentCount: txns.length,
        lastPaidOn: sortedByDate[0].date,
        trailingAnnualPerShare,
      };
    })
    .sort((a, b) => b.totalReceived - a.totalReceived);
}
