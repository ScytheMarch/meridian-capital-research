"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  List,
  Filter,
  Star,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
  ReferenceLine,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { Separator } from "@/components/ui/separator";
import {
  useEarningsCalendar,
  useEarningsHistory,
} from "@/lib/hooks/use-market-data";
import { useWatchlistStore } from "@/lib/stores/watchlist-store";
import { ConceptCard } from "@/components/dashboard/concept-card";
import {
  cn,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatShortDate,
} from "@/lib/utils";
import type { EarningsCalendarEntry, EarningsData } from "@/lib/providers/types";

// ─── Types ────────────────────────────────────────────────────────────────────

type DateFilter = "this-week" | "next-week" | "this-month";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getWeekRange(offset: 0 | 1) {
  const now = new Date();
  const day = now.getDay(); // 0=Sun
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1) + offset * 7);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return { start: monday, end: sunday };
}

function getMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  return { start, end };
}

function filterByDateRange(entries: EarningsCalendarEntry[], filter: DateFilter) {
  let range: { start: Date; end: Date };
  if (filter === "this-week") range = getWeekRange(0);
  else if (filter === "next-week") range = getWeekRange(1);
  else range = getMonthRange();

  return entries.filter((e) => {
    const d = new Date(e.reportDate);
    return d >= range.start && d <= range.end;
  });
}

function isoWeek(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  return String(
    1 +
      Math.round(
        ((d.getTime() - week1.getTime()) / 86400000 -
          3 +
          ((week1.getDay() + 6) % 7)) /
          7
      )
  );
}

// ─── TimingBadge ─────────────────────────────────────────────────────────────

function TimingBadge({ timing }: { timing: EarningsCalendarEntry["timing"] }) {
  if (timing === "BMO")
    return (
      <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 text-[10px] font-semibold px-1.5 py-0">
        BMO
      </Badge>
    );
  if (timing === "AMC")
    return (
      <Badge className="bg-sky-500/15 text-sky-400 border-sky-500/30 text-[10px] font-semibold px-1.5 py-0">
        AMC
      </Badge>
    );
  return (
    <Badge variant="outline" className="text-surface-500 border-surface-700 text-[10px] px-1.5 py-0">
      TBD
    </Badge>
  );
}

// ─── CalendarGrid ─────────────────────────────────────────────────────────────

interface CalendarGridProps {
  entries: EarningsCalendarEntry[];
}

