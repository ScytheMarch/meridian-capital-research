"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Star,
  Filter,
  X,
  TrendingUp,
  TrendingDown,
  Search,
} from "lucide-react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type PaginationState,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { useScreener } from "@/lib/hooks/use-market-data";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { useWatchlistStore, selectActiveWatchlist } from "@/lib/stores/watchlist-store";
import {
  cn,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatMarketCap,
  formatCompactNumber,
  getChangeColor,
  getChangeBg,
} from "@/lib/utils";
import type { ScreenerResult, ScreenerFilter } from "@/lib/providers/types";

// ── Constants ─────────────────────────────────────────────────────────────────

const GICS_SECTORS = [
  "All Sectors",
  "Communication Services",
  "Consumer Discretionary",
  "Consumer Staples",
  "Energy",
  "Financials",
  "Health Care",
  "Industrials",
  "Information Technology",
  "Materials",
  "Real Estate",
  "Utilities",
];

const PRESET_SCREENS: {
  label: string;
  icon: React.ReactNode;
  filter: ScreenerFilter;
}[] = [
  {
    label: "Value Stocks",
    icon: <TrendingUp size={12} />,
    filter: { maxPe: 15, minDividendYield: 2 },
  },
  {
    label: "High Dividend",
    icon: <Star size={12} />,
    filter: { minDividendYield: 3, sortBy: "dividendYield", sortDir: "desc" },
  },
  {
    label: "Growth Leaders",
    icon: <TrendingUp size={12} />,
    filter: { minRevenueGrowth: 15, minEarningsGrowth: 15 },
  },
  {
    label: "Momentum Picks",
    icon: <TrendingDown size={12} />,
    filter: { sortBy: "changePercent", sortDir: "desc" },
  },
];

// ── Filter State ──────────────────────────────────────────────────────────────

interface FilterValues {
  sector: string;
  minMarketCap: string;
  maxMarketCap: string;
  minPe: string;
  maxPe: string;
  minDividendYield: string;
  minBeta: string;
  maxBeta: string;
  minRevenueGrowth: string;
}

const DEFAULT_FILTER: FilterValues = {
  sector: "All Sectors",
  minMarketCap: "",
  maxMarketCap: "",
  minPe: "",
  maxPe: "",
  minDividendYield: "",
  minBeta: "",
  maxBeta: "",
  minRevenueGrowth: "",
};

function filtersToScreenerFilter(
  values: FilterValues,
  sortBy?: keyof ScreenerResult,
  sortDir?: "asc" | "desc"
): ScreenerFilter {
  const f: ScreenerFilter = {};
  if (values.sector && values.sector !== "All Sectors") f.sector = values.sector;
  if (values.minMarketCap) f.minMarketCap = parseFloat(values.minMarketCap) * 1e9;
  if (values.maxMarketCap) f.maxMarketCap = parseFloat(values.maxMarketCap) * 1e9;
  if (values.minPe) f.minPe = parseFloat(values.minPe);
  if (values.maxPe) f.maxPe = parseFloat(values.maxPe);
  if (values.minDividendYield) f.minDividendYield = parseFloat(values.minDividendYield);
  if (values.minBeta) f.minBeta = parseFloat(values.minBeta);
  if (values.maxBeta) f.maxBeta = parseFloat(values.maxBeta);
  if (values.minRevenueGrowth) f.minRevenueGrowth = parseFloat(values.minRevenueGrowth);
  if (sortBy) f.sortBy = sortBy;
  if (sortDir) f.sortDir = sortDir;
  return f;
}

// ── CSV Export ────────────────────────────────────────────────────────────────

