import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Watchlist {
  id: string;
  name: string;
  tickers: string[];
}

export interface WatchlistState {
  watchlists: Watchlist[];
  activeWatchlistId: string | null;

  // Watchlist CRUD
  createWatchlist: (name: string, tickers?: string[]) => Watchlist;
  deleteWatchlist: (id: string) => void;
  renameWatchlist: (id: string, name: string) => void;
  setActiveWatchlist: (id: string | null) => void;

  // Ticker CRUD
  addTicker: (watchlistId: string, ticker: string) => void;
  removeTicker: (watchlistId: string, ticker: string) => void;
  moveTicker: (fromId: string, toId: string, ticker: string) => void;
  reorderTickers: (watchlistId: string, tickers: string[]) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId(): string {
  return `watchlist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_WATCHLIST_ID = 'watchlist_default_tech';

const DEFAULT_WATCHLIST: Watchlist = {
  id: DEFAULT_WATCHLIST_ID,
  name: 'Tech Leaders',
  tickers: ['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'META', 'AMZN', 'TSLA', 'AMD', 'AVGO', 'CRM'],
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set, get) => ({
      watchlists: [DEFAULT_WATCHLIST],
      activeWatchlistId: DEFAULT_WATCHLIST_ID,

      // ── Watchlist CRUD ─────────────────────────────────────────────────────

      createWatchlist: (name, tickers = []) => {
        const watchlist: Watchlist = {
          id: generateId(),
          name: name.trim() || 'Untitled Watchlist',
          tickers: tickers.map((t) => t.toUpperCase().trim()).filter(Boolean),
        };
        set((state) => ({
          watchlists: [...state.watchlists, watchlist],
          activeWatchlistId: watchlist.id,
        }));
        return watchlist;
      },

      deleteWatchlist: (id) =>
        set((state) => {
          const remaining = state.watchlists.filter((w) => w.id !== id);
          const activeId =
            state.activeWatchlistId === id
              ? (remaining[0]?.id ?? null)
              : state.activeWatchlistId;
          return { watchlists: remaining, activeWatchlistId: activeId };
        }),

      renameWatchlist: (id, name) =>
        set((state) => ({
          watchlists: state.watchlists.map((w) =>
            w.id === id ? { ...w, name: name.trim() || w.name } : w,
          ),
        })),

      setActiveWatchlist: (id) => set({ activeWatchlistId: id }),

      // ── Ticker CRUD ────────────────────────────────────────────────────────

      addTicker: (watchlistId, ticker) => {
        const sym = ticker.toUpperCase().trim();
        if (!sym) return;
        set((state) => ({
          watchlists: state.watchlists.map((w) => {
            if (w.id !== watchlistId) return w;
            if (w.tickers.includes(sym)) return w; // already present
            return { ...w, tickers: [...w.tickers, sym] };
          }),
        }));
      },

      removeTicker: (watchlistId, ticker) => {
        const sym = ticker.toUpperCase().trim();
        set((state) => ({
          watchlists: state.watchlists.map((w) =>
            w.id !== watchlistId
              ? w
              : { ...w, tickers: w.tickers.filter((t) => t !== sym) },
          ),
        }));
      },

      moveTicker: (fromId, toId, ticker) => {
        const sym = ticker.toUpperCase().trim();
        set((state) => ({
          watchlists: state.watchlists.map((w) => {
            if (w.id === fromId) {
              return { ...w, tickers: w.tickers.filter((t) => t !== sym) };
            }
            if (w.id === toId && !w.tickers.includes(sym)) {
              return { ...w, tickers: [...w.tickers, sym] };
            }
            return w;
          }),
        }));
      },

      reorderTickers: (watchlistId, tickers) => {
        set((state) => ({
          watchlists: state.watchlists.map((w) =>
            w.id !== watchlistId
              ? w
              : { ...w, tickers: tickers.map((t) => t.toUpperCase().trim()) },
          ),
        }));
      },
    }),
    {
      name: 'meridian-watchlist-store',
    },
  ),
);

// ─── Derived Selectors ────────────────────────────────────────────────────────

/** Returns the currently active watchlist, or the first one, or undefined. */
export function selectActiveWatchlist(state: WatchlistState): Watchlist | undefined {
  if (state.activeWatchlistId) {
    const found = state.watchlists.find((w) => w.id === state.activeWatchlistId);
    if (found) return found;
  }
  return state.watchlists[0];
}

/** Returns true if a ticker is in any watchlist. */
export function selectIsWatched(state: WatchlistState, ticker: string): boolean {
  const sym = ticker.toUpperCase();
  return state.watchlists.some((w) => w.tickers.includes(sym));
}