function CalendarGrid({ entries }: CalendarGridProps) {
  const [offset, setOffset] = React.useState(0); // weeks from today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startOfWeek = new Date(today);
  const dayOfWeek = today.getDay();
  startOfWeek.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1) + offset * 7);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const byDay = React.useMemo(() => {
    const map: Record<string, EarningsCalendarEntry[]> = {};
    entries.forEach((e) => {
      const key = e.reportDate.split("T")[0];
      if (!map[key]) map[key] = [];
      map[key].push(e);
    });
    return map;
  }, [entries]);

  const weekLabel = (() => {
    const s = formatShortDate(days[0]);
    const e = formatShortDate(days[6]);
    return `${s} – ${e}`;
  })();

  return (
    <div className="space-y-4">
      {/* Nav */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-surface-300">{weekLabel}</span>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOffset(0)}
            className="border-surface-700 text-surface-400 hover:text-surface-100 h-8 px-2 text-xs"
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOffset((o) => o - 1)}
            className="border-surface-700 text-surface-400 hover:text-surface-100 h-8 w-8 p-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOffset((o) => o + 1)}
            className="border-surface-700 text-surface-400 hover:text-surface-100 h-8 w-8 p-0"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-2">
        {dayLabels.map((label) => (
          <div
            key={label}
            className="text-center text-xs font-semibold text-surface-500 uppercase tracking-wide pb-1"
          >
            {label}
          </div>
        ))}
        {days.map((day) => {
          const key = day.toISOString().split("T")[0];
          const dayEntries = byDay[key] ?? [];
          const isToday = day.getTime() === today.getTime();
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;

          return (
            <div
              key={key}
              className={cn(
                "rounded-lg border min-h-[100px] p-2 flex flex-col gap-1",
                isToday
                  ? "border-accent-500/50 bg-accent-500/5"
                  : isWeekend
                  ? "border-surface-800/60 bg-surface-900/40"
                  : "border-surface-800 bg-surface-900"
              )}
            >
              <span
                className={cn(
                  "text-xs font-semibold self-start",
                  isToday ? "text-accent-400" : "text-surface-400"
                )}
              >
                {day.getDate()}
              </span>
              <div className="flex flex-col gap-0.5 overflow-hidden">
                {dayEntries.slice(0, 4).map((e) => (
                  <Link
                    key={e.symbol}
                    href={`/dashboard/stocks/${e.symbol}`}
                    className="flex items-center gap-1 group"
                    onClick={(ev) => ev.stopPropagation()}
                  >
                    <span className="text-[10px] font-mono font-bold text-surface-200 group-hover:text-accent-400 transition-colors truncate">
                      {e.symbol}
                    </span>
                    <span
                      className={cn(
                        "text-[8px] font-semibold px-0.5 rounded shrink-0",
                        e.timing === "BMO"
                          ? "text-amber-400"
                          : e.timing === "AMC"
                          ? "text-sky-400"
                          : "text-surface-500"
                      )}
                    >
                      {e.timing === "Unknown" ? "" : e.timing}
                    </span>
                  </Link>
                ))}
                {dayEntries.length > 4 && (
                  <span className="text-[9px] text-surface-500">
                    +{dayEntries.length - 4} more
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── EarningsHistorySection ───────────────────────────────────────────────────

function EarningsHistorySection() {
  const [ticker, setTicker] = React.useState("AAPL");
  const [inputVal, setInputVal] = React.useState("AAPL");
  const { data, isLoading, isError, refetch, isFetching } = useEarningsHistory(ticker);

  const handleLookup = () => {
    const sym = inputVal.trim().toUpperCase();
    if (sym) setTicker(sym);
  };

  const chartData = React.useMemo(() => {
    if (!data) return [];
    return [...data]
      .reverse()
      .map((d: EarningsData) => ({
        quarter: d.quarter,
        surprise: d.surprisePercent ?? 0,
      }));
  }, [data]);

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold text-surface-100">
              Earnings History
            </CardTitle>
            <CardDescription className="text-surface-500 text-xs mt-0.5">
              Historical EPS and revenue performance vs. estimates
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && handleLookup()}
              placeholder="Ticker"
              className="bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600 h-8 w-28 font-mono uppercase text-sm"
            />
            <Button
              onClick={handleLookup}
              size="sm"
              className="bg-accent-600 hover:bg-accent-700 text-white h-8 gap-1.5"
            >
              <Search className="h-3.5 w-3.5" />
              Lookup
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading && (
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full bg-surface-800" />
            ))}
          </div>
        )}
        {isError && (
          <DataUnavailable
            message={`Live earnings history unavailable for ${ticker}`}
            onRetry={() => refetch()}
            isRetrying={isFetching}
          />
        )}
        {data && data.length === 0 && !isLoading && (
          <p className="text-surface-500 text-sm text-center py-8">
            No earnings history available for {ticker}
          </p>
        )}
        {data && data.length > 0 && (
          <>
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-surface-800">
                    {["Quarter", "EPS Est.", "EPS Actual", "Surprise $", "Surprise %", "Rev. Est.", "Rev. Actual"].map(
                      (h) => (
                        <th
                          key={h}
                          className="py-2 px-3 text-xs font-semibold text-surface-500 uppercase tracking-wide whitespace-nowrap"
                        >
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data.map((row: EarningsData) => {
                    const beat =
                      row.surprisePercent !== null && row.surprisePercent > 0;
                    const miss =
                      row.surprisePercent !== null && row.surprisePercent < 0;
                    return (
                      <tr
                        key={row.quarter}
                        className="border-b border-surface-800/60 hover:bg-surface-800/30 transition-colors"
                      >
                        <td className="py-3 px-3 text-sm font-medium text-surface-200">
                          {row.quarter}
                        </td>
                        <td className="py-3 px-3 font-mono text-sm text-surface-300">
                          {row.epsEstimate !== null
                            ? formatCurrency(row.epsEstimate)
                            : "—"}
                        </td>
                        <td className="py-3 px-3 font-mono text-sm text-surface-100 font-semibold">
                          {row.epsActual !== null
                            ? formatCurrency(row.epsActual)
                            : "—"}
                        </td>
                        <td
                          className={cn(
                            "py-3 px-3 font-mono text-sm font-semibold",
                            beat
                              ? "text-emerald-400"
                              : miss
                              ? "text-red-400"
                              : "text-surface-300"
                          )}
                        >
                          {row.surprise !== null
                            ? (row.surprise >= 0 ? "+" : "") +
                              formatCurrency(row.surprise)
                            : "—"}
                        </td>
                        <td
                          className={cn(
                            "py-3 px-3 font-mono text-sm",
                            beat
                              ? "text-emerald-400"
                              : miss
                              ? "text-red-400"
                              : "text-surface-300"
                          )}
                        >
                          {row.surprisePercent !== null ? (
                            <span className="flex items-center gap-1">
                              {beat ? (
                                <TrendingUp className="h-3 w-3" />
                              ) : miss ? (
                                <TrendingDown className="h-3 w-3" />
                              ) : null}
                              {formatPercent(row.surprisePercent)}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-sm text-surface-300">
                          {row.revenueEstimate !== null
                            ? `$${(row.revenueEstimate / 1e9).toFixed(2)}B`
                            : "—"}
                        </td>
                        <td className="py-3 px-3 font-mono text-sm text-surface-100">
                          {row.revenueActual !== null
                            ? `$${(row.revenueActual / 1e9).toFixed(2)}B`
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Surprise Chart */}
            {chartData.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-surface-300 mb-3">
                  EPS Surprise % by Quarter
                </h3>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#ffffff08"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="quarter"
                        tick={{ fill: "#6b7280", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#6b7280", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "#111827",
                          border: "1px solid #374151",
                          borderRadius: "8px",
                          color: "#f9fafb",
                          fontSize: 12,
                        }}
                        formatter={(v) => {
                          const n = Number(v);
                          return [`${n >= 0 ? "+" : ""}${n.toFixed(2)}%`, "Surprise"];
                        }}
                      />
                      <ReferenceLine y={0} stroke="#374151" strokeWidth={1} />
                      <Bar dataKey="surprise" radius={[3, 3, 0, 0]}>
                        {chartData.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={
                              entry.surprise >= 0 ? "#10b981" : "#ef4444"
                            }
                            fillOpacity={0.85}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function EarningsCalendarPage() {
  const { data: calendarData, isLoading, isError, refetch, isFetching } = useEarningsCalendar();
  const { watchlists } = useWatchlistStore();
  const [dateFilter, setDateFilter] = React.useState<DateFilter>("this-week");
  const [watchlistOnly, setWatchlistOnly] = React.useState(false);

  const allWatchlistTickers = React.useMemo(() => {
    const set = new Set<string>();
    watchlists.forEach((wl) => wl.tickers.forEach((t) => set.add(t)));
    return set;
  }, [watchlists]);

  const filteredEntries = React.useMemo(() => {
    if (!calendarData) return [];
    let entries = filterByDateRange(calendarData, dateFilter);
    if (watchlistOnly) {
      entries = entries.filter((e) => allWatchlistTickers.has(e.symbol));
    }
    return entries.sort(
      (a, b) =>
        new Date(a.reportDate).getTime() - new Date(b.reportDate).getTime()
    );
  }, [calendarData, dateFilter, watchlistOnly, allWatchlistTickers]);

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-xl mx-auto px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-surface-50">
              Earnings Calendar
            </h1>
            <p className="text-surface-500 text-sm mt-1">
              Track upcoming earnings reports and historical surprises
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Date filter */}
            <div className="flex items-center gap-1 bg-surface-900 border border-surface-800 rounded-lg p-0.5">
              {(
                [
                  ["this-week", "This Week"],
                  ["next-week", "Next Week"],
                  ["this-month", "This Month"],
                ] as [DateFilter, string][]
              ).map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setDateFilter(val)}
                  className={cn(
                    "px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                    dateFilter === val
                      ? "bg-accent-600 text-white"
                      : "text-surface-400 hover:text-surface-200"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {/* Watchlist filter */}
            <button
              onClick={() => setWatchlistOnly((v) => !v)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all",
                watchlistOnly
                  ? "border-accent-500/60 bg-accent-500/15 text-accent-400"
                  : "border-surface-700 text-surface-400 hover:text-surface-200 bg-surface-900"
              )}
            >
              <Star className="h-3.5 w-3.5" />
              Watchlist
            </button>
          </div>
        </div>

        <ConceptCard
          what="Earnings season is the four times a year when public companies report their quarterly results — revenue, earnings, guidance — and stocks often move sharply on the news."
          why="Earnings reports are the highest-impact information events for individual stocks. Whether a company beats, meets, or misses analyst expectations — and what management says about the future — is what moves the stock price the next morning."
          howToRead={
            <>
              The list shows upcoming reports with consensus EPS estimates. Click any ticker for the
              full company profile, or expand a row to see historical surprises. The Calendar view
              groups reports by date so you can see your watchlist's busy weeks at a glance.
            </>
          }
          defaultOpen={false}
        />

        {/* Tabs: List / Calendar */}
        <Tabs defaultValue="list">
          <TabsList className="bg-surface-900 border border-surface-800 h-9">
            <TabsTrigger
              value="list"
              className="data-[state=active]:bg-surface-700 data-[state=active]:text-surface-100 text-surface-400 text-xs gap-1.5"
            >
              <List className="h-3.5 w-3.5" />
              List View
            </TabsTrigger>
            <TabsTrigger
              value="calendar"
              className="data-[state=active]:bg-surface-700 data-[state=active]:text-surface-100 text-surface-400 text-xs gap-1.5"
            >
              <Calendar className="h-3.5 w-3.5" />
              Calendar View
            </TabsTrigger>
          </TabsList>

          {/* List View */}
          <TabsContent value="list" className="mt-4">
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-0">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold text-surface-100 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-surface-500" />
                    Upcoming Earnings
                    {!isLoading && (
                      <Badge
                        variant="outline"
                        className="text-xs text-surface-400 border-surface-700"
                      >
                        {filteredEntries.length} companies
                      </Badge>
                    )}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-0 mt-4">
                {isLoading && (
                  <div className="p-4 space-y-2">
                    {[...Array(8)].map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full bg-surface-800" />
                    ))}
                  </div>
                )}
                {isError && (
                  <div className="p-4">
                    <DataUnavailable
                      message="Unable to load earnings calendar"
                      onRetry={() => refetch()}
                      isRetrying={isFetching}
                    />
                  </div>
                )}
                {!isLoading && !isError && filteredEntries.length === 0 && (
                  <div className="text-center py-16 text-surface-500 text-sm">
                    No earnings reports scheduled for the selected period
                    {watchlistOnly && " in your watchlists"}.
                  </div>
                )}
                {!isLoading && !isError && filteredEntries.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-surface-800">
                          {[
                            "Date",
                            "Ticker",
                            "Company",
                            "Timing",
                            "EPS Est.",
                            "Rev. Est.",
                          ].map((h) => (
                            <th
                              key={h}
                              className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide whitespace-nowrap"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEntries.map((entry) => (
                          <tr
                            key={`${entry.symbol}-${entry.reportDate}`}
                            className="border-b border-surface-800/60 hover:bg-surface-800/30 transition-colors"
                          >
                            <td className="py-3 px-4 text-sm text-surface-300 whitespace-nowrap">
                              {formatShortDate(entry.reportDate)}
                            </td>
                            <td className="py-3 px-4">
                              <Link
                                href={`/dashboard/stocks/${entry.symbol}`}
                                className="font-mono font-bold text-sm text-surface-100 hover:text-accent-400 transition-colors"
                              >
                                {entry.symbol}
                              </Link>
                            </td>
                            <td className="py-3 px-4 text-sm text-surface-300 max-w-[200px] truncate">
                              {entry.name}
                            </td>
                            <td className="py-3 px-4">
                              <TimingBadge timing={entry.timing} />
                            </td>
                            <td className="py-3 px-4 font-mono text-sm text-surface-300">
                              {entry.epsEstimate !== null
                                ? formatCurrency(entry.epsEstimate)
                                : "—"}
                            </td>
                            <td className="py-3 px-4 font-mono text-sm text-surface-300">
                              {entry.revenueEstimate !== null
                                ? `$${(entry.revenueEstimate / 1e9).toFixed(2)}B`
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Calendar View */}
          <TabsContent value="calendar" className="mt-4">
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader>
                <CardTitle className="text-base font-semibold text-surface-100 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-surface-500" />
                  Weekly Calendar
                </CardTitle>
                <CardDescription className="text-surface-500 text-xs">
                  Navigate weeks to see earnings by day.{" "}
                  <span className="text-amber-400">BMO</span> = Before Market
                  Open, <span className="text-sky-400">AMC</span> = After Market
                  Close
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="grid grid-cols-7 gap-2">
                    {[...Array(7)].map((_, i) => (
                      <Skeleton key={i} className="h-28 bg-surface-800 rounded-lg" />
                    ))}
                  </div>
                ) : isError ? (
                  <DataUnavailable
                    message="Unable to load calendar data"
                    onRetry={() => refetch()}
                    isRetrying={isFetching}
                  />
                ) : (
                  <CalendarGrid
                    entries={
                      watchlistOnly
                        ? (calendarData ?? []).filter((e) =>
                            allWatchlistTickers.has(e.symbol)
                          )
                        : (calendarData ?? [])
                    }
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Earnings History */}
        <EarningsHistorySection />
      </div>
    </div>
  );
}
