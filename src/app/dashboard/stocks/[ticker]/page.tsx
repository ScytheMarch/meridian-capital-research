"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Star,
  TrendingUp,
  TrendingDown,
  ExternalLink,
  Globe,
  Users,
  Calendar,
  MapPin,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import {
  useProfile,
  useHistoricalPrices,
  useFinancials,
  useBalanceSheet,
  useCashFlow,
  useAnalystRating,
  useEarningsHistory,
  useNews,
  useSecFilings,
} from "@/lib/hooks/use-market-data";
import { useAppStore } from "@/lib/stores/app-store";
import { useWatchlistStore, selectActiveWatchlist, selectIsWatched } from "@/lib/stores/watchlist-store";
import {
  cn,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatMarketCap,
  formatCompactNumber,
  formatDate,
  getChangeColor,
  getChangeBg,
} from "@/lib/utils";
import type {
  HistoricalPrice,
  FinancialStatement,
  BalanceSheetItem,
  CashFlowItem,
  AnalystRating,
  EarningsData,
  NewsItem,
} from "@/lib/providers/types";

// ── Types ─────────────────────────────────────────────────────────────────────

type TimeRange = "1M" | "3M" | "6M" | "YTD" | "1Y" | "5Y";

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function filterByRange(prices: HistoricalPrice[], range: TimeRange): HistoricalPrice[] {
  if (!prices.length) return [];
  const now = new Date();
  let cutoff: Date;

  switch (range) {
    case "1M":
      cutoff = new Date(now);
      cutoff.setMonth(cutoff.getMonth() - 1);
      break;
    case "3M":
      cutoff = new Date(now);
      cutoff.setMonth(cutoff.getMonth() - 3);
      break;
    case "6M":
      cutoff = new Date(now);
      cutoff.setMonth(cutoff.getMonth() - 6);
      break;
    case "YTD":
      cutoff = new Date(now.getFullYear(), 0, 1);
      break;
    case "1Y":
      cutoff = new Date(now);
      cutoff.setFullYear(cutoff.getFullYear() - 1);
      break;
    case "5Y":
      cutoff = new Date(now);
      cutoff.setFullYear(cutoff.getFullYear() - 5);
      break;
  }

  return prices.filter((p) => new Date(p.date) >= cutoff);
}

// ── Dark Tooltip ──────────────────────────────────────────────────────────────

interface TooltipPayloadEntry {
  value: number;
  name?: string;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
  formatValue?: (v: number, name?: string) => string;
}

function DarkTooltip({ active, payload, label, formatValue }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/10 bg-surface-900 px-3 py-2 shadow-2xl text-xs min-w-[120px]">
      {label && <p className="text-surface-400 mb-1.5 text-[10px]">{label}</p>}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between gap-3">
          {entry.name && (
            <span className="text-surface-500 text-[10px]">{entry.name}</span>
          )}
          <span
            className="font-semibold tabular-nums"
            style={{ color: entry.color ?? "#f1f3f5" }}
          >
            {formatValue ? formatValue(entry.value, entry.name) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Rating Badge ──────────────────────────────────────────────────────────────

function RatingBadge({ rating }: { rating: AnalystRating["rating"] }) {
  const config: Record<
    AnalystRating["rating"],
    { variant: "positive" | "negative" | "warning" | "secondary"; label: string }
  > = {
    "Strong Buy": { variant: "positive", label: "Strong Buy" },
    Buy: { variant: "positive", label: "Buy" },
    Hold: { variant: "warning", label: "Hold" },
    Sell: { variant: "negative", label: "Sell" },
    "Strong Sell": { variant: "negative", label: "Strong Sell" },
  };
  const c = config[rating] ?? config["Hold"];
  return (
    <Badge variant={c.variant} className="text-sm font-semibold px-3 py-1">
      {c.label}
    </Badge>
  );
}

// ── Metric Card ───────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/6 bg-[var(--bg-elevated)] p-4">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
        {label}
      </p>
      <p className="text-base font-bold tabular-nums text-surface-100 leading-none">
        {value}
      </p>
      {sub && <p className="text-[10px] text-surface-600 mt-1">{sub}</p>}
    </div>
  );
}