function exportToCsv(rows: ScreenerResult[]) {
  const headers = [
    "Symbol",
    "Name",
    "Price",
    "Change%",
    "Market Cap",
    "P/E",
    "Div Yield%",
    "Beta",
    "Sector",
    "52W High",
    "52W Low",
  ];
  const csvRows = rows.map((r) =>
    [
      r.symbol,
      `"${r.name}"`,
      r.price,
      r.changePercent?.toFixed(2) ?? "",
      r.marketCap,
      r.pe ?? "",
      r.dividendYield ?? "",
      r.beta,
      `"${r.sector}"`,
      r.high52w,
      r.low52w,
    ].join(",")
  );
  const blob = new Blob([[headers.join(","), ...csvRows].join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `screener-results-${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Column Definitions ────────────────────────────────────────────────────────

function buildColumns(
  onWatchlist: (symbol: string) => void,
  watchedSymbols: Set<string>
): ColumnDef<ScreenerResult>[] {
  return [
    {
      id: "watchlist",
      header: "",
      size: 36,
      cell: ({ row }) => {
        const symbol = row.original.symbol;
        const watched = watchedSymbols.has(symbol);
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onWatchlist(symbol);
            }}
            className={cn(
              "flex items-center justify-center w-6 h-6 rounded transition-colors",
              watched
                ? "text-amber-400 hover:text-amber-300"
                : "text-surface-600 hover:text-amber-400"
            )}
            title={watched ? "Remove from watchlist" : "Add to watchlist"}
          >
            <Star size={13} fill={watched ? "currentColor" : "none"} />
          </button>
        );
      },
      enableSorting: false,
    },
    {
      accessorKey: "symbol",
      header: "Symbol",
      cell: ({ getValue }) => (
        <Link
          href={`/dashboard/stocks/${getValue<string>()}`}
          className="font-mono font-bold text-brand-400 hover:text-brand-300 transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          {getValue<string>()}
        </Link>
      ),
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ getValue }) => (
        <span className="text-surface-300 text-xs max-w-[160px] truncate block">
          {getValue<string>()}
        </span>
      ),
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ getValue }) => (
        <span className="font-mono tabular-nums text-surface-100">
          {formatCurrency(getValue<number>())}
        </span>
      ),
    },
    {
      accessorKey: "changePercent",
      header: "Change%",
      cell: ({ getValue }) => {
        const v = getValue<number>();
        return (
          <Badge variant={v >= 0 ? "positive" : "negative"} className="font-mono text-[10px]">
            {formatPercent(v)}
          </Badge>
        );
      },
    },
    {
      accessorKey: "marketCap",
      header: "Mkt Cap",
      cell: ({ getValue }) => (
        <span className="font-mono tabular-nums text-surface-300 text-xs">
          {formatMarketCap(getValue<number>())}
        </span>
      ),
    },
    {
      accessorKey: "pe",
      header: "P/E",
      cell: ({ getValue }) => {
        const v = getValue<number | null>();
        return (
          <span className="font-mono tabular-nums text-surface-300 text-xs">
            {v != null ? formatNumber(v, 1) : "—"}
          </span>
        );
      },
    },
    {
      accessorKey: "dividendYield",
      header: "Div%",
      cell: ({ getValue }) => {
        const v = getValue<number | null>();
        return (
          <span className="font-mono tabular-nums text-surface-300 text-xs">
            {v != null ? `${formatNumber(v, 2)}%` : "—"}
          </span>
        );
      },
    },
    {
      accessorKey: "beta",
      header: "Beta",
      cell: ({ getValue }) => (
        <span className="font-mono tabular-nums text-surface-300 text-xs">
          {formatNumber(getValue<number>(), 2)}
        </span>
      ),
    },
    {
      accessorKey: "sector",
      header: "Sector",
      cell: ({ getValue }) => (
        <span className="text-surface-500 text-xs truncate block max-w-[120px]">
          {getValue<string>()}
        </span>
      ),
    },
    {
      accessorKey: "high52w",
      header: "52W Hi",
      cell: ({ getValue }) => (
        <span className="font-mono tabular-nums text-surface-400 text-xs">
          {formatCurrency(getValue<number>())}
        </span>
      ),
    },
    {
      accessorKey: "low52w",
      header: "52W Lo",
      cell: ({ getValue }) => (
        <span className="font-mono tabular-nums text-surface-400 text-xs">
          {formatCurrency(getValue<number>())}
        </span>
      ),
    },
  ];
}

// ── Filter Panel ──────────────────────────────────────────────────────────────

interface FilterPanelProps {
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  onApply: () => void;
  onReset: () => void;
}

function FilterPanel({ values, onChange, onApply, onReset }: FilterPanelProps) {
  function set(key: keyof FilterValues, val: string) {
    onChange({ ...values, [key]: val });
  }

  function handleChange(key: keyof FilterValues) {
    return (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value);
  }

  return (
    <Card className="border-white/8 bg-[var(--bg-elevated)]">
      <CardContent className="p-4 space-y-4">
        {/* Row 1: Sector + Market Cap */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              Sector
            </label>
            <Select value={values.sector} onValueChange={(v: string) => set("sector", v)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GICS_SECTORS.map((s) => (
                  <SelectItem key={s} value={s} className="text-xs">
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              Mkt Cap Min ($B)
            </label>
            <Input
              placeholder="e.g. 1"
              value={values.minMarketCap}
              onChange={handleChange("minMarketCap")}
              className="h-9 text-xs"
              type="number"
              min={0}
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              Mkt Cap Max ($B)
            </label>
            <Input
              placeholder="e.g. 100"
              value={values.maxMarketCap}
              onChange={handleChange("maxMarketCap")}
              className="h-9 text-xs"
              type="number"
              min={0}
            />
          </div>
        </div>

        {/* Row 2: P/E, Dividend Yield, Beta */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              P/E Min
            </label>
            <Input
              placeholder="e.g. 5"
              value={values.minPe}
              onChange={handleChange("minPe")}
              className="h-9 text-xs"
              type="number"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              P/E Max
            </label>
            <Input
              placeholder="e.g. 30"
              value={values.maxPe}
              onChange={handleChange("maxPe")}
              className="h-9 text-xs"
              type="number"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              Div Yield Min (%)
            </label>
            <Input
              placeholder="e.g. 2"
              value={values.minDividendYield}
              onChange={handleChange("minDividendYield")}
              className="h-9 text-xs"
              type="number"
              step={0.1}
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              Beta Min
            </label>
            <Input
              placeholder="e.g. 0.5"
              value={values.minBeta}
              onChange={handleChange("minBeta")}
              className="h-9 text-xs"
              type="number"
              step={0.1}
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              Beta Max
            </label>
            <Input
              placeholder="e.g. 2"
              value={values.maxBeta}
              onChange={handleChange("maxBeta")}
              className="h-9 text-xs"
              type="number"
              step={0.1}
            />
          </div>
        </div>

        {/* Row 3: Revenue Growth */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
              Revenue Growth Min (%)
            </label>
            <Input
              placeholder="e.g. 10"
              value={values.minRevenueGrowth}
              onChange={handleChange("minRevenueGrowth")}
              className="h-9 text-xs"
              type="number"
            />
          </div>
          <div />
          <Button
            variant="outline"
            size="sm"
            onClick={onReset}
            className="h-9 text-xs border-white/10 hover:border-white/20"
          >
            <X size={13} className="mr-1.5" />
            Reset
          </Button>
          <Button
            size="sm"
            onClick={onApply}
            className="h-9 text-xs bg-brand-600 hover:bg-brand-500 text-white"
          >
            Apply Filters
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ScreenerPage() {
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [filterValues, setFilterValues] = React.useState<FilterValues>(DEFAULT_FILTER);
  const [appliedFilter, setAppliedFilter] = React.useState<ScreenerFilter>({});
  const [activePreset, setActivePreset] = React.useState<string | null>(null);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState("");
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 25,
  });
  const { pageSize } = pagination;
  const setPageSize = React.useCallback(
    (size: number) => setPagination({ pageIndex: 0, pageSize: size }),
    [],
  );

  const watchlistStore = useWatchlistStore();
  const activeWatchlist = selectActiveWatchlist(watchlistStore);

  const watchedSymbols = React.useMemo(
    () => new Set<string>(activeWatchlist?.tickers ?? []),
    [activeWatchlist]
  );

  const {
    data: screenerData,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useScreener(appliedFilter);
  const results: ScreenerResult[] = screenerData ?? [];

  function handleApply() {
    setAppliedFilter(filtersToScreenerFilter(filterValues));
    setActivePreset(null);
  }

  function handleReset() {
    setFilterValues(DEFAULT_FILTER);
    setAppliedFilter({});
    setActivePreset(null);
  }

  function handlePreset(preset: (typeof PRESET_SCREENS)[number]) {
    if (activePreset === preset.label) {
      handleReset();
      return;
    }
    setActivePreset(preset.label);
    setAppliedFilter(preset.filter);
    setFilterValues(DEFAULT_FILTER);
  }

  function handleWatchlist(symbol: string) {
    if (!activeWatchlist) return;
    if (watchedSymbols.has(symbol)) {
      watchlistStore.removeTicker(activeWatchlist.id, symbol);
    } else {
      watchlistStore.addTicker(activeWatchlist.id, symbol);
    }
  }

  const columns = React.useMemo(
    () => buildColumns(handleWatchlist, watchedSymbols),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [watchedSymbols]
  );

  const table = useReactTable({
    data: results,
    columns,
    state: { sorting, globalFilter, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    autoResetPageIndex: false,
  });

  const filteredRows = table.getFilteredRowModel().rows;
  const totalFiltered = filteredRows.length;
  const pageRows = table.getRowModel().rows;

  return (
    <div className="space-y-6">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-surface-100 leading-none mb-1">
            Stock Screener
          </h1>
          <p className="text-xs text-surface-500">
            Filter and sort stocks by fundamental and technical criteria
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportToCsv(filteredRows.map((r) => r.original))}
            className="h-9 text-xs border-white/10 hover:border-white/20"
            disabled={filteredRows.length === 0}
          >
            <Download size={13} className="mr-1.5" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setFilterOpen((v) => !v)}
            className={cn(
              "h-9 text-xs border-white/10 hover:border-white/20",
              filterOpen && "border-brand-500/50 text-brand-400"
            )}
          >
            <Filter size={13} className="mr-1.5" />
            Filters
            {Object.keys(appliedFilter).length > 0 && (
              <span className="ml-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[9px] font-bold text-white">
                {Object.keys(appliedFilter).length}
              </span>
            )}
          </Button>
        </div>
      </div>

      <ConceptCard
        what="A stock screener filters the universe of public companies down to ones that meet fundamental and technical criteria you set — market cap, P/E, sector, growth, profitability, leverage, and so on."
        why="The U.S. stock market has 5,000+ tickers. You can't research them all. A screener lets you narrow down to a working list of, say, 'mid-cap profitable healthcare companies trading below 15× earnings' — then you do the deeper work on those."
        howToRead={
          <>
            Click <em>Filters</em> to set criteria. The table updates live. Click any column header to
            sort. Click any ticker to open its full company profile, or hit "+ Watchlist" to track it.
            Export to CSV when you have a screen worth saving.
          </>
        }
        defaultOpen={false}
      />

      {/* ── Preset Chips ──────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        {PRESET_SCREENS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => handlePreset(preset)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-1.5",
              "text-xs font-medium border transition-all duration-150",
              activePreset === preset.label
                ? "bg-brand-600 border-brand-500 text-white"
                : "border-white/10 text-surface-400 hover:border-white/20 hover:text-surface-200 bg-[var(--bg-elevated)]"
            )}
          >
            {preset.icon}
            {preset.label}
          </button>
        ))}
        {(activePreset || Object.keys(appliedFilter).length > 0) && (
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-surface-600 hover:text-surface-400 border border-transparent transition-colors"
          >
            <X size={11} />
            Clear
          </button>
        )}
      </div>

      {/* ── Filter Panel ──────────────────────────────────────────────────── */}
      {filterOpen && (
        <FilterPanel
          values={filterValues}
          onChange={setFilterValues}
          onApply={handleApply}
          onReset={handleReset}
        />
      )}

      {/* ── Table Card ────────────────────────────────────────────────────── */}
      <Card className="border-white/8 bg-[var(--bg-elevated)]">
        <CardHeader className="px-5 pt-4 pb-3 border-b border-white/6">
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-sm font-semibold text-surface-300">
              {isLoading ? (
                <Skeleton className="h-4 w-40" />
              ) : (
                <span>
                  Showing{" "}
                  <span className="text-surface-100 font-bold">
                    {Math.min(pageSize, pageRows.length)}
                  </span>{" "}
                  of{" "}
                  <span className="text-surface-100 font-bold">{totalFiltered}</span>{" "}
                  results
                </span>
              )}
            </CardTitle>
            <div className="flex items-center gap-3">
              {/* Global search */}
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-surface-600 pointer-events-none"
                />
                <Input
                  placeholder="Search symbol or name…"
                  value={globalFilter}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setGlobalFilter(e.target.value)}
                  className="h-8 pl-8 pr-3 text-xs w-44 border-white/10"
                />
              </div>
              {/* Page size */}
              <Select
                value={String(pageSize)}
                onValueChange={(v: string) => setPageSize(Number(v))}
              >
                <SelectTrigger className="h-8 text-xs w-[80px] border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[10, 25, 50].map((n) => (
                    <SelectItem key={n} value={String(n)} className="text-xs">
                      {n} rows
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isError ? (
            <div className="p-8">
              <DataUnavailable
                message="Screener results are temporarily unavailable"
                onRetry={refetch}
                isRetrying={isFetching}
              />
            </div>
          ) : isLoading ? (
            <div className="space-y-0 divide-y divide-white/5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="px-5 py-3 flex items-center gap-4">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-3 w-16 ml-auto" />
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-10" />
                </div>
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="py-20 text-center">
              <Search size={32} className="mx-auto text-surface-700 mb-3" />
              <p className="text-sm text-surface-500 font-medium">No results found</p>
              <p className="text-xs text-surface-600 mt-1">
                Try adjusting your filters or selecting a different preset
              </p>
              <button
                onClick={handleReset}
                className="mt-4 text-xs text-brand-400 hover:text-brand-300 transition-colors"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  {table.getHeaderGroups().map((hg) => (
                    <tr key={hg.id} className="border-b border-white/6">
                      {hg.headers.map((header) => (
                        <th
                          key={header.id}
                          style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                          className={cn(
                            "px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-surface-600",
                            header.column.getCanSort() &&
                              "cursor-pointer select-none hover:text-surface-400 transition-colors"
                          )}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {header.isPlaceholder ? null : (
                            <span className="flex items-center gap-1">
                              {flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                              {header.column.getCanSort() && (
                                <span className="text-surface-700">
                                  {header.column.getIsSorted() === "asc" ? (
                                    <ArrowUpDown size={11} className="text-brand-400" />
                                  ) : header.column.getIsSorted() === "desc" ? (
                                    <ArrowUpDown size={11} className="text-brand-400 rotate-180" />
                                  ) : (
                                    <ArrowUpDown size={11} />
                                  )}
                                </span>
                              )}
                            </span>
                          )}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-white/4">
                  {pageRows.map((row) => (
                    <tr
                      key={row.id}
                      className="group hover:bg-white/3 transition-colors"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-3 py-2.5">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!isLoading && results.length > 0 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-white/6">
              <p className="text-xs text-surface-600">
                Page {table.getState().pagination.pageIndex + 1} of{" "}
                {table.getPageCount()}
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  className="h-7 w-7 p-0 border-white/10 hover:border-white/20"
                >
                  <ChevronLeft size={14} />
                </Button>
                {Array.from({ length: Math.min(5, table.getPageCount()) }).map((_, i) => {
                  const pageIdx = table.getState().pagination.pageIndex;
                  const start = Math.max(0, Math.min(pageIdx - 2, table.getPageCount() - 5));
                  const page = start + i;
                  if (page >= table.getPageCount()) return null;
                  return (
                    <Button
                      key={page}
                      variant="outline"
                      size="sm"
                      onClick={() => table.setPageIndex(page)}
                      className={cn(
                        "h-7 w-7 p-0 text-xs border-white/10 hover:border-white/20",
                        page === pageIdx && "bg-brand-600 border-brand-500 text-white hover:bg-brand-500"
                      )}
                    >
                      {page + 1}
                    </Button>
                  );
                })}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  className="h-7 w-7 p-0 border-white/10 hover:border-white/20"
                >
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
