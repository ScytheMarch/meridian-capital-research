"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  Treemap,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
  ReferenceLine,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { useMarketSummary, useNews, useEconomicCalendar } from "@/lib/hooks/use-market-data";
import {
  cn,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatCompactNumber,
  getChangeColor,
} from "@/lib/utils";
import type {
  MarketIndex,
  TreasuryYield,
  SectorPerformance,
  StockQuote,
  CommodityPrice,
  ForexRate,
  CryptoPrice,
  NewsItem,
  EconomicEvent,
} from "@/lib/providers/types";

// ── Animation ─────────────────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" as const } },
};

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.07 } },
};

// ── Shared Dark Tooltip ───────────────────────────────────────────────────────

interface TooltipPayloadEntry {
  value: number;
  name?: string;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
  formatter?: (value: number) => string;
  labelSuffix?: string;
}

function DarkTooltip({ active, payload, label, formatter, labelSuffix }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/10 bg-surface-900 px-3 py-2 shadow-2xl text-xs">
      <p className="text-surface-400 mb-1">
        {label}
        {labelSuffix}
      </p>
      {payload.map((entry, i) => (
        <p
          key={i}
          className="font-semibold tabular-nums"
          style={{ color: entry.color ?? "#f1f3f5" }}
        >
          {formatter ? formatter(entry.value) : entry.value}
        </p>
      ))}
    </div>
  );
}

// ── Index Card ────────────────────────────────────────────────────────────────

