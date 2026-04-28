"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Download,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Briefcase,
  History,
  Target,
  DollarSign,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
  PieChart,
  Pie,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { Separator } from "@/components/ui/separator";
import {
  usePortfolioStore,
  computeTaxLots,
  selectDividendRollup,
  type CostMethod,
  type Transaction,
} from "@/lib/stores/portfolio-store";
import { InfoTip } from "@/components/ui/info-tip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Layers, Coins } from "lucide-react";
import { useQuote, useProfile, useHistoricalPrices } from "@/lib/hooks/use-market-data";
import { correlationMatrix } from "@/lib/finance/risk";
import { cn, formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { StockQuote } from "@/lib/providers/types";

// ── Sector colors ─────────────────────────────────────────────────────────────

const SECTOR_COLORS: Record<string, string> = {
  Technology: "#6366f1",
  Healthcare: "#22c55e",
  Financials: "#3b82f6",
  "Consumer Discretionary": "#f59e0b",
  "Consumer Staples": "#84cc16",
  Industrials: "#f97316",
  Energy: "#ef4444",
  Materials: "#8b5cf6",
  Utilities: "#06b6d4",
  "Real Estate": "#ec4899",
  "Communication Services": "#14b8a6",
  Unknown: "#64748b",
};

// ── HoldingRow ────────────────────────────────────────────────────────────────

interface HoldingRowProps {
  portfolioId: string;
  ticker: string;
  shares: number;
  costBasis: number;
  totalValue: number;
  onRemove: (ticker: string) => void;
}

function HoldingRow({
  portfolioId,
  ticker,
  shares,
  costBasis,
  totalValue,
  onRemove,
}: HoldingRowProps) {
  const { data: quote, isLoading, isError, refetch, isFetching } = useQuote(ticker);

  const price = quote?.price ?? 0;
  const marketValue = price * shares;
  const totalCost = costBasis * shares;
  const gainLoss = marketValue - totalCost;
  const gainLossPct = totalCost > 0 ? (gainLoss / totalCost) * 100 : 0;
  const weight = totalValue > 0 ? (marketValue / totalValue) * 100 : 0;

  const isPositive = gainLoss >= 0;

  if (isError) {
    return (
      <tr className="border-b border-surface-800 hover:bg-surface-800/40 transition-colors">
        <td className="px-4 py-3">
          <Link
            href={`/dashboard/stocks/${ticker}`}
            className="font-semibold text-accent-400 hover:text-accent-300 transition-colors font-mono text-sm"
          >
            {ticker}
          </Link>
        </td>
        <td className="px-4 py-3 text-right text-surface-300 font-mono text-sm">
          {formatNumber(shares, 4)}
        </td>
        <td className="px-4 py-3 text-right text-surface-300 font-mono text-sm">
          {formatCurrency(costBasis)}
        </td>
        <td className="px-4 py-3" colSpan={5}>
          <DataUnavailable
            variant="inline"
            message={`Live quote unavailable for ${ticker}`}
            onRetry={() => refetch()}
            isRetrying={isFetching}
          />
        </td>
        <td className="px-4 py-3 text-center">
          <button
            onClick={() => onRemove(ticker)}
            className="text-surface-600 hover:text-red-400 transition-colors p-1 rounded hover:bg-red-500/10"
            title="Remove holding"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-b border-surface-800 hover:bg-surface-800/40 transition-colors">
      <td className="px-4 py-3">
        <Link
          href={`/dashboard/stocks/${ticker}`}
          className="font-semibold text-accent-400 hover:text-accent-300 transition-colors font-mono text-sm"
        >
          {ticker}
        </Link>
      </td>
      <td className="px-4 py-3 text-right text-surface-300 font-mono text-sm">
        {isLoading ? (
          <Skeleton className="h-4 w-16 ml-auto bg-surface-700" />
        ) : (
          formatNumber(shares, 4)
        )}
      </td>
      <td className="px-4 py-3 text-right text-surface-300 font-mono text-sm">
        {formatCurrency(costBasis)}
      </td>
      <td className="px-4 py-3 text-right font-mono text-sm">
        {isLoading ? (
          <Skeleton className="h-4 w-20 ml-auto bg-surface-700" />
        ) : (
          <span className="text-surface-100">{formatCurrency(price)}</span>
        )}
      </td>
      <td className="px-4 py-3 text-right font-mono text-sm">
        {isLoading ? (
          <Skeleton className="h-4 w-24 ml-auto bg-surface-700" />
        ) : (
          <span className="text-surface-100">{formatCurrency(marketValue)}</span>
        )}
      </td>
      <td className="px-4 py-3 text-right font-mono text-sm">
        {isLoading ? (
          <Skeleton className="h-4 w-20 ml-auto bg-surface-700" />
        ) : (
          <span className={isPositive ? "text-emerald-400" : "text-red-400"}>
            {isPositive ? "+" : ""}
            {formatCurrency(gainLoss)}
          </span>
        )}
      </td>
      <td className="px-4 py-3 text-right font-mono text-sm">
        {isLoading ? (
          <Skeleton className="h-4 w-16 ml-auto bg-surface-700" />
        ) : (
          <span className={isPositive ? "text-emerald-400" : "text-red-400"}>
            {isPositive ? "+" : ""}
            {gainLossPct.toFixed(2)}%
          </span>
        )}
      </td>
      <td className="px-4 py-3 text-right font-mono text-sm text-surface-400">
        {isLoading ? (
          <Skeleton className="h-4 w-12 ml-auto bg-surface-700" />
        ) : (
          `${weight.toFixed(1)}%`
        )}
      </td>
      <td className="px-4 py-3 text-center">
        <button
          onClick={() => onRemove(ticker)}
          className="text-surface-600 hover:text-red-400 transition-colors p-1 rounded hover:bg-red-500/10"
          title="Remove holding"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </td>
    </tr>
  );
}

// ── SectorChart ───────────────────────────────────────────────────────────────

interface SectorEntry {
  sector: string;
  value: number;
  pct: number;
}

function SectorChart({ data }: { data: SectorEntry[] }) {
  if (data.length === 0) return null;

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload as SectorEntry;
    return (
      <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl">
        <p className="text-surface-200 font-medium text-sm">{d.sector}</p>
        <p className="text-surface-400 text-xs mt-0.5">
          {formatCurrency(d.value)} &middot; {d.pct.toFixed(1)}%
        </p>
      </div>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
        <XAxis
          type="number"
          tickFormatter={(v) => `${v.toFixed(0)}%`}
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          domain={[0, 100]}
        />
        <YAxis
          type="category"
          dataKey="sector"
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={140}
        />
        <RechartsTooltip content={<CustomTooltip />} />
        <Bar dataKey="pct" radius={[0, 3, 3, 0]}>
          {data.map((entry) => (
            <Cell
              key={entry.sector}
              fill={SECTOR_COLORS[entry.sector] ?? SECTOR_COLORS.Unknown}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ── SectorAggregator — calls useProfile per ticker, aggregates sectors ────────

function useSectorAllocation(
  tickers: string[],
  values: Record<string, number>
): SectorEntry[] {
  // We need to call hooks unconditionally, so we always call for up to N tickers.
  // To avoid dynamic hook count issues, we collect sector data differently.
  // This component is rendered only once holdings are known.
  const [sectors, setSectors] = React.useState<SectorEntry[]>([]);

  // Build a map of sector => total value
  // This is driven by individual HoldingProfile components
  const [sectorMap, setSectorMap] = React.useState<Record<string, number>>({});

  const updateSector = React.useCallback(
    (ticker: string, sector: string, value: number) => {
      setSectorMap((prev) => {
        const next = { ...prev };
        // Clear old sector for this ticker — track by ticker
        return { ...next, [ticker + "__" + sector]: value };
      });
    },
    []
  );

  // Compute aggregated sector entries from sectorMap
  React.useEffect(() => {
    const agg: Record<string, number> = {};
    let total = 0;
    for (const [key, val] of Object.entries(sectorMap)) {
      const parts = key.split("__");
      if (parts.length < 2) continue;
      const sector = parts.slice(1).join("__");
      agg[sector] = (agg[sector] ?? 0) + val;
      total += val;
    }
    const entries: SectorEntry[] = Object.entries(agg)
      .map(([sector, value]) => ({
        sector,
        value,
        pct: total > 0 ? (value / total) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);
    setSectors(entries);
  }, [sectorMap]);

  return sectors;
}

// Individual profile fetcher that reports sector back
function HoldingProfileFetcher({
  ticker,
  value,
  onSector,
}: {
  ticker: string;
  value: number;
  onSector: (ticker: string, sector: string, value: number) => void;
}) {
  const { data: profile } = useProfile(ticker);
  const reported = React.useRef<string | null>(null);

  React.useEffect(() => {
    const sector = profile?.sector || "Unknown";
    if (reported.current !== sector + value) {
      reported.current = sector + value;
      onSector(ticker, sector, value);
    }
  }, [profile?.sector, value, ticker, onSector]);

  return null;
}

// ── Export CSV ────────────────────────────────────────────────────────────────

function exportCSV(
  portfolioName: string,
  holdings: Array<{
    ticker: string;
    shares: number;
    costBasis: number;
    quote?: StockQuote | null;
  }>
) {
  const rows = [
    ["Ticker", "Shares", "Cost Basis/Share", "Current Price", "Market Value", "Gain/Loss $", "Gain/Loss %"],
    ...holdings.map(({ ticker, shares, costBasis, quote }) => {
      const price = quote?.price ?? 0;
      const mv = price * shares;
      const cost = costBasis * shares;
      const gl = mv - cost;
      const glPct = cost > 0 ? (gl / cost) * 100 : 0;
      return [ticker, shares, costBasis, price, mv, gl.toFixed(2), glPct.toFixed(2) + "%"];
    }),
  ];
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${portfolioName.replace(/\s+/g, "_")}_holdings.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Main QuoteCache — one hook call per ticker, stored in state ───────────────

function QuoteCache({
  tickers,
  onQuotes,
}: {
  tickers: string[];
  onQuotes: (quotes: Record<string, StockQuote | null>) => void;
}) {
  // We can't use hooks in loops, so we use a recursive component approach
  return null;
}

// Individual quote fetcher
function SingleQuoteFetcher({
  ticker,
  onQuote,
}: {
  ticker: string;
  onQuote: (ticker: string, quote: StockQuote | null) => void;
}) {
  const { data: quote } = useQuote(ticker);
  const prev = React.useRef<StockQuote | null | undefined>(undefined);

  React.useEffect(() => {
    if (quote !== prev.current) {
      prev.current = quote ?? null;
      onQuote(ticker, quote ?? null);
    }
  }, [quote, ticker, onQuote]);

  return null;
}

// ── Correlation Matrix ──────────────────────────────────────────────────────

function CorrelationHeatmap({ tickers }: { tickers: string[] }) {
  // Fetch historical prices for each ticker
  const priceQueries = tickers.map((t) => useHistoricalPrices(t, 252));
  const allLoaded = priceQueries.every((q) => !q.isLoading && q.data);
  const anyError = priceQueries.some((q) => q.isError);
  const anyFetching = priceQueries.some((q) => q.isFetching);

  if (anyError && tickers.length >= 2) {
    return (
      <Card className="bg-surface-900 border-surface-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-surface-200 flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand-400" />
            Correlation Matrix
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataUnavailable
            message="Unable to load correlation data"
            detail="One or more tickers could not fetch historical prices."
            onRetry={() => priceQueries.forEach((q) => q.refetch())}
            isRetrying={anyFetching}
          />
        </CardContent>
      </Card>
    );
  }

  if (!allLoaded || tickers.length < 2) return null;

  // Compute daily returns for each ticker
  const returnSeries: Record<string, number[]> = {};
  const minLen = Math.min(...priceQueries.map((q) => q.data?.length ?? 0));
  if (minLen < 10) return null;

  tickers.forEach((ticker, i) => {
    const prices = priceQueries[i].data!;
    const returns: number[] = [];
    for (let j = 1; j < Math.min(prices.length, minLen); j++) {
      returns.push((prices[j].close - prices[j - 1].close) / prices[j - 1].close);
    }
    returnSeries[ticker] = returns;
  });

  // Trim all to same length
  const shortest = Math.min(...Object.values(returnSeries).map((r) => r.length));
  for (const t of tickers) {
    returnSeries[t] = returnSeries[t].slice(0, shortest);
  }

  const result = correlationMatrix(returnSeries);

  const colorScale = (v: number) => {
    if (v >= 0.7) return "bg-emerald-500/60 text-emerald-100";
    if (v >= 0.3) return "bg-emerald-500/30 text-emerald-200";
    if (v >= -0.3) return "bg-surface-700/50 text-surface-300";
    if (v >= -0.7) return "bg-red-500/30 text-red-200";
    return "bg-red-500/60 text-red-100";
  };

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <Activity className="h-4 w-4 text-brand-400" />
          Correlation Matrix
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="text-xs font-mono">
            <thead>
              <tr>
                <th className="p-2" />
                {result.assets.map((a) => (
                  <th key={a} className="p-2 text-surface-400 font-medium">{a}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.assets.map((row, i) => (
                <tr key={row}>
                  <td className="p-2 text-surface-400 font-medium">{row}</td>
                  {result.matrix[i].map((val, j) => (
                    <td
                      key={j}
                      className={cn("p-2 text-center rounded-sm min-w-[52px]", colorScale(val))}
                    >
                      {val.toFixed(2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Performance Chart ───────────────────────────────────────────────────────

function PerformanceChart({
  tickers,
  weights,
  benchmark,
}: {
  tickers: string[];
  weights: Record<string, number>;
  benchmark: string;
}) {
  const allQueries = tickers.map((t) => useHistoricalPrices(t, 252));
  const benchmarkQuery = useHistoricalPrices(benchmark, 252);
  const allLoaded = allQueries.every((q) => !q.isLoading && q.data) && !benchmarkQuery.isLoading && benchmarkQuery.data;
  const anyError = allQueries.some((q) => q.isError) || benchmarkQuery.isError;
  const anyFetching = allQueries.some((q) => q.isFetching) || benchmarkQuery.isFetching;

  if (anyError && tickers.length > 0) {
    return (
      <Card className="bg-surface-900 border-surface-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-surface-200 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-400" />
            Performance vs {benchmark}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataUnavailable
            message="Unable to load performance data"
            detail="Historical prices for one or more holdings could not be fetched."
            onRetry={() => {
              allQueries.forEach((q) => q.refetch());
              benchmarkQuery.refetch();
            }}
            isRetrying={anyFetching}
          />
        </CardContent>
      </Card>
    );
  }

  if (!allLoaded || tickers.length === 0) return null;

  const bmPrices = benchmarkQuery.data!;
  const totalWeight = Object.values(weights).reduce((s, w) => s + w, 0) || 1;

  // Build cumulative returns — assume equal-weight rebalance daily
  const minLen = Math.min(bmPrices.length, ...allQueries.map((q) => q.data!.length));
  if (minLen < 5) return null;

  const chartData: Array<{ date: string; portfolio: number; benchmark: number }> = [];

  for (let d = 0; d < minLen; d++) {
    const date = bmPrices[d].date;
    let portReturn = 0;
    tickers.forEach((ticker, i) => {
      const prices = allQueries[i].data!;
      const w = (weights[ticker] ?? 0) / totalWeight;
      const cumRet = (prices[d].close - prices[0].close) / prices[0].close;
      portReturn += w * cumRet;
    });
    const bmReturn = (bmPrices[d].close - bmPrices[0].close) / bmPrices[0].close;
    chartData.push({
      date,
      portfolio: parseFloat((portReturn * 100).toFixed(2)),
      benchmark: parseFloat((bmReturn * 100).toFixed(2)),
    });
  }

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-brand-400" />
          Performance vs {benchmark}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="date"
                tick={{ fill: "#94a3b8", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short" })}
                interval={Math.floor(chartData.length / 6)}
              />
              <YAxis
                tick={{ fill: "#94a3b8", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
              />
              <RechartsTooltip
                contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }}
                labelFormatter={(v) => new Date(v).toLocaleDateString()}
                formatter={(v: any, name: any) => [`${Number(v).toFixed(2)}%`, name === "portfolio" ? "Portfolio" : benchmark]}
              />
              <Line type="monotone" dataKey="portfolio" stroke="#6366f1" strokeWidth={2} dot={false} name="portfolio" />
              <Line type="monotone" dataKey="benchmark" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="benchmark" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Tax-Lot Panel ───────────────────────────────────────────────────────────
//
// Walks the transaction history under the chosen cost method and renders:
//   1. Open lots (shares still held, with original buy date + cost basis)
//   2. Realized gains (closed sells with their matched buy-side cost basis)
//   3. Long-term vs. short-term split
// Educational accounting only — NOT IRS-grade. Wash sales not modeled.

interface TaxLotPanelProps {
  portfolioId: string;
  transactions: Transaction[];
  costMethod: CostMethod;
}

function TaxLotPanel({
  portfolioId,
  transactions,
  costMethod,
}: TaxLotPanelProps) {
  const setCostMethod = usePortfolioStore((s) => s.setCostMethod);
  const report = React.useMemo(
    () => computeTaxLots(transactions, costMethod),
    [transactions, costMethod],
  );

  const hasAnyActivity =
    report.openLots.length > 0 || report.realized.length > 0;
  if (!hasAnyActivity) return null;

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <CardTitle className="text-base text-surface-200 flex items-center gap-2">
            <Layers className="h-4 w-4 text-brand-400" />
            Tax Lots
            <InfoTip>
              Open lots are shares you still hold, broken out by acquisition
              date and cost basis. Realized gains are sells matched against
              earlier buys under the chosen accounting method. Educational
              only — not IRS-grade.
            </InfoTip>
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-surface-600">
              Method
            </span>
            <Select
              value={costMethod}
              onValueChange={(v) => setCostMethod(portfolioId, v as CostMethod)}
            >
              <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-surface-800 border-surface-700">
                <SelectItem value="fifo" className="text-surface-200 focus:bg-surface-700 text-xs">
                  FIFO
                </SelectItem>
                <SelectItem value="lifo" className="text-surface-200 focus:bg-surface-700 text-xs">
                  LIFO
                </SelectItem>
                <SelectItem value="avg" className="text-surface-200 focus:bg-surface-700 text-xs">
                  Average cost
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Realized totals */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg border border-surface-800 bg-surface-800/40 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-1">
              Total realized
            </p>
            <p
              className={cn(
                "text-base font-mono font-semibold tabular-nums",
                report.totalRealizedGain >= 0
                  ? "text-emerald-400"
                  : "text-red-400",
              )}
            >
              {formatCurrency(report.totalRealizedGain)}
            </p>
          </div>
          <div className="rounded-lg border border-surface-800 bg-surface-800/40 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-1">
              Long-term
            </p>
            <p className="text-base font-mono font-semibold text-surface-200 tabular-nums">
              {formatCurrency(report.longTermRealizedGain)}
            </p>
          </div>
          <div className="rounded-lg border border-surface-800 bg-surface-800/40 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-1">
              Short-term
            </p>
            <p className="text-base font-mono font-semibold text-surface-200 tabular-nums">
              {formatCurrency(report.shortTermRealizedGain)}
            </p>
          </div>
        </div>

        {/* Open lots */}
        {report.openLots.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-2">
              Open lots ({report.openLots.length})
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-surface-800">
                    {["Ticker", "Acquired", "Shares", "Cost Basis", "Total Cost", "Holding"].map(
                      (h) => (
                        <th
                          key={h}
                          className="px-3 py-2 text-left font-medium text-surface-500"
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {report.openLots
                    .sort((a, b) => a.acquiredOn.localeCompare(b.acquiredOn))
                    .map((lot, i) => {
                      const today = new Date();
                      const acq = new Date(lot.acquiredOn);
                      const days = Math.round(
                        (today.getTime() - acq.getTime()) / 86_400_000,
                      );
                      return (
                        <tr
                          key={`${lot.sourceTxnId}-${i}`}
                          className="border-b border-surface-800/60 hover:bg-surface-800/30"
                        >
                          <td className="px-3 py-2 font-mono font-semibold text-surface-200">
                            {lot.ticker}
                          </td>
                          <td className="px-3 py-2 text-surface-400 font-mono">
                            {lot.acquiredOn}
                          </td>
                          <td className="px-3 py-2 text-surface-300 font-mono tabular-nums">
                            {formatNumber(lot.shares, 4)}
                          </td>
                          <td className="px-3 py-2 text-surface-300 font-mono tabular-nums">
                            {formatCurrency(lot.costBasis)}
                          </td>
                          <td className="px-3 py-2 text-surface-200 font-mono font-medium tabular-nums">
                            {formatCurrency(lot.shares * lot.costBasis)}
                          </td>
                          <td className="px-3 py-2">
                            <Badge
                              className={cn(
                                "text-[10px] border-0",
                                days > 365
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-amber-500/15 text-amber-300",
                              )}
                            >
                              {days > 365 ? "Long-term" : `${days}d`}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Realized */}
        {report.realized.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-2">
              Realized gains ({report.realized.length})
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-surface-800">
                    {["Ticker", "Acquired", "Closed", "Shares", "Basis", "Sale", "Gain", ""].map(
                      (h) => (
                        <th
                          key={h}
                          className="px-3 py-2 text-left font-medium text-surface-500"
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {report.realized.map((r, i) => (
                    <tr
                      key={i}
                      className="border-b border-surface-800/60 hover:bg-surface-800/30"
                    >
                      <td className="px-3 py-2 font-mono font-semibold text-surface-200">
                        {r.ticker}
                      </td>
                      <td className="px-3 py-2 text-surface-400 font-mono">
                        {r.acquiredOn}
                      </td>
                      <td className="px-3 py-2 text-surface-400 font-mono">
                        {r.closedOn}
                      </td>
                      <td className="px-3 py-2 text-surface-300 font-mono tabular-nums">
                        {formatNumber(r.shares, 4)}
                      </td>
                      <td className="px-3 py-2 text-surface-300 font-mono tabular-nums">
                        {formatCurrency(r.costBasis)}
                      </td>
                      <td className="px-3 py-2 text-surface-300 font-mono tabular-nums">
                        {formatCurrency(r.salePrice)}
                      </td>
                      <td
                        className={cn(
                          "px-3 py-2 font-mono font-semibold tabular-nums",
                          r.gainDollars >= 0
                            ? "text-emerald-400"
                            : "text-red-400",
                        )}
                      >
                        {formatCurrency(r.gainDollars)}
                      </td>
                      <td className="px-3 py-2">
                        <Badge
                          className={cn(
                            "text-[10px] border-0",
                            r.longTerm
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-amber-500/15 text-amber-300",
                          )}
                        >
                          {r.longTerm ? "LT" : "ST"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Dividend Tracker ────────────────────────────────────────────────────────
//
// Records dividend payments per ticker and computes a trailing-12m yield
// estimate from the last four payments. Pure localStorage; the user types
// per-share amounts as they arrive.

interface DividendPanelProps {
  portfolioId: string;
  portfolio: import("@/lib/stores/portfolio-store").Portfolio;
}

function DividendPanel({ portfolioId, portfolio }: DividendPanelProps) {
  const addDividend = usePortfolioStore((s) => s.addDividend);
  const [ticker, setTicker] = React.useState("");
  const [perShare, setPerShare] = React.useState("");
  const [date, setDate] = React.useState(() =>
    new Date().toISOString().split("T")[0],
  );
  const [error, setError] = React.useState("");

  const rollup = React.useMemo(
    () => selectDividendRollup(portfolio),
    [portfolio],
  );
  const totalIncome = rollup.reduce((s, r) => s + r.totalReceived, 0);

  const handleAdd = () => {
    setError("");
    const sym = ticker.trim().toUpperCase();
    const amount = parseFloat(perShare);
    if (!sym) {
      setError("Enter a ticker.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Per-share amount must be a positive number.");
      return;
    }
    if (!portfolio.holdings.some((h) => h.ticker === sym)) {
      setError(
        `${sym} isn't in this portfolio — add the position first so we can record shares-on-record.`,
      );
      return;
    }
    addDividend(portfolioId, sym, amount, date);
    setTicker("");
    setPerShare("");
  };

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <Coins className="h-4 w-4 text-brand-400" />
          Dividend Tracker
          <InfoTip>
            Record cash dividend payments as they arrive. We sum the total
            income and estimate a trailing annual rate from the last four
            payments per ticker.
          </InfoTip>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Record dividend form */}
        <div className="rounded-lg border border-surface-800 bg-surface-800/40 p-4 space-y-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600">
            Record a payment
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <Input
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder="Ticker"
              className="bg-surface-800 border-surface-700 text-surface-100 font-mono uppercase h-8 text-xs"
            />
            <Input
              value={perShare}
              onChange={(e) => setPerShare(e.target.value)}
              placeholder="$ per share"
              type="number"
              step="0.01"
              min="0"
              className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs"
            />
            <Input
              value={date}
              onChange={(e) => setDate(e.target.value)}
              type="date"
              className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs"
            />
            <Button
              onClick={handleAdd}
              size="sm"
              className="bg-accent-600 hover:bg-accent-700 text-white h-8 text-xs gap-1"
            >
              <Plus className="h-3 w-3" />
              Record
            </Button>
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        {rollup.length === 0 ? (
          <p className="text-xs text-surface-600 italic text-center py-4">
            No dividends recorded yet. Once you log a payment, totals and
            trailing-yield estimates appear here.
          </p>
        ) : (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-surface-600">
                Lifetime dividend income
              </span>
              <span className="text-base font-mono font-semibold text-emerald-400 tabular-nums">
                {formatCurrency(totalIncome)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-surface-800">
                    {["Ticker", "Payments", "Last paid", "TTM / share", "Total received"].map(
                      (h) => (
                        <th
                          key={h}
                          className="px-3 py-2 text-left font-medium text-surface-500"
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rollup.map((r) => (
                    <tr
                      key={r.ticker}
                      className="border-b border-surface-800/60 hover:bg-surface-800/30"
                    >
                      <td className="px-3 py-2 font-mono font-semibold text-surface-200">
                        {r.ticker}
                      </td>
                      <td className="px-3 py-2 text-surface-300 font-mono tabular-nums">
                        {r.paymentCount}
                      </td>
                      <td className="px-3 py-2 text-surface-400 font-mono">
                        {r.lastPaidOn}
                      </td>
                      <td className="px-3 py-2 text-surface-200 font-mono tabular-nums">
                        {formatCurrency(r.trailingAnnualPerShare)}
                      </td>
                      <td className="px-3 py-2 text-emerald-400 font-mono font-medium tabular-nums">
                        {formatCurrency(r.totalReceived)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ── Transaction History ─────────────────────────────────────────────────────

function TransactionHistory({ transactions }: { transactions: Transaction[] }) {
  if (!transactions || transactions.length === 0) return null;
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <History className="h-4 w-4 text-brand-400" />
          Transaction History
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-800">
                {["Date", "Action", "Ticker", "Shares", "Price", "Total"].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-xs font-medium text-surface-500 text-left last:text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((txn) => (
                <tr key={txn.id} className="border-b border-surface-800/50 hover:bg-surface-800/40">
                  <td className="px-4 py-2.5 text-surface-400 text-xs">{txn.date}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant="outline" className={cn(
                      "text-2xs",
                      txn.action === "buy"
                        ? "text-emerald-400 border-emerald-400/30"
                        : txn.action === "sell"
                          ? "text-red-400 border-red-400/30"
                          : "text-amber-300 border-amber-400/30"
                    )}>
                      {txn.action === "dividend" ? "DIV" : txn.action.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-sm text-surface-200">{txn.ticker}</td>
                  <td className="px-4 py-2.5 font-mono text-sm text-surface-300">{formatNumber(txn.shares, 4)}</td>
                  <td className="px-4 py-2.5 font-mono text-sm text-surface-300">{formatCurrency(txn.price)}</td>
                  <td className="px-4 py-2.5 font-mono text-sm text-surface-200 text-right">{formatCurrency(txn.shares * txn.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Dividend Income Tracker ─────────────────────────────────────────────────

function DividendTracker({
  holdings,
  quotes,
}: {
  holdings: Array<{ ticker: string; shares: number }>;
  quotes: Record<string, StockQuote | null>;
}) {
  // Estimate annual dividend income from dividend yield
  const dividends = holdings.map((h) => {
    const q = quotes[h.ticker];
    if (!q) return { ticker: h.ticker, shares: h.shares, annualDiv: 0, income: 0 };
    const divYield = (q as any).dividendYield ?? 0;
    const annualDivPerShare = q.price * divYield;
    return {
      ticker: h.ticker,
      shares: h.shares,
      annualDiv: annualDivPerShare,
      income: annualDivPerShare * h.shares,
    };
  }).filter((d) => d.income > 0);

  const totalIncome = dividends.reduce((s, d) => s + d.income, 0);
  if (totalIncome === 0) return null;

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-emerald-400" />
          Estimated Annual Dividend Income
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6 mb-4">
          <div>
            <p className="text-xs text-surface-500">Total Annual Income</p>
            <p className="text-2xl font-bold font-mono text-emerald-400">{formatCurrency(totalIncome)}</p>
          </div>
          <div>
            <p className="text-xs text-surface-500">Monthly (est.)</p>
            <p className="text-lg font-bold font-mono text-surface-200">{formatCurrency(totalIncome / 12)}</p>
          </div>
        </div>
        <div className="space-y-2">
          {dividends.map((d) => (
            <div key={d.ticker} className="flex items-center justify-between text-sm">
              <span className="font-mono text-surface-300">{d.ticker}</span>
              <span className="font-mono text-emerald-400">{formatCurrency(d.income)}/yr</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Rebalancing Tool ────────────────────────────────────────────────────────

function RebalancingTool({
  portfolioId,
  holdings,
  quotes,
  targetWeights,
}: {
  portfolioId: string;
  holdings: Array<{ ticker: string; shares: number; costBasis: number }>;
  quotes: Record<string, StockQuote | null>;
  targetWeights: Record<string, number>;
}) {
  const { setTargetWeight } = usePortfolioStore();
  const totalValue = holdings.reduce((s, h) => s + (quotes[h.ticker]?.price ?? 0) * h.shares, 0);

  if (holdings.length === 0 || totalValue === 0) return null;

  const rows = holdings.map((h) => {
    const price = quotes[h.ticker]?.price ?? 0;
    const mv = price * h.shares;
    const currentWeight = (mv / totalValue) * 100;
    const target = targetWeights[h.ticker] ?? currentWeight;
    const diff = target - currentWeight;
    const dollarDiff = (diff / 100) * totalValue;
    const sharesDiff = price > 0 ? dollarDiff / price : 0;
    return {
      ticker: h.ticker,
      currentWeight,
      target,
      diff,
      dollarDiff,
      sharesDiff,
      price,
    };
  });

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <Target className="h-4 w-4 text-amber-400" />
          Rebalancing Tool
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-800">
                {["Ticker", "Current %", "Target %", "Diff", "Trade ($)", "Shares"].map((h) => (
                  <th key={h} className="px-3 py-2 text-xs font-medium text-surface-500 text-right first:text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.ticker} className="border-b border-surface-800/50">
                  <td className="px-3 py-2 font-mono text-surface-200">{r.ticker}</td>
                  <td className="px-3 py-2 text-right font-mono text-surface-400">{r.currentWeight.toFixed(1)}%</td>
                  <td className="px-3 py-2 text-right">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={r.target.toFixed(1)}
                      onChange={(e) => setTargetWeight(portfolioId, r.ticker, parseFloat(e.target.value) || 0)}
                      className="w-20 h-7 text-xs font-mono bg-surface-800 border-surface-700 text-surface-100 text-right ml-auto"
                    />
                  </td>
                  <td className={cn(
                    "px-3 py-2 text-right font-mono text-xs",
                    r.diff > 0.5 ? "text-emerald-400" : r.diff < -0.5 ? "text-red-400" : "text-surface-500"
                  )}>
                    {r.diff > 0 ? "+" : ""}{r.diff.toFixed(1)}%
                  </td>
                  <td className={cn(
                    "px-3 py-2 text-right font-mono text-xs",
                    r.dollarDiff > 0 ? "text-emerald-400" : r.dollarDiff < 0 ? "text-red-400" : "text-surface-500"
                  )}>
                    {r.dollarDiff > 0 ? "+" : ""}{formatCurrency(Math.abs(r.dollarDiff))}
                  </td>
                  <td className={cn(
                    "px-3 py-2 text-right font-mono text-xs",
                    r.sharesDiff > 0.01 ? "text-emerald-400" : r.sharesDiff < -0.01 ? "text-red-400" : "text-surface-500"
                  )}>
                    {r.sharesDiff > 0 ? "Buy " : r.sharesDiff < -0.01 ? "Sell " : ""}{Math.abs(r.sharesDiff).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function PortfolioDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";

  const { portfolios, addHolding, removeHolding, renamePortfolio } = usePortfolioStore();
  const portfolio = portfolios.find((p) => p.id === id);

  // Name editing
  const [editingName, setEditingName] = React.useState(false);
  const [nameInput, setNameInput] = React.useState("");

  // Add holding form
  const [ticker, setTicker] = React.useState("");
  const [shares, setShares] = React.useState("");
  const [costBasisInput, setCostBasisInput] = React.useState("");
  const [addError, setAddError] = React.useState("");

  // Quote cache for summary + CSV
  const [quotes, setQuotes] = React.useState<Record<string, StockQuote | null>>({});

  // Sector data
  const [sectorMap, setSectorMap] = React.useState<Record<string, { sector: string; value: number }>>({});

  const handleQuote = React.useCallback((t: string, q: StockQuote | null) => {
    setQuotes((prev) => ({ ...prev, [t]: q }));
  }, []);

  const handleSector = React.useCallback(
    (t: string, sector: string, value: number) => {
      setSectorMap((prev) => ({ ...prev, [t]: { sector, value } }));
    },
    []
  );

  if (!portfolio) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-surface-800 flex items-center justify-center mx-auto mb-4">
            <Briefcase className="h-10 w-10 text-surface-600" />
          </div>
          <h2 className="text-xl font-semibold text-surface-200 mb-2">Portfolio Not Found</h2>
          <p className="text-surface-500 text-sm mb-6">
            This portfolio may have been deleted or the URL is invalid.
          </p>
          <Button
            onClick={() => router.push("/dashboard/portfolio")}
            className="bg-accent-600 hover:bg-accent-700 text-white gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Portfolios
          </Button>
        </div>
      </div>
    );
  }

  // Computed values from cached quotes
  const totalValue = portfolio.holdings.reduce((sum, h) => {
    const price = quotes[h.ticker]?.price ?? 0;
    return sum + price * h.shares;
  }, 0);

  const totalCost = portfolio.holdings.reduce(
    (sum, h) => sum + h.costBasis * h.shares,
    0
  );

  const totalGainLoss = totalValue - totalCost;
  const totalGainLossPct = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;

  // Sector aggregation
  const sectorData: SectorEntry[] = React.useMemo(() => {
    const agg: Record<string, number> = {};
    for (const [ticker, { sector, value }] of Object.entries(sectorMap)) {
      agg[sector] = (agg[sector] ?? 0) + value;
    }
    const total = Object.values(agg).reduce((s, v) => s + v, 0);
    return Object.entries(agg)
      .map(([sector, value]) => ({
        sector,
        value,
        pct: total > 0 ? (value / total) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [sectorMap]);

  const handleAddHolding = () => {
    const t = ticker.trim().toUpperCase();
    const s = parseFloat(shares);
    const c = parseFloat(costBasisInput);
    if (!t) return setAddError("Ticker is required");
    if (isNaN(s) || s <= 0) return setAddError("Shares must be a positive number");
    if (isNaN(c) || c <= 0) return setAddError("Cost basis must be a positive number");
    if (portfolio.holdings.find((h) => h.ticker === t)) {
      return setAddError(`${t} is already in this portfolio`);
    }
    addHolding(id, { ticker: t, shares: s, costBasis: c });
    setTicker("");
    setShares("");
    setCostBasisInput("");
    setAddError("");
  };

  const handleRenameConfirm = () => {
    if (nameInput.trim()) {
      renamePortfolio(id, nameInput.trim());
    }
    setEditingName(false);
  };

  const handleExportCSV = () => {
    exportCSV(
      portfolio.name,
      portfolio.holdings.map((h) => ({
        ...h,
        quote: quotes[h.ticker],
      }))
    );
  };

  const isPositive = totalGainLoss >= 0;

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      {/* Invisible fetchers */}
      {portfolio.holdings.map((h) => (
        <React.Fragment key={h.ticker}>
          <SingleQuoteFetcher ticker={h.ticker} onQuote={handleQuote} />
          <HoldingProfileFetcher
            ticker={h.ticker}
            value={(quotes[h.ticker]?.price ?? 0) * h.shares}
            onSector={handleSector}
          />
        </React.Fragment>
      ))}

      <div className="max-w-screen-2xl mx-auto px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/dashboard/portfolio")}
              className="text-surface-500 hover:text-surface-300 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              {editingName ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleRenameConfirm();
                      if (e.key === "Escape") setEditingName(false);
                    }}
                    className="bg-surface-800 border-surface-700 text-surface-100 text-lg font-bold h-9 w-56"
                    autoFocus
                  />
                  <button
                    onClick={handleRenameConfirm}
                    className="text-emerald-400 hover:text-emerald-300 transition-colors"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setEditingName(false)}
                    className="text-surface-500 hover:text-surface-300 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-surface-50">{portfolio.name}</h1>
                  <button
                    onClick={() => {
                      setNameInput(portfolio.name);
                      setEditingName(true);
                    }}
                    className="text-surface-600 hover:text-surface-400 transition-colors"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-3 mt-1">
                <Badge
                  variant="outline"
                  className="text-xs border-surface-700 text-surface-400"
                >
                  vs {portfolio.benchmark}
                </Badge>
                <span className="text-xs text-surface-600">
                  Created {new Date(portfolio.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </div>
          <Button
            onClick={handleExportCSV}
            variant="outline"
            className="border-surface-700 text-surface-400 hover:text-surface-100 hover:border-surface-600 gap-2 shrink-0"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Value",
              value: formatCurrency(totalValue),
              sub: null,
              color: "text-surface-100",
            },
            {
              label: "Total Cost",
              value: formatCurrency(totalCost),
              sub: null,
              color: "text-surface-100",
            },
            {
              label: "Total Return",
              value: `${isPositive ? "+" : ""}${formatCurrency(totalGainLoss)}`,
              sub: null,
              color: isPositive ? "text-emerald-400" : "text-red-400",
            },
            {
              label: "Return %",
              value: `${isPositive ? "+" : ""}${totalGainLossPct.toFixed(2)}%`,
              sub: null,
              color: isPositive ? "text-emerald-400" : "text-red-400",
            },
          ].map((stat) => (
            <Card key={stat.label} className="bg-surface-900 border-surface-800">
              <CardContent className="p-5">
                <p className="text-xs text-surface-500 mb-1">{stat.label}</p>
                <p className={cn("text-xl font-bold font-mono", stat.color)}>
                  {stat.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Add Holding Form */}
        <Card className="bg-surface-900 border-surface-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-surface-200">Add Holding</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label className="text-xs text-surface-500 mb-1.5 block">Ticker</label>
                <Input
                  placeholder="AAPL"
                  value={ticker}
                  onChange={(e) => {
                    setTicker(e.target.value.toUpperCase());
                    setAddError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleAddHolding()}
                  className="bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600 font-mono uppercase"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-surface-500 mb-1.5 block">Shares</label>
                <Input
                  placeholder="100"
                  value={shares}
                  onChange={(e) => {
                    setShares(e.target.value);
                    setAddError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleAddHolding()}
                  type="number"
                  min="0"
                  step="any"
                  className="bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-surface-500 mb-1.5 block">Cost Basis / Share ($)</label>
                <Input
                  placeholder="150.00"
                  value={costBasisInput}
                  onChange={(e) => {
                    setCostBasisInput(e.target.value);
                    setAddError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleAddHolding()}
                  type="number"
                  min="0"
                  step="any"
                  className="bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600"
                />
              </div>
              <div className="flex items-end">
                <Button
                  onClick={handleAddHolding}
                  className="bg-accent-600 hover:bg-accent-700 text-white gap-2 w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>
            {addError && (
              <p className="text-red-400 text-xs mt-2">{addError}</p>
            )}
          </CardContent>
        </Card>

        {/* Holdings Table */}
        <Card className="bg-surface-900 border-surface-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-surface-200 flex items-center justify-between">
              <span>Holdings</span>
              <span className="text-xs font-normal text-surface-500">
                {portfolio.holdings.length} position{portfolio.holdings.length !== 1 ? "s" : ""}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {portfolio.holdings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <BarChart3 className="h-10 w-10 text-surface-700 mb-3" />
                <p className="text-surface-500 text-sm">No holdings yet</p>
                <p className="text-surface-600 text-xs mt-1">Add a holding using the form above</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-surface-800">
                      {["Ticker", "Shares", "Cost/Share", "Price", "Market Value", "Gain/Loss $", "Gain/Loss %", "Weight", ""].map(
                        (h) => (
                          <th
                            key={h}
                            className="px-4 py-3 text-xs font-medium text-surface-500 text-right first:text-left last:text-center"
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {portfolio.holdings.map((holding) => (
                      <HoldingRow
                        key={holding.ticker}
                        portfolioId={id}
                        ticker={holding.ticker}
                        shares={holding.shares}
                        costBasis={holding.costBasis}
                        totalValue={totalValue}
                        onRemove={(t) => removeHolding(id, t)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sector Allocation */}
        {sectorData.length > 0 && (
          <Card className="bg-surface-900 border-surface-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-surface-200">Sector Allocation</CardTitle>
            </CardHeader>
            <CardContent>
              <SectorChart data={sectorData} />
            </CardContent>
          </Card>
        )}

        {/* Performance vs Benchmark */}
        {portfolio.holdings.length > 0 && (() => {
          const weightMap: Record<string, number> = {};
          portfolio.holdings.forEach((h) => {
            const price = quotes[h.ticker]?.price ?? 0;
            weightMap[h.ticker] = price * h.shares;
          });
          return (
            <PerformanceChart
              tickers={portfolio.holdings.map((h) => h.ticker)}
              weights={weightMap}
              benchmark={portfolio.benchmark}
            />
          );
        })()}

        {/* Correlation Matrix */}
        {portfolio.holdings.length >= 2 && (
          <CorrelationHeatmap tickers={portfolio.holdings.map((h) => h.ticker)} />
        )}

        {/* Dividend Income Tracker */}
        <DividendTracker holdings={portfolio.holdings} quotes={quotes} />

        {/* Rebalancing Tool */}
        <RebalancingTool
          portfolioId={id}
          holdings={portfolio.holdings}
          quotes={quotes}
          targetWeights={portfolio.targetWeights ?? {}}
        />

        {/* Tax-lot accounting */}
        <TaxLotPanel
          portfolioId={id}
          transactions={portfolio.transactions ?? []}
          costMethod={portfolio.costMethod ?? "fifo"}
        />

        {/* Dividend tracker */}
        <DividendPanel portfolioId={id} portfolio={portfolio} />

        {/* Transaction History */}
        <TransactionHistory transactions={portfolio.transactions ?? []} />
      </div>
    </div>
  );
}