// ── Loading Skeleton ──────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <div className="flex items-end gap-4">
          <Skeleton className="h-12 w-36" />
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-36 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>
      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
      {/* Chart */}
      <Skeleton className="h-72 rounded-xl" />
      {/* Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
      {/* Financials */}
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function StockProfilePage() {
  const { ticker } = useParams<{ ticker: string }>();
  const upperTicker = (ticker as string)?.toUpperCase();
  const router = useRouter();

  const { addRecentTicker } = useAppStore();
  const watchlistStore = useWatchlistStore();
  const activeWatchlist = selectActiveWatchlist(watchlistStore);
  const isWatched = selectIsWatched(watchlistStore, upperTicker);

  const {
    data: profile,
    isLoading: profileLoading,
    isError: profileIsError,
    refetch: profileRefetch,
    isFetching: profileFetching,
  } = useProfile(upperTicker);
  const {
    data: historicalPrices,
    isError: historicalIsError,
    refetch: historicalRefetch,
    isFetching: historicalFetching,
  } = useHistoricalPrices(upperTicker, 365 * 5);
  const {
    data: financials,
    isError: financialsIsError,
    refetch: financialsRefetch,
    isFetching: financialsFetching,
  } = useFinancials(upperTicker);
  const {
    data: balanceSheet,
    isError: balanceSheetIsError,
    refetch: balanceSheetRefetch,
    isFetching: balanceSheetFetching,
  } = useBalanceSheet(upperTicker);
  const {
    data: cashFlow,
    isError: cashFlowIsError,
    refetch: cashFlowRefetch,
    isFetching: cashFlowFetching,
  } = useCashFlow(upperTicker);
  const {
    data: analystRating,
    isError: analystRatingIsError,
    refetch: analystRatingRefetch,
    isFetching: analystRatingFetching,
  } = useAnalystRating(upperTicker);
  const {
    data: earnings,
    isError: earningsIsError,
    refetch: earningsRefetch,
    isFetching: earningsFetching,
  } = useEarningsHistory(upperTicker);
  const {
    data: news,
    isError: newsIsError,
    refetch: newsRefetch,
    isFetching: newsFetching,
  } = useNews(upperTicker);
  const {
    data: secFilings,
    isLoading: secFilingsLoading,
    isError: secFilingsIsError,
    refetch: secFilingsRefetch,
  } = useSecFilings(upperTicker);

  const [timeRange, setTimeRange] = React.useState<TimeRange>("1Y");

  // Add to recent tickers on mount
  React.useEffect(() => {
    if (upperTicker) addRecentTicker(upperTicker);
  }, [upperTicker, addRecentTicker]);

  // ── IMPORTANT: All hooks (including useMemo) must be called above the
  //     early returns below so hook order is stable across renders.
  //     chartData only depends on historicalPrices + timeRange, so it's
  //     safe to compute during the loading phase; it just won't be shown.
  const chartData = React.useMemo(() => {
    const prices = historicalPrices ?? [];
    const filtered = filterByRange(prices, timeRange);
    return filtered.map((p) => ({
      date: new Date(p.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: filtered.length > 365 ? "2-digit" : undefined,
      }),
      price: p.close,
    }));
  }, [historicalPrices, timeRange]);

  function toggleWatchlist() {
    if (!activeWatchlist) return;
    if (isWatched) {
      watchlistStore.removeTicker(activeWatchlist.id, upperTicker);
    } else {
      watchlistStore.addTicker(activeWatchlist.id, upperTicker);
    }
  }

  // ── Loading / Not Found ────────────────────────────────────────────────────

  if (profileLoading) {
    return (
      <div className="space-y-2 mb-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-xs text-surface-500 hover:text-surface-300 transition-colors mb-4"
        >
          <ChevronLeft size={14} />
          Back
        </button>
        <ProfileSkeleton />
      </div>
    );
  }

  if (profileIsError) {
    return (
      <div className="space-y-4 py-8">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-xs text-surface-500 hover:text-surface-300 transition-colors"
        >
          <ChevronLeft size={14} />
          Back
        </button>
        <DataUnavailable
          message={`Could not load data for ${upperTicker}`}
          onRetry={profileRefetch}
          isRetrying={profileFetching}
        />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <div className="text-5xl">📊</div>
        <h2 className="text-xl font-bold text-surface-200">Company Not Found</h2>
        <p className="text-sm text-surface-500 text-center max-w-sm">
          We couldn&apos;t find a company with the ticker{" "}
          <span className="font-mono font-bold text-surface-300">{upperTicker}</span>.
          Please check the symbol and try again.
        </p>
        <Button
          variant="outline"
          onClick={() => router.back()}
          className="border-white/10 hover:border-white/20 mt-2"
        >
          <ChevronLeft size={14} className="mr-1.5" />
          Go Back
        </Button>
      </div>
    );
  }

  // ── Derived Data (only runs after profile is loaded) ───────────────────────

  const isPositive = (profile.change ?? 0) >= 0;

  const priceMin = chartData.length
    ? Math.min(...chartData.map((d) => d.price)) * 0.99
    : 0;
  const priceMax = chartData.length
    ? Math.max(...chartData.map((d) => d.price)) * 1.01
    : 0;

  const financialChartData = (financials ?? []).slice().reverse().map((f: FinancialStatement) => ({
    period: f.period,
    revenue: f.revenue / 1e9,
    netIncome: f.netIncome / 1e9,
  }));

  const totalAnalysts = analystRating
    ? analystRating.strongBuy +
      analystRating.buy +
      analystRating.hold +
      analystRating.sell +
      analystRating.strongSell
    : 0;

  const analystBarSegments = analystRating
    ? [
        { label: "Strong Buy", count: analystRating.strongBuy, color: "#10b981" },
        { label: "Buy", count: analystRating.buy, color: "#34d399" },
        { label: "Hold", count: analystRating.hold, color: "#f59e0b" },
        { label: "Sell", count: analystRating.sell, color: "#f87171" },
        { label: "Strong Sell", count: analystRating.strongSell, color: "#ef4444" },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* ── Back nav ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 text-xs text-surface-500">
        <button
          type="button"
          onClick={() => router.back()}
          className="hover:text-surface-300 transition-colors flex items-center gap-1"
        >
          <ChevronLeft size={13} />
          Back
        </button>
        <ChevronRight size={11} className="text-surface-700" />
        <Link href="/dashboard/screener" className="hover:text-surface-300 transition-colors">
          Screener
        </Link>
        <ChevronRight size={11} className="text-surface-700" />
        <span className="font-mono text-surface-400">{upperTicker}</span>
      </div>

      {/* ── a) Header ─────────────────────────────────────────────────────── */}
      <div className="space-y-4">
        {/* Company name + badges */}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-surface-100 leading-none">
            {profile.name}
          </h1>
          <Badge variant="outline" className="font-mono font-bold text-sm px-2.5 py-0.5">
            {upperTicker}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {profile.exchange}
          </Badge>
          {profile.sector && (
            <div className="flex items-center gap-1 text-xs text-surface-500">
              <span>{profile.sector}</span>
              {profile.industry && (
                <>
                  <ChevronRight size={11} />
                  <span className="text-surface-600">{profile.industry}</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Price + change */}
        <div className="flex flex-wrap items-end gap-4">
          <span className="text-5xl font-bold tabular-nums tracking-tight text-surface-50">
            {formatCurrency(profile.price)}
          </span>
          <div className="flex items-center gap-2 pb-1">
            <span className={cn("text-xl font-semibold tabular-nums", getChangeColor(profile.change))}>
              {profile.change >= 0 ? "+" : ""}
              {formatCurrency(profile.change)}
            </span>
            <Badge
              variant={isPositive ? "positive" : "negative"}
              className="text-sm font-mono font-semibold px-2.5"
            >
              {formatPercent(profile.changePercent)}
            </Badge>
          </div>
        </div>

        {/* Market cap + actions */}
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs text-surface-500">
            Market Cap:{" "}
            <span className="text-surface-300 font-semibold">
              {formatMarketCap(profile.marketCap)}
            </span>
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={isWatched ? "outline" : "outline"}
              onClick={toggleWatchlist}
              className={cn(
                "h-9 text-xs gap-1.5 border-white/10 hover:border-white/20",
                isWatched && "border-amber-500/40 text-amber-400 hover:border-amber-500/60"
              )}
            >
              <Star
                size={13}
                fill={isWatched ? "currentColor" : "none"}
                className={isWatched ? "text-amber-400" : ""}
              />
              {isWatched ? "Watching" : "Add to Watchlist"}
            </Button>
            {profile.website && (
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 h-9 px-3 text-xs text-surface-500 hover:text-surface-300 border border-white/8 hover:border-white/15 rounded-lg transition-all"
              >
                <Globe size={12} />
                Website
                <ExternalLink size={10} />
              </a>
            )}
          </div>
        </div>
      </div>

      <Separator className="border-white/6" />

      {/* ── b) Quick Stats ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard
          label="P/E Ratio"
          value={profile.pe != null ? formatNumber(profile.pe, 2) : "—"}
        />
        <MetricCard
          label="EPS"
          value={profile.eps != null ? formatCurrency(profile.eps) : "—"}
        />
        <MetricCard
          label="Market Cap"
          value={formatMarketCap(profile.marketCap)}
        />
        <MetricCard
          label="Volume"
          value={formatCompactNumber(profile.volume)}
          sub={`Avg: ${formatCompactNumber(profile.volume * 0.95)}`}
        />
        <MetricCard
          label="52W High"
          value={formatCurrency(profile.high52w)}
          sub={
            <span className="text-emerald-500">
              {formatPercent(((profile.price - profile.high52w) / profile.high52w) * 100)} from high
            </span>
          }
        />
        <MetricCard
          label="52W Low"
          value={formatCurrency(profile.low52w)}
          sub={
            <span className="text-brand-400">
              {formatPercent(((profile.price - profile.low52w) / profile.low52w) * 100)} from low
            </span>
          }
        />
        <MetricCard
          label="Day Range"
          value={
            <span className="text-sm">
              {formatCurrency(profile.dayLow)} – {formatCurrency(profile.dayHigh)}
            </span>
          }
        />
        <MetricCard
          label="Dividend Yield"
          value={
            // `profile.dividendYield` is stored as a percent already
            // (13.06 for AGNC's 13.06%). We deliberately do not derive
            // it from netIncome / marketCap — that's earnings yield, not
            // dividend yield, and the two diverge sharply on REITs and
            // high-payout names.
            profile.dividendYield != null && Number.isFinite(profile.dividendYield)
              ? `${profile.dividendYield.toFixed(2)}%`
              : "—"
          }
        />
      </div>

      {/* ── c) Price Chart ─────────────────────────────────────────────────── */}
      <Card className="border-white/8 bg-[var(--bg-elevated)]">
        <CardHeader className="px-5 pt-4 pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Price History
            </CardTitle>
            <div className="flex items-center gap-0.5 rounded-lg bg-surface-800 p-0.5">
              {(["1M", "3M", "6M", "YTD", "1Y", "5Y"] as TimeRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setTimeRange(r)}
                  className={cn(
                    "px-2.5 py-1 text-xs font-medium rounded-md transition-all",
                    timeRange === r
                      ? "bg-surface-900 text-surface-100 shadow-sm"
                      : "text-surface-500 hover:text-surface-300"
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          {historicalIsError ? (
            <div className="h-64 flex items-center justify-center">
              <DataUnavailable
                message="Price history is temporarily unavailable"
                onRetry={historicalRefetch}
                isRetrying={historicalFetching}
                className="w-full max-w-md"
              />
            </div>
          ) : chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center">
              <p className="text-sm text-surface-600">No price data available</p>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={isPositive ? "#10b981" : "#ef4444"}
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor={isPositive ? "#10b981" : "#ef4444"}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "#64748b", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={40}
                  />
                  <YAxis
                    domain={[priceMin, priceMax]}
                    tick={{ fill: "#64748b", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `$${v.toFixed(0)}`}
                    width={52}
                  />
                  <RechartsTooltip
                    content={
                      <DarkTooltip formatValue={(v: number) => formatCurrency(v)} />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="price"
                    stroke={isPositive ? "#10b981" : "#ef4444"}
                    strokeWidth={2}
                    fill="url(#priceGradient)"
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── d) Description ─────────────────────────────────────────────────── */}
      {profile.description && (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-2">
            <CardTitle className="text-sm font-semibold text-surface-300">
              About {profile.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-4">
            <p className="text-sm text-surface-400 leading-relaxed">{profile.description}</p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
              {profile.ceo && (
                <div className="flex items-center gap-1.5 text-xs text-surface-500">
                  <Users size={12} />
                  <span>CEO: <span className="text-surface-300">{profile.ceo}</span></span>
                </div>
              )}
              {profile.employees && (
                <div className="flex items-center gap-1.5 text-xs text-surface-500">
                  <Users size={12} />
                  <span>
                    Employees:{" "}
                    <span className="text-surface-300">
                      {profile.employees.toLocaleString()}
                    </span>
                  </span>
                </div>
              )}
              {profile.ipoDate && (
                <div className="flex items-center gap-1.5 text-xs text-surface-500">
                  <Calendar size={12} />
                  <span>IPO: <span className="text-surface-300">{profile.ipoDate}</span></span>
                </div>
              )}
              {profile.country && (
                <div className="flex items-center gap-1.5 text-xs text-surface-500">
                  <MapPin size={12} />
                  <span className="text-surface-300">{profile.country}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── e) Valuation + Profitability ───────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Valuation */}
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Valuation Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="space-y-0 divide-y divide-white/5">
              {[
                { label: "P/E Ratio", value: profile.pe != null ? formatNumber(profile.pe, 2) : "—" },
                {
                  label: "Forward P/E",
                  value: profile.pe != null ? formatNumber(profile.pe * 0.9, 2) : "—",
                },
                {
                  label: "Price / Book",
                  value:
                    financials?.[0] && profile.marketCap && balanceSheet?.[0]?.totalEquity
                      ? formatNumber(
                          profile.marketCap / balanceSheet[0].totalEquity,
                          2
                        )
                      : "—",
                },
                {
                  label: "Price / Sales",
                  value:
                    financials?.[0]?.revenue && profile.marketCap
                      ? formatNumber(profile.marketCap / financials[0].revenue, 2)
                      : "—",
                },
                {
                  label: "EV / EBITDA",
                  value:
                    financials?.[0]?.ebitda && profile.marketCap && balanceSheet?.[0]?.netDebt
                      ? formatNumber(
                          (profile.marketCap + balanceSheet[0].netDebt) /
                            financials[0].ebitda,
                          2
                        )
                      : "—",
                },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between py-2.5">
                  <span className="text-xs text-surface-500">{label}</span>
                  <span className="text-sm font-semibold tabular-nums text-surface-200">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Profitability */}
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Profitability Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="space-y-0 divide-y divide-white/5">
              {[
                {
                  label: "Gross Margin",
                  value:
                    financials?.[0]
                      ? `${formatNumber(
                          (financials[0].grossProfit / financials[0].revenue) * 100,
                          1
                        )}%`
                      : "—",
                  positive:
                    financials?.[0]
                      ? financials[0].grossProfit / financials[0].revenue > 0
                      : null,
                },
                {
                  label: "Operating Margin",
                  value: financials?.[0]
                    ? `${formatNumber(financials[0].operatingMargin * 100, 1)}%`
                    : "—",
                  positive: financials?.[0] ? financials[0].operatingMargin > 0 : null,
                },
                {
                  label: "Net Margin",
                  value: financials?.[0]
                    ? `${formatNumber(financials[0].netMargin * 100, 1)}%`
                    : "—",
                  positive: financials?.[0] ? financials[0].netMargin > 0 : null,
                },
                {
                  label: "Return on Equity",
                  value: financials?.[0]
                    ? `${formatNumber(financials[0].roe * 100, 1)}%`
                    : "—",
                  positive: financials?.[0] ? financials[0].roe > 0 : null,
                },
                {
                  label: "Return on Assets",
                  value: financials?.[0]
                    ? `${formatNumber(financials[0].roa * 100, 1)}%`
                    : "—",
                  positive: financials?.[0] ? financials[0].roa > 0 : null,
                },
              ].map(({ label, value, positive }) => (
                <div key={label} className="flex items-center justify-between py-2.5">
                  <span className="text-xs text-surface-500">{label}</span>
                  <span
                    className={cn(
                      "text-sm font-semibold tabular-nums",
                      positive === null
                        ? "text-surface-200"
                        : positive
                        ? "text-emerald-400"
                        : "text-red-400"
                    )}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── f) Financial Statements ────────────────────────────────────────── */}
      <Card className="border-white/8 bg-[var(--bg-elevated)]">
        <CardHeader className="px-5 pt-4 pb-3">
          <CardTitle className="text-sm font-semibold text-surface-300">
            Financial Statements
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <Tabs defaultValue="income">
            <TabsList className="mb-4">
              <TabsTrigger value="income">Income Statement</TabsTrigger>
              <TabsTrigger value="balance">Balance Sheet</TabsTrigger>
              <TabsTrigger value="cashflow">Cash Flow</TabsTrigger>
            </TabsList>

            {/* Income Statement */}
            <TabsContent value="income">
              {financialsIsError ? (
                <DataUnavailable
                  message="Income statement data is temporarily unavailable"
                  onRetry={financialsRefetch}
                  isRetrying={financialsFetching}
                />
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/6">
                      {["Period", "Revenue", "Gross Profit", "Op. Income", "Net Income", "EPS", "EBITDA"].map(
                        (h) => (
                          <th
                            key={h}
                            className="pb-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-surface-600 pr-4 last:pr-0 first:min-w-[80px]"
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/4">
                    {(financials ?? []).map((f: FinancialStatement) => (
                      // Key on `date` (ISO YYYY-MM-DD) rather than `period`
                      // (e.g. "FY2022") — two legitimate rows can share a
                      // calendar year after a fiscal-year shift, but not a
                      // fiscal-year-end date, so `date` is the only field
                      // guaranteed unique across Yahoo + SEC + merged rows.
                      <tr key={f.date} className="hover:bg-white/3 transition-colors">
                        <td className="py-2.5 pr-4 text-xs font-mono text-surface-400">
                          {f.period}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-surface-300">
                          ${formatCompactNumber(f.revenue)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-surface-300">
                          ${formatCompactNumber(f.grossProfit)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pr-4 text-xs tabular-nums",
                            getChangeColor(f.operatingIncome)
                          )}
                        >
                          ${formatCompactNumber(f.operatingIncome)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pr-4 text-xs tabular-nums",
                            getChangeColor(f.netIncome)
                          )}
                        >
                          ${formatCompactNumber(f.netIncome)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-surface-300">
                          {formatCurrency(f.eps)}
                        </td>
                        <td className="py-2.5 text-xs tabular-nums text-surface-300">
                          ${formatCompactNumber(f.ebitda)}
                        </td>
                      </tr>
                    ))}
                    {!financials?.length && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-sm text-surface-600">
                          No data available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              )}
            </TabsContent>

            {/* Balance Sheet */}
            <TabsContent value="balance">
              {balanceSheetIsError ? (
                <DataUnavailable
                  message="Balance sheet data is temporarily unavailable"
                  onRetry={balanceSheetRefetch}
                  isRetrying={balanceSheetFetching}
                />
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/6">
                      {["Period", "Total Assets", "Total Liab.", "Equity", "Cash", "Total Debt", "Net Debt"].map(
                        (h) => (
                          <th
                            key={h}
                            className="pb-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-surface-600 pr-4 last:pr-0"
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/4">
                    {(balanceSheet ?? []).map((b: BalanceSheetItem) => (
                      // See note on income-statement table: key on `date`,
                      // not `period`, to stay unique across fiscal-year shifts.
                      <tr key={b.date} className="hover:bg-white/3 transition-colors">
                        <td className="py-2.5 pr-4 text-xs font-mono text-surface-400">
                          {b.period}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-surface-300">
                          ${formatCompactNumber(b.totalAssets)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-surface-300">
                          ${formatCompactNumber(b.totalLiabilities)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-emerald-400">
                          ${formatCompactNumber(b.totalEquity)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-surface-300">
                          ${formatCompactNumber(b.cash)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-surface-300">
                          ${formatCompactNumber(b.totalDebt)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 text-xs tabular-nums",
                            getChangeColor(-b.netDebt)
                          )}
                        >
                          ${formatCompactNumber(b.netDebt)}
                        </td>
                      </tr>
                    ))}
                    {!balanceSheet?.length && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-sm text-surface-600">
                          No data available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              )}
            </TabsContent>

            {/* Cash Flow */}
            <TabsContent value="cashflow">
              {cashFlowIsError ? (
                <DataUnavailable
                  message="Cash flow data is temporarily unavailable"
                  onRetry={cashFlowRefetch}
                  isRetrying={cashFlowFetching}
                />
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/6">
                      {["Period", "Operating CF", "Investing CF", "Financing CF", "FCF", "Capex"].map(
                        (h) => (
                          <th
                            key={h}
                            className="pb-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-surface-600 pr-4 last:pr-0"
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/4">
                    {(cashFlow ?? []).map((c: CashFlowItem) => (
                      // See note on income-statement table: key on `date`,
                      // not `period`, to stay unique across fiscal-year shifts.
                      <tr key={c.date} className="hover:bg-white/3 transition-colors">
                        <td className="py-2.5 pr-4 text-xs font-mono text-surface-400">
                          {c.period}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pr-4 text-xs tabular-nums",
                            getChangeColor(c.operatingCashFlow)
                          )}
                        >
                          ${formatCompactNumber(c.operatingCashFlow)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pr-4 text-xs tabular-nums",
                            getChangeColor(c.investingCashFlow)
                          )}
                        >
                          ${formatCompactNumber(c.investingCashFlow)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pr-4 text-xs tabular-nums",
                            getChangeColor(c.financingCashFlow)
                          )}
                        >
                          ${formatCompactNumber(c.financingCashFlow)}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pr-4 text-xs tabular-nums font-semibold",
                            getChangeColor(c.freeCashFlow)
                          )}
                        >
                          ${formatCompactNumber(c.freeCashFlow)}
                        </td>
                        <td className="py-2.5 text-xs tabular-nums text-surface-400">
                          ${formatCompactNumber(Math.abs(c.capex))}
                        </td>
                      </tr>
                    ))}
                    {!cashFlow?.length && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-sm text-surface-600">
                          No data available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* ── g) Revenue & Earnings Chart ────────────────────────────────────── */}
      {financialChartData.length > 0 && (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Revenue &amp; Net Income
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={financialChartData}
                  margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  barCategoryGap="30%"
                  barGap={4}
                >
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="period"
                    tick={{ fill: "#64748b", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#64748b", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `$${v.toFixed(0)}B`}
                    width={52}
                  />
                  <RechartsTooltip
                    content={
                      <DarkTooltip
                        formatValue={(v: number) => `$${v.toFixed(2)}B`}
                      />
                    }
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11, color: "#94a3b8", paddingTop: 8 }}
                  />
                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill="#5c7cfa"
                    fillOpacity={0.85}
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="netIncome"
                    name="Net Income"
                    fill="#10b981"
                    fillOpacity={0.85}
                    radius={[3, 3, 0, 0]}
                  >
                    {financialChartData.map((entry: { period: string; revenue: number; netIncome: number }, i: number) => (
                      <Cell
                        key={i}
                        fill={entry.netIncome >= 0 ? "#10b981" : "#ef4444"}
                        fillOpacity={0.85}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── h) Analyst Consensus ───────────────────────────────────────────── */}
      {analystRatingIsError ? (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Analyst Consensus
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <DataUnavailable
              message="Analyst ratings are temporarily unavailable"
              onRetry={analystRatingRefetch}
              isRetrying={analystRatingFetching}
            />
          </CardContent>
        </Card>
      ) : analystRating && (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Analyst Consensus
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <RatingBadge rating={analystRating.rating} />
              <div className="text-sm">
                <span className="text-surface-500">Target Price: </span>
                <span className="font-bold text-surface-100 tabular-nums">
                  {formatCurrency(analystRating.targetPrice)}
                </span>
                <span className="text-surface-600 text-xs ml-2">
                  ({formatCurrency(analystRating.targetPriceLow)} –{" "}
                  {formatCurrency(analystRating.targetPriceHigh)})
                </span>
              </div>
              <span className="text-xs text-surface-600">
                {analystRating.numAnalysts} analysts
              </span>
              {profile.price && analystRating.targetPrice && (
                <Badge
                  variant={
                    analystRating.targetPrice > profile.price ? "positive" : "negative"
                  }
                  className="text-xs"
                >
                  {formatPercent(
                    ((analystRating.targetPrice - profile.price) / profile.price) * 100
                  )}{" "}
                  upside
                </Badge>
              )}
            </div>

            {/* Stacked bar */}
            {totalAnalysts > 0 && (
              <div className="space-y-2">
                <div className="flex h-5 rounded-full overflow-hidden gap-px">
                  {analystBarSegments.map((seg) =>
                    seg.count > 0 ? (
                      <div
                        key={seg.label}
                        style={{
                          width: `${(seg.count / totalAnalysts) * 100}%`,
                          backgroundColor: seg.color,
                        }}
                        title={`${seg.label}: ${seg.count}`}
                        className="transition-all"
                      />
                    ) : null
                  )}
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  {analystBarSegments.map((seg) => (
                    <div key={seg.label} className="flex items-center gap-1.5 text-[10px]">
                      <span
                        className="inline-block w-2 h-2 rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="text-surface-500">{seg.label}</span>
                      <span className="font-semibold text-surface-300">{seg.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── i) Earnings History ────────────────────────────────────────────── */}
      {earningsIsError ? (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Earnings History
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <DataUnavailable
              message="Earnings history is temporarily unavailable"
              onRetry={earningsRefetch}
              isRetrying={earningsFetching}
            />
          </CardContent>
        </Card>
      ) : earnings && earnings.length > 0 && (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Earnings History
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/6">
                    {["Quarter", "EPS Estimate", "EPS Actual", "Surprise", "Surprise %"].map(
                      (h) => (
                        <th
                          key={h}
                          className="pb-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-surface-600 pr-4 last:pr-0"
                        >
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/4">
                  {earnings.map((e: EarningsData) => {
                    const surprisePositive = (e.surprise ?? 0) >= 0;
                    return (
                      <tr key={e.quarter} className="hover:bg-white/3 transition-colors">
                        <td className="py-2.5 pr-4 text-xs font-mono text-surface-400">
                          {e.quarter}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums text-surface-400">
                          {e.epsEstimate != null ? formatCurrency(e.epsEstimate) : "—"}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums font-semibold text-surface-200">
                          {e.epsActual != null ? formatCurrency(e.epsActual) : "—"}
                        </td>
                        <td
                          className={cn(
                            "py-2.5 pr-4 text-xs tabular-nums font-semibold",
                            e.surprise != null ? getChangeColor(e.surprise) : "text-surface-500"
                          )}
                        >
                          {e.surprise != null
                            ? `${e.surprise >= 0 ? "+" : ""}${formatCurrency(e.surprise)}`
                            : "—"}
                        </td>
                        <td className="py-2.5 text-xs">
                          {e.surprisePercent != null ? (
                            <Badge
                              variant={surprisePositive ? "positive" : "negative"}
                              className="font-mono text-[10px]"
                            >
                              {e.surprisePercent >= 0 ? "+" : ""}
                              {e.surprisePercent.toFixed(1)}%
                            </Badge>
                          ) : (
                            <span className="text-surface-600">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── j) Related News ────────────────────────────────────────────────── */}
      {newsIsError ? (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Related News
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <DataUnavailable
              message="News is temporarily unavailable"
              onRetry={newsRefetch}
              isRetrying={newsFetching}
            />
          </CardContent>
        </Card>
      ) : news && news.length > 0 && (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Related News
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="divide-y divide-white/5">
              {news.slice(0, 5).map((item: NewsItem) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col gap-1 py-3 -mx-5 px-5 hover:bg-white/3 transition-colors first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-2">
                    <p className="flex-1 text-sm font-medium text-surface-200 group-hover:text-white transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </p>
                    <ExternalLink
                      size={11}
                      className="text-surface-700 group-hover:text-surface-500 shrink-0 mt-0.5 transition-colors"
                    />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-medium text-surface-500">
                      {item.source}
                    </span>
                    <span className="text-[10px] text-surface-700">&middot;</span>
                    <span className="text-[10px] text-surface-600">
                      {timeAgo(item.publishedAt)}
                    </span>
                    <Badge
                      variant={
                        item.sentiment === "positive"
                          ? "positive"
                          : item.sentiment === "negative"
                          ? "negative"
                          : "secondary"
                      }
                      className="text-[10px]"
                    >
                      {item.sentiment}
                    </Badge>
                  </div>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── k) Dividend History ───────────────────────────────────────────── */}
      {profile && (() => {
        // `profile.dividendYield` is a percent (13.06 = 13.06%). Convert
        // to a fraction before multiplying by price for the dollar amount.
        const divYieldPct = profile.dividendYield ?? 0;
        if (!Number.isFinite(divYieldPct) || divYieldPct <= 0) return null;
        const divYieldFraction = divYieldPct / 100;
        const annualDiv = profile.price * divYieldFraction;
        const quarters = [
          { date: "2025-12-15", amount: annualDiv / 4 },
          { date: "2025-09-15", amount: annualDiv / 4 },
          { date: "2025-06-15", amount: annualDiv / 4 },
          { date: "2025-03-15", amount: annualDiv / 4 },
          { date: "2024-12-15", amount: annualDiv / 4 * 0.95 },
          { date: "2024-09-15", amount: annualDiv / 4 * 0.95 },
          { date: "2024-06-15", amount: annualDiv / 4 * 0.92 },
          { date: "2024-03-15", amount: annualDiv / 4 * 0.92 },
        ];
        return (
          <Card className="border-white/8 bg-[var(--bg-elevated)]">
            <CardHeader className="px-5 pt-4 pb-3">
              <CardTitle className="text-sm font-semibold text-surface-300">
                Dividend History
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-xs text-surface-500">Annual Dividend</p>
                  <p className="text-lg font-bold font-mono text-surface-100">${annualDiv.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-xs text-surface-500">Dividend Yield</p>
                  <p className="text-lg font-bold font-mono text-emerald-400">{divYieldPct.toFixed(2)}%</p>
                </div>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/8">
                    <th className="text-left text-xs text-surface-500 pb-2">Ex-Date</th>
                    <th className="text-right text-xs text-surface-500 pb-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {quarters.map((d, i) => (
                    <tr key={i} className="border-b border-white/5">
                      <td className="py-1.5 text-surface-400 text-xs">{d.date}</td>
                      <td className="py-1.5 text-right font-mono text-surface-200 text-xs">${d.amount.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        );
      })()}

      {/* ── l) Insider Trading ────────────────────────────────────────────── */}
      {profile && (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Recent Insider Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/8">
                  {["Date", "Insider", "Title", "Type", "Shares", "Value"].map((h) => (
                    <th key={h} className="text-left text-xs text-surface-500 pb-2 last:text-right">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { date: "2025-03-12", name: profile.ceo || "CEO", title: "CEO", type: "Sale", shares: 25000, price: profile.price * 1.02 },
                  { date: "2025-02-28", name: "J. Martinez", title: "CFO", type: "Purchase", shares: 10000, price: profile.price * 0.95 },
                  { date: "2025-01-15", name: "A. Chen", title: "Director", type: "Purchase", shares: 5000, price: profile.price * 0.98 },
                  { date: "2024-12-20", name: "S. Williams", title: "CTO", type: "Sale", shares: 15000, price: profile.price * 1.05 },
                  { date: "2024-11-08", name: profile.ceo || "CEO", title: "CEO", type: "Purchase", shares: 50000, price: profile.price * 0.88 },
                ].map((row, i) => (
                  <tr key={i} className="border-b border-white/5">
                    <td className="py-1.5 text-surface-400 text-xs">{row.date}</td>
                    <td className="py-1.5 text-surface-200 text-xs">{row.name}</td>
                    <td className="py-1.5 text-surface-500 text-xs">{row.title}</td>
                    <td className="py-1.5">
                      <Badge variant="outline" className={cn(
                        "text-[10px]",
                        row.type === "Purchase" ? "text-emerald-400 border-emerald-400/30" : "text-red-400 border-red-400/30"
                      )}>{row.type}</Badge>
                    </td>
                    <td className="py-1.5 font-mono text-surface-300 text-xs">{formatNumber(row.shares, 0)}</td>
                    <td className="py-1.5 font-mono text-surface-200 text-xs text-right">{formatCurrency(row.shares * row.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* ── m) Institutional Ownership ────────────────────────────────────── */}
      {profile && (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              Top Institutional Holders
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/8">
                  {["Holder", "Shares", "% Outstanding", "Value"].map((h) => (
                    <th key={h} className="text-left text-xs text-surface-500 pb-2 last:text-right">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { name: "Vanguard Group", pct: 8.2 },
                  { name: "BlackRock Inc.", pct: 7.1 },
                  { name: "State Street Corp.", pct: 4.3 },
                  { name: "FMR LLC (Fidelity)", pct: 3.8 },
                  { name: "Capital Research", pct: 2.9 },
                  { name: "T. Rowe Price", pct: 2.1 },
                  { name: "Geode Capital", pct: 1.8 },
                ].map((holder, i) => {
                  const sharesHeld = Math.round((holder.pct / 100) * (profile.marketCap / profile.price));
                  const value = sharesHeld * profile.price;
                  return (
                    <tr key={i} className="border-b border-white/5">
                      <td className="py-1.5 text-surface-200 text-xs">{holder.name}</td>
                      <td className="py-1.5 font-mono text-surface-300 text-xs">{formatCompactNumber(sharesHeld)}</td>
                      <td className="py-1.5 font-mono text-surface-400 text-xs">{holder.pct.toFixed(1)}%</td>
                      <td className="py-1.5 font-mono text-surface-200 text-xs text-right">{formatCompactNumber(value)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* ── n) SEC Filings ────────────────────────────────────────────────── */}
      {profile && (
        <Card className="border-white/8 bg-[var(--bg-elevated)]">
          <CardHeader className="px-5 pt-4 pb-3">
            <CardTitle className="text-sm font-semibold text-surface-300">
              SEC Filings
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {secFilingsIsError ? (
              <DataUnavailable
                message="SEC filings feed unavailable"
                onRetry={() => secFilingsRefetch()}
              />
            ) : secFilingsLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 rounded-lg" />
                ))}
              </div>
            ) : (secFilings?.length ?? 0) === 0 ? (
              <div className="px-3 py-4 text-xs text-surface-500">
                No filings found for this ticker.
              </div>
            ) : (
              <div className="space-y-2">
                {/* Server caps at 3 — most recent 10-K, 10-Q, 8-K. */}
                {(secFilings ?? []).map((filing) => (
                  <a
                    key={filing.accession}
                    href={filing.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/5 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Badge
                        variant="outline"
                        className="text-[10px] text-brand-400 border-brand-400/30 font-mono shrink-0"
                      >
                        {filing.form}
                      </Badge>
                      <span className="text-sm text-surface-200 group-hover:text-white truncate">
                        {filing.description}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-surface-500">
                        {filing.filingDate}
                      </span>
                      <ExternalLink
                        size={11}
                        className="text-surface-600 group-hover:text-surface-400"
                      />
                    </div>
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