function IndexCard({ index }: { index: MarketIndex }) {
  const positive = index.change >= 0;
  return (
    <Card
      className={cn(
        "border transition-all duration-200",
        positive
          ? "border-emerald-500/15 hover:border-emerald-500/30"
          : "border-red-500/15 hover:border-red-500/30",
        "bg-[var(--bg-elevated)]"
      )}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-0.5">
              {index.symbol}
            </p>
            <p className="text-xs text-surface-400">{index.name}</p>
          </div>
          {positive ? (
            <TrendingUp size={14} className="text-emerald-500 mt-0.5" />
          ) : (
            <TrendingDown size={14} className="text-red-500 mt-0.5" />
          )}
        </div>
        <p className="text-2xl font-bold tabular-nums text-surface-100 leading-none mb-2">
          {formatNumber(index.value, 2)}
        </p>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "text-xs font-semibold tabular-nums",
              getChangeColor(index.change)
            )}
          >
            {index.change >= 0 ? "+" : ""}
            {formatNumber(index.change, 2)}
          </span>
          <Badge
            variant={positive ? "positive" : "negative"}
            className="text-[10px] font-mono"
          >
            {formatPercent(index.changePercent)}
          </Badge>
        </div>
        {index.ytdChangePercent !== undefined && (
          <p className="mt-1.5 text-[10px] text-surface-600">
            YTD:{" "}
            <span className={getChangeColor(index.ytdChangePercent)}>
              {formatPercent(index.ytdChangePercent)}
            </span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ── Yield Curve ───────────────────────────────────────────────────────────────

function YieldCurveSection({ yields }: { yields: TreasuryYield[] }) {
  const sorted = [...yields].sort((a, b) => {
    const order = ["1M","3M","6M","1Y","2Y","3Y","5Y","7Y","10Y","20Y","30Y"];
    return order.indexOf(a.label) - order.indexOf(b.label);
  });

  const chartData = sorted.map((y) => ({
    label: y.label,
    yield: parseFloat(y.yield.toFixed(3)),
  }));

  const yield2y = yields.find((y) => y.label === "2Y");
  const yield10y = yields.find((y) => y.label === "10Y");
  const spread = yield10y && yield2y ? yield10y.yield - yield2y.yield : null;
  const isInverted = spread !== null && spread < 0;

  const keyMaturities = ["2Y", "5Y", "10Y", "30Y"];
  const keyYields = sorted.filter((y) => keyMaturities.includes(y.label));

  return (
    <div className="space-y-4">
      {/* Key yield chips */}
      <div className="flex flex-wrap gap-3">
        {keyYields.map((y) => (
          <div
            key={y.label}
            className="rounded-lg border border-white/8 bg-[var(--bg-elevated)] px-3 py-2 min-w-[80px]"
          >
            <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-500 mb-1">
              {y.label}
            </p>
            <p className="text-base font-bold tabular-nums text-surface-100 leading-none">
              {y.yield.toFixed(2)}%
            </p>
            <p
              className={cn(
                "text-[10px] font-semibold tabular-nums mt-0.5",
                getChangeColor(y.change)
              )}
            >
              {y.change >= 0 ? "+" : ""}
              {y.change.toFixed(3)}
            </p>
          </div>
        ))}

        {/* 10Y-2Y Spread */}
        {spread !== null && (
          <div
            className={cn(
              "rounded-lg border px-3 py-2 min-w-[80px]",
              isInverted
                ? "border-amber-500/40 bg-amber-500/5"
                : "border-white/8 bg-[var(--bg-elevated)]"
            )}
          >
            <p
              className={cn(
                "text-[10px] font-semibold uppercase tracking-widest mb-1",
                isInverted ? "text-amber-500" : "text-surface-500"
              )}
            >
              10Y-2Y Spread
            </p>
            <p
              className={cn(
                "text-base font-bold tabular-nums leading-none",
                isInverted ? "text-amber-400" : "text-surface-100"
              )}
            >
              {spread >= 0 ? "+" : ""}
              {spread.toFixed(2)}%
            </p>
            {isInverted && (
              <Badge variant="warning" className="text-[10px] mt-1">
                Inverted
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Yield curve chart */}
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
              domain={["auto", "auto"]}
            />
            <RechartsTooltip
              content={
                <DarkTooltip
                  formatter={(v) => `${Number(v).toFixed(3)}%`}
                  labelSuffix=" Treasury"
                />
              }
            />
            <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 2" strokeOpacity={0.5} />
            <Line
              type="monotone"
              dataKey="yield"
              stroke="#5c7cfa"
              strokeWidth={2}
              dot={{ fill: "#5c7cfa", r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: "#748ffc" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ── Sector Chart ──────────────────────────────────────────────────────────────

function SectorChart({ sectors }: { sectors: SectorPerformance[] }) {
  const sorted = [...sectors].sort((a, b) => b.changePercent - a.changePercent);

  const chartData = sorted.map((s) => ({
    sector: s.sector
      .replace("Communication Services", "Comm. Svcs")
      .replace("Consumer Discretionary", "Cons. Discr.")
      .replace("Consumer Staples", "Cons. Staples")
      .replace("Information Technology", "Info Tech")
      .replace("Real Estate", "Real Estate"),
    change: parseFloat(s.changePercent.toFixed(2)),
    ytd: parseFloat(s.ytdChangePercent.toFixed(2)),
  }));

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 0, right: 48, left: 0, bottom: 0 }}
          barCategoryGap="25%"
        >
          <CartesianGrid stroke="#334155" strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <YAxis
            type="category"
            dataKey="sector"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={100}
          />
          <RechartsTooltip
            content={<DarkTooltip formatter={(v) => `${Number(v) >= 0 ? "+" : ""}${v.toFixed(2)}%`} />}
          />
          <ReferenceLine x={0} stroke="#475057" />
          <Bar dataKey="change" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.change >= 0 ? "#10b981" : "#ef4444"}
                fillOpacity={0.8}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Movers Table ──────────────────────────────────────────────────────────────

function MoversTable({
  quotes,
  showVolume = false,
}: {
  quotes: StockQuote[];
  showVolume?: boolean;
}) {
  if (quotes.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-surface-600">No data available.</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/6">
            <th className="pb-2 text-left text-[10px] font-semibold uppercase tracking-widest text-surface-600">
              Symbol
            </th>
            <th className="pb-2 text-left text-[10px] font-semibold uppercase tracking-widest text-surface-600 hidden sm:table-cell">
              Name
            </th>
            <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-widest text-surface-600">
              Price
            </th>
            <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-widest text-surface-600">
              Change
            </th>
            <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-widest text-surface-600">
              Chg%
            </th>
            {showVolume && (
              <th className="pb-2 text-right text-[10px] font-semibold uppercase tracking-widest text-surface-600 hidden md:table-cell">
                Volume
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/4">
          {quotes.slice(0, 10).map((q) => (
            <tr key={q.symbol} className="group hover:bg-white/3 transition-colors">
              <td className="py-2.5 pr-3">
                <Link
                  href={`/dashboard/stocks/${q.symbol}`}
                  className="font-mono font-semibold text-brand-400 hover:text-brand-300 transition-colors flex items-center gap-1"
                >
                  {q.symbol}
                  <ExternalLink size={10} className="opacity-0 group-hover:opacity-60 transition-opacity" />
                </Link>
              </td>
              <td className="py-2.5 pr-3 text-surface-400 text-xs hidden sm:table-cell truncate max-w-[140px]">
                {q.name}
              </td>
              <td className="py-2.5 text-right font-mono tabular-nums text-surface-200">
                {formatCurrency(q.price)}
              </td>
              <td
                className={cn(
                  "py-2.5 text-right font-mono tabular-nums text-xs",
                  getChangeColor(q.change)
                )}
              >
                {q.change >= 0 ? "+" : ""}
                {formatNumber(q.change, 2)}
              </td>
              <td className="py-2.5 text-right">
                <Badge
                  variant={q.changePercent >= 0 ? "positive" : "negative"}
                  className="text-[10px] font-mono ml-auto"
                >
                  {formatPercent(q.changePercent)}
                </Badge>
              </td>
              {showVolume && (
                <td className="py-2.5 text-right font-mono tabular-nums text-xs text-surface-500 hidden md:table-cell">
                  {formatCompactNumber(q.volume)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Commodity / Forex / Crypto Grid Card ─────────────────────────────────────

function AssetCard({
  name,
  symbol,
  price,
  change,
  changePercent,
  unit,
}: {
  name: string;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  unit?: string;
}) {
  const positive = change >= 0;
  return (
    <div
      className={cn(
        "rounded-xl border p-3.5 transition-all duration-200",
        "bg-[var(--bg-elevated)]",
        positive ? "border-emerald-500/15" : "border-red-500/15"
      )}
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-500">
            {symbol}
          </p>
          <p className="text-xs text-surface-400 mt-0.5">{name}</p>
        </div>
        {positive ? (
          <TrendingUp size={13} className="text-emerald-500" />
        ) : (
          <TrendingDown size={13} className="text-red-500" />
        )}
      </div>
      <p className="text-lg font-bold tabular-nums text-surface-100 leading-none mb-1.5">
        {price >= 1 ? formatCurrency(price) : price.toFixed(6)}
        {unit && <span className="text-xs text-surface-500 font-normal ml-1">{unit}</span>}
      </p>
      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            "text-xs font-semibold tabular-nums",
            getChangeColor(change)
          )}
        >
          {change >= 0 ? "+" : ""}
          {formatNumber(change, change < 1 && change > -1 ? 5 : 2)}
        </span>
        <Badge
          variant={positive ? "positive" : "negative"}
          className="text-[10px] font-mono"
        >
          {formatPercent(changePercent)}
        </Badge>
      </div>
    </div>
  );
}

// ── News Feed ─────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function NewsFeed({ items }: { items: NewsItem[] }) {
  return (
    <div className="space-y-0 divide-y divide-white/5">
      {items.slice(0, 10).map((item) => (
        <a
          key={item.id}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col gap-1.5 py-3 hover:bg-white/3 -mx-4 px-4 transition-colors first:pt-0"
        >
          <div className="flex items-start gap-2">
            <p className="flex-1 text-sm font-medium text-surface-200 group-hover:text-white transition-colors line-clamp-2 leading-snug">
              {item.title}
            </p>
            <ExternalLink
              size={11}
              className="text-surface-700 group-hover:text-surface-500 flex-shrink-0 mt-0.5 transition-colors"
            />
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-[10px] text-surface-600">{item.source}</span>
            <span className="text-[10px] text-surface-700">&middot;</span>
            <span className="text-[10px] text-surface-600">{timeAgo(item.publishedAt)}</span>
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
            {item.relatedTickers.slice(0, 3).map((ticker) => (
              <Badge key={ticker} variant="outline" className="text-[10px] font-mono">
                {ticker}
              </Badge>
            ))}
          </div>
        </a>
      ))}
    </div>
  );
}

// ── Economic Calendar ─────────────────────────────────────────────────────────

const IMPACT_BADGE_VARIANT: Record<
  EconomicEvent["impact"],
  "negative" | "warning" | "positive"
> = {
  high: "negative",
  medium: "warning",
  low: "positive",
};

function EconomicCalendarTable({ events }: { events: EconomicEvent[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/6">
            {["Date", "Event", "Country", "Impact", "Estimate", "Previous", "Actual"].map(
              (h) => (
                <th
                  key={h}
                  className="pb-2 text-left text-[10px] font-semibold uppercase tracking-widest text-surface-600 pr-3 last:pr-0"
                >
                  {h}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/4">
          {events.slice(0, 12).map((ev) => (
            <tr key={ev.id} className="hover:bg-white/3 transition-colors">
              <td className="py-2 pr-3 text-xs font-mono text-surface-400 whitespace-nowrap">
                {ev.date}
                {ev.time && (
                  <span className="text-surface-600 ml-1">{ev.time}</span>
                )}
              </td>
              <td className="py-2 pr-3 text-xs text-surface-200 max-w-[200px] truncate">
                {ev.event}
              </td>
              <td className="py-2 pr-3 text-xs text-surface-500">{ev.country}</td>
              <td className="py-2 pr-3">
                <Badge
                  variant={IMPACT_BADGE_VARIANT[ev.impact]}
                  dot
                  className="text-[10px] capitalize"
                >
                  {ev.impact}
                </Badge>
              </td>
              <td className="py-2 pr-3 text-xs font-mono tabular-nums text-surface-400">
                {ev.estimate ?? "—"}
                {ev.unit && ev.estimate ? ` ${ev.unit}` : ""}
              </td>
              <td className="py-2 pr-3 text-xs font-mono tabular-nums text-surface-400">
                {ev.previous ?? "—"}
                {ev.unit && ev.previous ? ` ${ev.unit}` : ""}
              </td>
              <td className="py-2 text-xs font-mono tabular-nums font-semibold text-surface-200">
                {ev.actual ?? (
                  <span className="text-surface-700 font-normal">Pending</span>
                )}
                {ev.unit && ev.actual ? ` ${ev.unit}` : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Section Wrapper ───────────────────────────────────────────────────────────

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section variants={fadeUp} className={className}>
      <h2 className="divider-label mb-4 text-[11px] font-semibold">{title}</h2>
      {children}
    </motion.section>
  );
}

// ── Loading Skeletons ─────────────────────────────────────────────────────────

function SkeletonGrid({ count, h = "h-28" }: { count: number; h?: string }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={cn(h, "rounded-xl")} />
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function MarketOverviewPage() {
  const {
    data,
    isLoading,
    isError,
    dataUpdatedAt,
    refetch,
    isFetching,
  } = useMarketSummary();
  const {
    data: newsData,
    isLoading: newsLoading,
    isError: newsIsError,
    refetch: newsRefetch,
    isFetching: newsFetching,
  } = useNews();
  const { data: calendarData, isLoading: calendarLoading } = useEconomicCalendar();

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="space-y-10"
    >
      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-surface-100 leading-none mb-1">
            Market Overview
          </h1>
          {lastUpdated && (
            <p className="text-xs text-surface-600">
              Last updated at {lastUpdated}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className={cn(
            "flex items-center gap-1.5 rounded-lg border border-white/8 px-3 py-1.5",
            "text-xs text-surface-400 bg-[var(--bg-elevated)]",
            "hover:border-white/15 hover:text-surface-200 transition-all duration-150",
            "disabled:opacity-50"
          )}
        >
          <RefreshCw
            size={12}
            className={cn(isFetching && "animate-spin")}
          />
          Refresh
        </button>
      </motion.div>

      {/* ── Feed-wide error banner (hides rest of page if summary can't load) */}
      {isError && (
        <motion.div variants={fadeUp}>
          <DataUnavailable
            message="Market data is temporarily unavailable"
            detail="We couldn't reach the live feed. Please try again in a moment."
            onRetry={refetch}
            isRetrying={isFetching}
          />
        </motion.div>
      )}

      {!isError && (
      <>
      {/* ── A. US Indices ─────────────────────────────────────────────────── */}
      <Section title="US Indices">
        {isLoading ? (
          <SkeletonGrid count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(data?.usIndices ?? []).slice(0, 4).map((idx) => (
              <IndexCard key={idx.symbol} index={idx} />
            ))}
          </div>
        )}
      </Section>

      {/* ── A2. International Indices ────────────────────────────────────── */}
      <Section title="International Indices">
        {isLoading ? (
          <SkeletonGrid count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(data?.internationalIndices ?? []).slice(0, 4).map((idx) => (
              <IndexCard key={idx.symbol} index={idx} />
            ))}
          </div>
        )}
      </Section>

      {/* ── A3. Fear & Greed Gauge ─────────────────────────────────────── */}
      {!isLoading && data && (
        <Section title="Market Sentiment">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="border-white/8 bg-[var(--bg-elevated)]">
              <CardContent className="p-5 text-center">
                <p className="text-xs text-surface-500 mb-2">Fear & Greed Index</p>
                {(() => {
                  // Compute a simple sentiment score: 0 (extreme fear) to 100 (extreme greed)
                  const vix = data.vix?.value ?? 20;
                  const sectorAvg = data.sectorPerformance.length > 0
                    ? data.sectorPerformance.reduce((s, sp) => s + sp.changePercent, 0) / data.sectorPerformance.length
                    : 0;
                  // VIX contribution (low VIX = greed, high VIX = fear)
                  const vixScore = Math.max(0, Math.min(100, 100 - (vix - 12) * 3));
                  // Market breadth (positive sectors = greed)
                  const breadthScore = Math.max(0, Math.min(100, 50 + sectorAvg * 20));
                  // Momentum from indices
                  const indexAvg = data.usIndices.length > 0
                    ? data.usIndices.reduce((s, idx) => s + idx.changePercent, 0) / data.usIndices.length
                    : 0;
                  const momentumScore = Math.max(0, Math.min(100, 50 + indexAvg * 15));
                  const score = Math.round((vixScore * 0.4 + breadthScore * 0.3 + momentumScore * 0.3));
                  const label = score >= 75 ? "Extreme Greed" : score >= 55 ? "Greed" : score >= 45 ? "Neutral" : score >= 25 ? "Fear" : "Extreme Fear";
                  const color = score >= 75 ? "text-emerald-400" : score >= 55 ? "text-emerald-300" : score >= 45 ? "text-surface-300" : score >= 25 ? "text-amber-400" : "text-red-400";
                  const bgColor = score >= 75 ? "bg-emerald-500" : score >= 55 ? "bg-emerald-400" : score >= 45 ? "bg-surface-500" : score >= 25 ? "bg-amber-500" : "bg-red-500";
                  return (
                    <>
                      <p className={cn("text-4xl font-bold font-mono", color)}>{score}</p>
                      <p className={cn("text-sm font-semibold mt-1", color)}>{label}</p>
                      <div className="mt-3 h-2 w-full rounded-full bg-surface-800 overflow-hidden">
                        <div className={cn("h-full rounded-full transition-all", bgColor)} style={{ width: `${score}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-surface-600 mt-1">
                        <span>Extreme Fear</span>
                        <span>Extreme Greed</span>
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
            <Card className="border-white/8 bg-[var(--bg-elevated)]">
              <CardContent className="p-5">
                <p className="text-xs text-surface-500 mb-3">VIX — Volatility Index</p>
                <p className={cn(
                  "text-3xl font-bold font-mono",
                  (data.vix?.value ?? 0) > 25 ? "text-red-400" : (data.vix?.value ?? 0) > 18 ? "text-amber-400" : "text-emerald-400"
                )}>
                  {data.vix?.value?.toFixed(2) ?? "—"}
                </p>
                <p className={cn("text-sm font-mono mt-1", getChangeColor(data.vix?.changePercent ?? 0))}>
                  {(data.vix?.changePercent ?? 0) > 0 ? "+" : ""}{data.vix?.changePercent?.toFixed(2) ?? "0"}%
                </p>
                <p className="text-xs text-surface-600 mt-2">
                  {(data.vix?.value ?? 0) > 30 ? "High volatility — market stress" :
                   (data.vix?.value ?? 0) > 20 ? "Elevated volatility" :
                   "Low volatility — complacency"}
                </p>
              </CardContent>
            </Card>
          </div>
        </Section>
      )}

      {/* ── B. Treasury Yields ─────────────────────────────────────────────── */}
      <Section title="Treasury Yields">
        {isLoading ? (
          <div className="space-y-4">
            <div className="flex gap-3 flex-wrap">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-24 rounded-lg" />
              ))}
            </div>
            <Skeleton className="h-52 rounded-xl" />
          </div>
        ) : data?.treasuryYields && data.treasuryYields.length > 0 ? (
          <Card className="border-white/8 bg-[var(--bg-elevated)]">
            <CardContent className="p-5">
              <YieldCurveSection yields={data.treasuryYields} />
              <div className="mt-4 pt-3 border-t border-white/6 flex items-center justify-between">
                <p className="text-[11px] text-surface-500">
                  Par yields shown. Spot, forward overlays and historical scrubber on the full page.
                </p>
                <Link
                  href="/dashboard/rates/curve"
                  className="group inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors"
                >
                  View full curve
                  <ExternalLink size={11} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <p className="text-sm text-surface-600">No yield data available.</p>
        )}
      </Section>

      {/* ── C. Sector Performance ─────────────────────────────────────────── */}
      <Section title="Sector Performance">
        {isLoading ? (
          <Skeleton className="h-64 rounded-xl" />
        ) : data?.sectorPerformance && data.sectorPerformance.length > 0 ? (
          <Card className="border-white/8 bg-[var(--bg-elevated)]">
            <CardContent className="p-5">
              <SectorChart sectors={data.sectorPerformance} />
            </CardContent>
          </Card>
        ) : (
          <p className="text-sm text-surface-600">No sector data available.</p>
        )}
      </Section>

      {/* ── C2. Sector Heat Map ─────────────────────────────────────────── */}
      {!isLoading && data?.sectorPerformance && data.sectorPerformance.length > 0 && (
        <Section title="Sector Heat Map">
          <Card className="border-white/8 bg-[var(--bg-elevated)]">
            <CardContent className="p-5">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                    data={data.sectorPerformance.map((sp) => ({
                      name: sp.sector.replace(/\s+/g, "\n"),
                      size: sp.marketCap || 1e12,
                      change: sp.changePercent,
                    }))}
                    dataKey="size"
                    stroke="rgba(0,0,0,0.3)"
                    isAnimationActive={false}
                    content={({ x, y, width, height, name, change }: any) => {
                      const c = change ?? 0;
                      const fill = c > 1 ? "#22c55e" : c > 0 ? "#4ade80" : c > -1 ? "#ef4444" : "#dc2626";
                      const opacity = Math.min(1, 0.3 + Math.abs(c) * 0.15);
                      return (
                        <g>
                          <rect x={x} y={y} width={width} height={height} fill={fill} fillOpacity={opacity} rx={4} />
                          {width > 60 && height > 30 && (
                            <>
                              <text x={x + width / 2} y={y + height / 2 - 6} textAnchor="middle" fill="#fff" fontSize={10} fontWeight={600}>{name}</text>
                              <text x={x + width / 2} y={y + height / 2 + 8} textAnchor="middle" fill="#fff" fontSize={10} fontFamily="monospace">{c > 0 ? "+" : ""}{c.toFixed(2)}%</text>
                            </>
                          )}
                        </g>
                      );
                    }}
                  />
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </Section>
      )}

      {/* ── D. Top Movers ──────────────────────────────────────────────────── */}
      <Section title="Top Movers">
        {isLoading ? (
          <Skeleton className="h-80 rounded-xl" />
        ) : (
          <Card className="border-white/8 bg-[var(--bg-elevated)]">
            <CardContent className="p-5">
              <Tabs defaultValue="gainers">
                <TabsList className="mb-4">
                  <TabsTrigger value="gainers">
                    <TrendingUp size={13} className="mr-1.5" />
                    Top Gainers
                  </TabsTrigger>
                  <TabsTrigger value="losers">
                    <TrendingDown size={13} className="mr-1.5" />
                    Top Losers
                  </TabsTrigger>
                  <TabsTrigger value="active">
                    <Minus size={13} className="mr-1.5" />
                    Most Active
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="gainers">
                  <MoversTable quotes={data?.topGainers ?? []} />
                </TabsContent>
                <TabsContent value="losers">
                  <MoversTable quotes={data?.topLosers ?? []} />
                </TabsContent>
                <TabsContent value="active">
                  <MoversTable quotes={data?.mostActive ?? []} showVolume />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </Section>

      {/* ── E & F. Commodities + Forex ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Commodities */}
        <Section title="Commodities">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          ) : data?.commodities && data.commodities.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {data.commodities.map((c) => (
                <AssetCard
                  key={c.symbol}
                  name={c.name}
                  symbol={c.symbol}
                  price={c.price}
                  change={c.change}
                  changePercent={c.changePercent}
                  unit={`/${c.unit}`}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-surface-600">No commodity data.</p>
          )}
        </Section>

        {/* Forex */}
        <Section title="Forex">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          ) : data?.forex && data.forex.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {data.forex.map((f) => (
                <AssetCard
                  key={f.pair}
                  name={`${f.baseCurrency} / ${f.quoteCurrency}`}
                  symbol={f.pair}
                  price={f.rate}
                  change={f.change}
                  changePercent={f.changePercent}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-surface-600">No forex data.</p>
          )}
        </Section>
      </div>

      {/* ── G. Crypto ──────────────────────────────────────────────────────── */}
      <Section title="Cryptocurrency">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : data?.crypto && data.crypto.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {data.crypto.map((c) => (
              <AssetCard
                key={c.symbol}
                name={c.name}
                symbol={c.symbol}
                price={c.price}
                change={c.change}
                changePercent={c.changePercent}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-surface-600">No crypto data.</p>
        )}
      </Section>

      {/* ── H & I. News + Economic Calendar ──────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* News Feed — wider */}
        <div className="xl:col-span-3">
          <Section title="Market News">
            <Card className="border-white/8 bg-[var(--bg-elevated)]">
              <CardContent className="p-5 max-h-[520px] overflow-y-auto">
                {newsIsError ? (
                  <DataUnavailable
                    message="News feed is temporarily unavailable"
                    onRetry={newsRefetch}
                    isRetrying={newsFetching}
                  />
                ) : newsLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-14 rounded-lg" />
                    ))}
                  </div>
                ) : newsData && newsData.length > 0 ? (
                  <NewsFeed items={newsData} />
                ) : (
                  <p className="py-8 text-center text-sm text-surface-600">
                    No news available.
                  </p>
                )}
              </CardContent>
            </Card>
          </Section>
        </div>

        {/* Economic Calendar — narrower */}
        <div className="xl:col-span-2">
          <Section title="Economic Calendar">
            <Card className="border-white/8 bg-[var(--bg-elevated)]">
              <CardContent className="p-5 overflow-x-auto">
                {calendarLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <Skeleton key={i} className="h-8 rounded-lg" />
                    ))}
                  </div>
                ) : calendarData && calendarData.length > 0 ? (
                  <EconomicCalendarTable events={calendarData} />
                ) : (
                  <p className="py-8 text-center text-sm text-surface-600">
                    No upcoming events.
                  </p>
                )}
              </CardContent>
            </Card>
          </Section>
        </div>
      </div>
      </>
      )}
    </motion.div>
  );
}
