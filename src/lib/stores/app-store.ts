import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ChartType = 'line' | 'candlestick' | 'area';

export interface AppState {
  // Sidebar
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  // Command Palette
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  // Recent Tickers
  recentTickers: string[];
  addRecentTicker: (ticker: string) => void;

  // Chart Preferences
  preferredChartType: ChartType;
  setPreferredChartType: (type: ChartType) => void;

  // Benchmark
  defaultBenchmark: string;
  setDefaultBenchmark: (benchmark: string) => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

const MAX_RECENT_TICKERS = 10;

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Sidebar
      sidebarCollapsed: false,
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      // Command Palette
      commandPaletteOpen: false,
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

      // Recent Tickers — keep most recent first, deduplicated, max 10
      recentTickers: [],
      addRecentTicker: (ticker) =>
        set((state) => {
          const sym = ticker.toUpperCase().trim();
          if (!sym) return state;
          const filtered = state.recentTickers.filter((t) => t !== sym);
          return {
            recentTickers: [sym, ...filtered].slice(0, MAX_RECENT_TICKERS),
          };
        }),

      // Chart Preferences
      preferredChartType: 'area',
      setPreferredChartType: (type) => set({ preferredChartType: type }),

      // Benchmark
      defaultBenchmark: 'SPY',
      setDefaultBenchmark: (benchmark) => set({ defaultBenchmark: benchmark }),
    }),
    {
      name: 'meridian-app-store',
      // commandPaletteOpen is transient — don't persist it
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        recentTickers: state.recentTickers,
        preferredChartType: state.preferredChartType,
        defaultBenchmark: state.defaultBenchmark,
      }),
    },
  ),
);
