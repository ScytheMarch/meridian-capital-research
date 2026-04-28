"use client";

import * as React from "react";
import {
  Search,
  Plus,
  X,
  TrendingUp,
  TrendingDown,
  BarChart2,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Label,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useScreener, useProfile } from "@/lib/hooks/use-market-data";
import type { ScreenerResult } from "@/lib/providers/types";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { InfoTip } from "@/components/ui/info-tip";
import {
  cn,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatMarketCap,
} from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function safeNum(v: number | null | undefined): number | null {
  if (v == null || !isFinite(v)) return null;
  return v;
}

function median(vals: number[]): number {
  if (vals.length === 0) return 0;
  const s = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function mean(vals: number[]): number {
  if (vals.length === 0) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function evEbitdaProxy(pe: number | null): number | null {
  if (pe == null) return null;
  return pe * 0.8;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

interface MetricCellProps {
  value: number | null;
  peerMedian: number | null;
  format: (v: number) => string;
  higherIsBetter?: boolean;
  isTarget?: boolean;
}

function MetricCell({
  value,
  peerMedian,
  format,
  higherIsBetter = true,
  isTarget = false,
}: MetricCellProps) {
  if (value == null) {
    return <td className="px-3 py-2.5 text-center text-surface-500 text-sm">—</td>;
  }

  let colorClass = "";
  if (isTarget && peerMedian != null) {
    const above = value > peerMedian;
    const good = higherIsBetter ? above : !above;
    colorClass = good ? "text-emerald-400" : "text-red-400";
  }

  return (
    <td className={cn("px-3 py-2.5 text-center text-sm tabular-nums", colorClass)}>
      {format(value)}
    </td>
  );
}

// Custom scatter dot with label
function CustomScatterDot(props: {
  cx?: number;
  cy?: number;
  payload?: { name: string; isTarget?: boolean };
}) {
  const { cx = 0, cy = 0, payload } = props;
  const isTarget = payload?.isTarget;
  const r = isTarget ? 7 : 5;
  const fill = isTarget ? "#6366f1" : "#334155";
  const stroke = isTarget ? "#a5b4fc" : "#64748b";
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={1.5} />
      {payload?.name && (
        <text
          x={cx}
          y={cy - r - 4}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize={10}
        >
          {payload.name}
        </text>
      )}
    </g>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export default function CompsPage() {
  const [tickerInput, setTickerInput] = React.useState("AAPL");
  const [activeTicker, setActiveTicker] = React.useState("AAPL");
  const [selectedPeers, setSelectedPeers] = React.useState<Set<string>>(new Set());
  const [peersInitialized, setPeersInitialized] = React.useState(false);

  // Custom-peer add box. Lets the user pull in any ticker, even cross-sector.
  // We track the set of explicitly-added customs so they survive sector
  // re-derivation and are visually tagged.
  const [customPeerInput, setCustomPeerInput] = React.useState("");
  const [customPeers, setCustomPeers] = React.useState<Set<string>>(new Set());
  const [showAllCandidates, setShowAllCandidates] = React.useState(false);

  const { data: profile, isLoading: profileLoading } = useProfile(activeTicker);
  const { data: screenerData, isLoading: screenerLoading } = useScreener();

  // Derive candidate peers from same sector. Cap at 20 by default; bump to 50
  // when the user clicks "Show more".
  const candidatePeers = React.useMemo<ScreenerResult[]>(() => {
    if (!screenerData || !profile) return [];
    return screenerData
      .filter(
        (s) =>
          s.sector === profile.sector &&
          s.symbol !== activeTicker &&
          s.marketCap > 0
      )
      .sort((a, b) => b.marketCap - a.marketCap)
      .slice(0, showAllCandidates ? 50 : 20);
  }, [screenerData, profile, activeTicker, showAllCandidates]);

  // Auto-initialize peers (top 5) when candidates load
  React.useEffect(() => {
    if (candidatePeers.length > 0 && !peersInitialized) {
      setSelectedPeers(new Set(candidatePeers.slice(0, 5).map((p) => p.symbol)));
      setPeersInitialized(true);
    }
  }, [candidatePeers, peersInitialized]);

  // Reset peer initialization when ticker changes
  const handleLoad = React.useCallback(() => {
    const t = tickerInput.trim().toUpperCase();
    if (t) {
      setActiveTicker(t);
      setPeersInitialized(false);
      setSelectedPeers(new Set());
      setCustomPeers(new Set());
    }
  }, [tickerInput]);

  const togglePeer = (sym: string) => {
    setSelectedPeers((prev) => {
      const next = new Set(prev);
      if (next.has(sym)) next.delete(sym);
      else next.add(sym);
      return next;
    });
  };

  // Add a custom (potentially cross-sector) peer. Looks the symbol up in the
  // screener data — silently ignores tickers we don't have data for.
  const handleAddCustomPeer = () => {
    const sym = customPeerInput.trim().toUpperCase();
    if (!sym || !screenerData) return;
    if (sym === activeTicker) {
      setCustomPeerInput("");
      return;
    }
    const found = screenerData.find((s) => s.symbol === sym);
    if (!found) {
      // Silent for now — could surface a toast.
      return;
    }
    setSelectedPeers((prev) => new Set(prev).add(sym));
    setCustomPeers((prev) => new Set(prev).add(sym));
    setCustomPeerInput("");
  };

  // Build combined dataset: target + selected peers
  const targetRow = React.useMemo<ScreenerResult | null>(() => {
    if (!screenerData) return null;
    return screenerData.find((s) => s.symbol === activeTicker) ?? null;
  }, [screenerData, activeTicker]);

  const peerRows = React.useMemo<ScreenerResult[]>(() => {
    if (!screenerData) return [];
    return screenerData.filter((s) => selectedPeers.has(s.symbol));
  }, [screenerData, selectedPeers]);

  // Peer medians
  const peerMedians = React.useMemo(() => {
    const valid = (arr: (number | null)[]) =>
      arr.filter((v): v is number => v != null);

    return {
      pe: median(valid(peerRows.map((r) => safeNum(r.pe)))),
      evEbitda: median(
        valid(peerRows.map((r) => safeNum(evEbitdaProxy(r.pe))))
      ),
      pb: median(valid(peerRows.map((r) => safeNum(r.priceToBook)))),
      ps: median(valid(peerRows.map((r) => safeNum(r.priceToSales)))),
      roe: median(valid(peerRows.map((r) => safeNum(r.roe)))),
      revGrowth: median(valid(peerRows.map((r) => safeNum(r.revenueGrowth)))),
      netMargin: median(
        valid(
          peerRows.map((r) => {
            if (r.eps == null || r.price == null || r.priceToSales == null || r.priceToSales === 0)
              return null;
            // net margin proxy: (eps / price) * ps
            return safeNum((r.eps / r.price) * r.priceToSales);
          })
        )
      ),
      divYield: median(valid(peerRows.map((r) => safeNum(r.dividendYield)))),
    };
  }, [peerRows]);

  const peerMeans = React.useMemo(() => {
    const valid = (arr: (number | null)[]) =>
      arr.filter((v): v is number => v != null);
    return {
      pe: mean(valid(peerRows.map((r) => safeNum(r.pe)))),
      evEbitda: mean(
        valid(peerRows.map((r) => safeNum(evEbitdaProxy(r.pe))))
      ),
      pb: mean(valid(peerRows.map((r) => safeNum(r.priceToBook)))),
      ps: mean(valid(peerRows.map((r) => safeNum(r.priceToSales)))),
      roe: mean(valid(peerRows.map((r) => safeNum(r.roe)))),
      revGrowth: mean(valid(peerRows.map((r) => safeNum(r.revenueGrowth)))),
      netMargin: mean(
        valid(
          peerRows.map((r) => {
            if (r.eps == null || r.price == null || r.priceToSales == null || r.priceToSales === 0)
              return null;
            return safeNum((r.eps / r.price) * r.priceToSales);
          })
        )
      ),
      divYield: mean(valid(peerRows.map((r) => safeNum(r.dividendYield)))),
    };
  }, [peerRows]);

  // Implied valuations
  const impliedValuations = React.useMemo(() => {
    if (!targetRow) return null;
    const eps = targetRow.eps;
    const price = targetRow.price;
    const ps = targetRow.priceToSales;

    // From P/E
    const impliedFromPE =
      eps != null && peerMedians.pe > 0 ? peerMedians.pe * eps : null;

    // From P/S: peer median P/S × (price / ps) gives revenue per share, but
    // we need price/ps = rev/share, then implied = peerMedianPS * (price/ps)
    const impliedFromPS =
      ps != null && ps > 0 && peerMedians.ps > 0
        ? peerMedians.ps * (price / ps)
        : null;

    const implied = [impliedFromPE, impliedFromPS].filter(
      (v): v is number => v != null
    );
    const avgImplied = implied.length > 0 ? mean(implied) : null;

    const upside =
      avgImplied != null && price > 0
        ? ((avgImplied - price) / price) * 100
        : null;

    return { impliedFromPE, impliedFromPS, avgImplied, currentPrice: price, upside };
  }, [targetRow, peerMedians]);

  // Scatter chart data
  const scatterData1 = React.useMemo(() => {
    const rows: ScreenerResult[] = targetRow ? [targetRow, ...peerRows] : peerRows;
    return rows
      .filter((r) => r.pe != null && r.revenueGrowth != null)
      .map((r) => ({
        name: r.symbol,
        x: r.pe!,
        y: (r.revenueGrowth! * 100),
        isTarget: r.symbol === activeTicker,
      }));
  }, [targetRow, peerRows, activeTicker]);

  const scatterData2 = React.useMemo(() => {
    const rows: ScreenerResult[] = targetRow ? [targetRow, ...peerRows] : peerRows;
    return rows
      .filter((r) => r.pe != null && r.priceToSales != null)
      .map((r) => {
        const netMarginProxy =
          r.eps != null && r.price > 0 && r.priceToSales! > 0
            ? (r.eps / r.price) * r.priceToSales!
            : null;
        if (netMarginProxy == null) return null;
        return {
          name: r.symbol,
          x: evEbitdaProxy(r.pe)!,
          y: netMarginProxy * 100,
          isTarget: r.symbol === activeTicker,
        };
      })
      .filter(Boolean) as { name: string; x: number; y: number; isTarget: boolean }[];
  }, [targetRow, peerRows, activeTicker]);

  const netMarginOf = (r: ScreenerResult): number | null => {
    if (r.eps == null || r.price <= 0 || r.priceToSales == null || r.priceToSales <= 0)
      return null;
    return (r.eps / r.price) * r.priceToSales;
  };

  const isLoading = profileLoading || screenerLoading;

  return (
    <div className="min-h-screen bg-surface-950 text-surface-50 p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Comparable Company Analysis
        </h1>
        <p className="text-surface-400 text-sm mt-1">
          Peer group valuation multiples and implied equity value
        </p>
      </div>

      <ConceptCard
        what="A 'comp' values one company by looking at the multiples (P/E, EV/EBITDA, P/S…) of similar public companies and applying their median to your target."
        why="If three peers all trade at 15× earnings and your target trades at 12×, the market is implicitly saying your target deserves a discount — or it's mispriced. Comps give you a market-based sanity check on a DCF."
        howToRead={
          <>
            Pick a target ticker. We auto-suggest 5 same-sector peers; toggle them on/off, or use the
            custom-peer box to add anything (e.g. <code className="text-brand-300">NVDA</code> as a cross-sector
            check). Click any peer row to open its full profile. The target row is highlighted; green/red
            cells flag where the target is cheaper/richer than the peer median.
          </>
        }
        learnMoreSlug="comps"
        defaultOpen={true}
      />

      {/* Target selector */}
      <Card className="bg-surface-900 border-surface-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Target Company</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 max-w-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-500" />
              <Input
                value={tickerInput}
                onChange={(e) => setTickerInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleLoad()}
                placeholder="e.g. AAPL"
                className="pl-9 bg-surface-800 border-surface-700 text-surface-50 placeholder:text-surface-500"
              />
            </div>
            <Button
              onClick={handleLoad}
              disabled={isLoading}
              className="bg-brand-600 hover:bg-brand-500 text-white"
            >
              {isLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                "Load"
              )}
            </Button>
          </div>

          {profile && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="text-lg font-semibold">{profile.symbol}</span>
              <span className="text-surface-400 text-sm">{profile.name}</span>
              <Badge
                variant="outline"
                className="border-surface-700 text-surface-300 text-xs"
              >
                {profile.sector}
              </Badge>
              <Badge
                variant="outline"
                className="border-surface-700 text-surface-300 text-xs"
              >
                {profile.industry}
              </Badge>
              <span className="text-surface-400 text-sm ml-auto">
                {formatCurrency(profile.price)} ·{" "}
                <span
                  className={
                    profile.changePercent >= 0
                      ? "text-emerald-400"
                      : "text-red-400"
                  }
                >
                  {formatPercent(profile.changePercent)}
                </span>
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Peer selector */}
        <Card className="bg-surface-900 border-surface-800 xl:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Peer Group</CardTitle>
            <CardDescription className="text-surface-400">
              {selectedPeers.size} selected · {customPeers.size > 0 ? `${customPeers.size} custom · ` : ""}same sector
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Custom peer add box — bypasses the sector filter. */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-widest text-surface-600">
                Add a custom peer
              </label>
              <div className="flex items-center gap-1.5">
                <Input
                  value={customPeerInput}
                  onChange={(e) => setCustomPeerInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddCustomPeer();
                  }}
                  placeholder="e.g. NVDA"
                  className="bg-surface-800 border-surface-700 text-surface-100 font-mono uppercase h-8 text-xs"
                />
                <Button
                  onClick={handleAddCustomPeer}
                  size="sm"
                  variant="outline"
                  className="border-surface-700 text-surface-300 hover:text-surface-100 h-8 px-2 gap-1"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </Button>
              </div>
              <p className="text-[10px] text-surface-600 leading-tight">
                Cross-sector peers are tagged so you remember the apples-to-oranges caveat.
              </p>
            </div>

            <Separator className="bg-surface-800" />

            <div className="space-y-1 max-h-80 overflow-y-auto">
              {screenerLoading &&
                Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full bg-surface-800" />
                ))}
              {candidatePeers.map((peer) => {
                const checked = selectedPeers.has(peer.symbol);
                const isCustom = customPeers.has(peer.symbol);
                return (
                  <button
                    key={peer.symbol}
                    onClick={() => togglePeer(peer.symbol)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors",
                      checked
                        ? "bg-brand-600/20 text-brand-300 border border-brand-600/30"
                        : "text-surface-300 hover:bg-surface-800"
                    )}
                  >
                    <span className="font-medium flex items-center gap-1.5">
                      {peer.symbol}
                      {isCustom && (
                        <span className="text-[9px] font-medium px-1 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                          custom
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-surface-500 truncate max-w-[100px] text-right">
                      {peer.name.split(" ").slice(0, 2).join(" ")}
                    </span>
                    {checked ? (
                      <X className="h-3.5 w-3.5 ml-2 flex-shrink-0 text-brand-400" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 ml-2 flex-shrink-0 text-surface-600" />
                    )}
                  </button>
                );
              })}
              {/* Cross-sector customs that aren't in the sector list */}
              {Array.from(customPeers)
                .filter((sym) => !candidatePeers.some((p) => p.symbol === sym))
                .map((sym) => {
                  const peer = screenerData?.find((s) => s.symbol === sym);
                  if (!peer) return null;
                  const checked = selectedPeers.has(sym);
                  return (
                    <button
                      key={sym}
                      onClick={() => togglePeer(sym)}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors",
                        checked
                          ? "bg-brand-600/20 text-brand-300 border border-brand-600/30"
                          : "text-surface-300 hover:bg-surface-800"
                      )}
                    >
                      <span className="font-medium flex items-center gap-1.5">
                        {peer.symbol}
                        <span className="text-[9px] font-medium px-1 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                          cross-sector
                        </span>
                      </span>
                      <span className="text-xs text-surface-500 truncate max-w-[100px] text-right">
                        {peer.name.split(" ").slice(0, 2).join(" ")}
                      </span>
                      <X className="h-3.5 w-3.5 ml-2 flex-shrink-0 text-brand-400" />
                    </button>
                  );
                })}
              {!screenerLoading && candidatePeers.length === 0 && customPeers.size === 0 && (
                <p className="text-surface-500 text-sm text-center py-4">
                  No peers found for this sector. Use the custom-peer box above.
                </p>
              )}
              {!screenerLoading && candidatePeers.length >= 20 && !showAllCandidates && (
                <button
                  onClick={() => setShowAllCandidates(true)}
                  className="w-full text-center py-2 text-xs text-brand-400 hover:text-brand-300 transition-colors"
                >
                  Show more candidates →
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metrics table */}
        <Card className="bg-surface-900 border-surface-800 xl:col-span-3 overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Valuation Multiples</CardTitle>
            <CardDescription className="text-surface-400">
              Target vs peer comparables — green/red indicates relative to peer median
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-800">
                    <th className="text-left px-3 py-2.5 text-surface-400 font-medium sticky left-0 bg-surface-900 min-w-[120px]">
                      Company
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium whitespace-nowrap">
                      Price
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium whitespace-nowrap">
                      Mkt Cap
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium">
                      P/E
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium whitespace-nowrap">
                      EV/EBITDA
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium">
                      P/B
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium">
                      P/S
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium">
                      ROE
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium whitespace-nowrap">
                      Rev Growth
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium whitespace-nowrap">
                      Net Margin
                    </th>
                    <th className="px-3 py-2.5 text-center text-surface-400 font-medium whitespace-nowrap">
                      Div Yield
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {/* Target row */}
                  {isLoading && (
                    <tr>
                      <td colSpan={11} className="py-8 text-center">
                        <div className="flex justify-center">
                          <Skeleton className="h-6 w-64 bg-surface-800" />
                        </div>
                      </td>
                    </tr>
                  )}
                  {!isLoading && targetRow && (
                    <tr className="border-b border-surface-800 bg-brand-500/10 font-medium">
                      <td className="px-3 py-2.5 sticky left-0 bg-brand-500/10">
                        <div className="flex items-center gap-2">
                          <span className="text-brand-300 font-semibold">
                            {targetRow.symbol}
                          </span>
                          <Badge className="bg-brand-600/30 text-brand-300 text-[10px] px-1.5 py-0 border-0">
                            TARGET
                          </Badge>
                        </div>
                        <div className="text-xs text-surface-500 truncate max-w-[110px]">
                          {targetRow.name}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums">
                        {formatCurrency(targetRow.price)}
                      </td>
                      <td className="px-3 py-2.5 text-center tabular-nums text-surface-300">
                        {formatMarketCap(targetRow.marketCap)}
                      </td>
                      <MetricCell
                        value={safeNum(targetRow.pe)}
                        peerMedian={peerMedians.pe}
                        format={(v) => formatNumber(v, 1) + "x"}
                        higherIsBetter={false}
                        isTarget
                      />
                      <MetricCell
                        value={safeNum(evEbitdaProxy(targetRow.pe))}
                        peerMedian={peerMedians.evEbitda}
                        format={(v) => formatNumber(v, 1) + "x"}
                        higherIsBetter={false}
                        isTarget
                      />
                      <MetricCell
                        value={safeNum(targetRow.priceToBook)}
                        peerMedian={peerMedians.pb}
                        format={(v) => formatNumber(v, 1) + "x"}
                        higherIsBetter={false}
                        isTarget
                      />
                      <MetricCell
                        value={safeNum(targetRow.priceToSales)}
                        peerMedian={peerMedians.ps}
                        format={(v) => formatNumber(v, 1) + "x"}
                        higherIsBetter={false}
                        isTarget
                      />
                      <MetricCell
                        value={safeNum(targetRow.roe)}
                        peerMedian={peerMedians.roe}
                        format={(v) => formatPercent(v * 100, 1)}
                        higherIsBetter
                        isTarget
                      />
                      <MetricCell
                        value={safeNum(targetRow.revenueGrowth)}
                        peerMedian={peerMedians.revGrowth}
                        format={(v) => formatPercent(v * 100, 1)}
                        higherIsBetter
                        isTarget
                      />
                      <MetricCell
                        value={netMarginOf(targetRow)}
                        peerMedian={peerMedians.netMargin}
                        format={(v) => formatPercent(v * 100, 1)}
                        higherIsBetter
                        isTarget
                      />
                      <MetricCell
                        value={safeNum(targetRow.dividendYield)}
                        peerMedian={peerMedians.divYield}
                        format={(v) => formatPercent(v * 100, 2)}
                        higherIsBetter
                        isTarget
                      />
                    </tr>
                  )}

                  {/* Separator */}
                  {!isLoading && peerRows.length > 0 && (
                    <tr className="border-b border-surface-700/50">
                      <td
                        colSpan={11}
                        className="px-3 py-1 text-[10px] uppercase tracking-wider text-surface-600"
                      >
                        Peers
                      </td>
                    </tr>
                  )}

                  {/* Peer rows */}
                  {!isLoading &&
                    peerRows.map((row) => (
                      <tr
                        key={row.symbol}
                        className="border-b border-surface-800/50 hover:bg-surface-800/30 transition-colors"
                      >
                        <td className="px-3 py-2.5 sticky left-0 bg-surface-900">
                          <a
                            href={`/dashboard/stocks/${row.symbol}`}
                            className="block group"
                            title={`Open ${row.symbol} profile`}
                          >
                            <div className="font-medium text-surface-200 group-hover:text-brand-300 transition-colors flex items-center gap-1.5">
                              {row.symbol}
                              {customPeers.has(row.symbol) && (
                                <span className="text-[9px] font-medium px-1 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                                  custom
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-surface-500 group-hover:text-surface-400 truncate max-w-[110px] transition-colors">
                              {row.name}
                            </div>
                          </a>
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {formatCurrency(row.price)}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-400 tabular-nums">
                          {formatMarketCap(row.marketCap)}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {row.pe != null ? formatNumber(row.pe, 1) + "x" : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {row.pe != null
                            ? formatNumber(row.pe * 0.8, 1) + "x"
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {row.priceToBook != null
                            ? formatNumber(row.priceToBook, 1) + "x"
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {row.priceToSales != null
                            ? formatNumber(row.priceToSales, 1) + "x"
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {row.roe != null
                            ? formatPercent(row.roe * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {row.revenueGrowth != null
                            ? formatPercent(row.revenueGrowth * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {netMarginOf(row) != null
                            ? formatPercent(netMarginOf(row)! * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {row.dividendYield != null
                            ? formatPercent(row.dividendYield * 100, 2)
                            : "—"}
                        </td>
                      </tr>
                    ))}

                  {/* Peer Mean row */}
                  {!isLoading && peerRows.length > 0 && (
                    <>
                      <tr className="border-t border-surface-700 bg-surface-800/40 font-semibold">
                        <td className="px-3 py-2.5 sticky left-0 bg-surface-800/40 text-surface-400 text-xs uppercase tracking-wide">
                          Peer Mean
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-500">—</td>
                        <td className="px-3 py-2.5 text-center text-surface-500">—</td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {peerMeans.pe > 0 ? formatNumber(peerMeans.pe, 1) + "x" : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {peerMeans.evEbitda > 0
                            ? formatNumber(peerMeans.evEbitda, 1) + "x"
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {peerMeans.pb > 0 ? formatNumber(peerMeans.pb, 1) + "x" : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {peerMeans.ps > 0 ? formatNumber(peerMeans.ps, 1) + "x" : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {peerMeans.roe !== 0
                            ? formatPercent(peerMeans.roe * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {peerMeans.revGrowth !== 0
                            ? formatPercent(peerMeans.revGrowth * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {peerMeans.netMargin !== 0
                            ? formatPercent(peerMeans.netMargin * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-300 tabular-nums">
                          {peerMeans.divYield !== 0
                            ? formatPercent(peerMeans.divYield * 100, 2)
                            : "—"}
                        </td>
                      </tr>
                      <tr className="border-t border-surface-700/50 bg-surface-800/60 font-bold">
                        <td className="px-3 py-2.5 sticky left-0 bg-surface-800/60 text-surface-300 text-xs uppercase tracking-wide">
                          Peer Median
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-500">—</td>
                        <td className="px-3 py-2.5 text-center text-surface-500">—</td>
                        <td className="px-3 py-2.5 text-center text-surface-200 tabular-nums">
                          {peerMedians.pe > 0
                            ? formatNumber(peerMedians.pe, 1) + "x"
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-200 tabular-nums">
                          {peerMedians.evEbitda > 0
                            ? formatNumber(peerMedians.evEbitda, 1) + "x"
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-200 tabular-nums">
                          {peerMedians.pb > 0
                            ? formatNumber(peerMedians.pb, 1) + "x"
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-200 tabular-nums">
                          {peerMedians.ps > 0
                            ? formatNumber(peerMedians.ps, 1) + "x"
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-200 tabular-nums">
                          {peerMedians.roe !== 0
                            ? formatPercent(peerMedians.roe * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-200 tabular-nums">
                          {peerMedians.revGrowth !== 0
                            ? formatPercent(peerMedians.revGrowth * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-200 tabular-nums">
                          {peerMedians.netMargin !== 0
                            ? formatPercent(peerMedians.netMargin * 100, 1)
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-surface-200 tabular-nums">
                          {peerMedians.divYield !== 0
                            ? formatPercent(peerMedians.divYield * 100, 2)
                            : "—"}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Implied valuation + scatter charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Implied valuation */}
        <Card className="bg-surface-900 border-surface-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Implied Valuation</CardTitle>
            <CardDescription className="text-surface-400">
              Peer median multiples applied to target fundamentals
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {impliedValuations == null && (
              <p className="text-surface-500 text-sm">
                Load a target and select peers to see implied valuations.
              </p>
            )}
            {impliedValuations != null && (
              <>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-surface-400 text-sm">Current Price</span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(impliedValuations.currentPrice)}
                    </span>
                  </div>
                  <Separator className="bg-surface-800" />
                  <div className="flex justify-between items-center">
                    <span className="text-surface-400 text-sm">
                      Implied (P/E)
                    </span>
                    <span className="text-surface-200 tabular-nums">
                      {impliedValuations.impliedFromPE != null
                        ? formatCurrency(impliedValuations.impliedFromPE)
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-surface-400 text-sm">
                      Implied (P/S)
                    </span>
                    <span className="text-surface-200 tabular-nums">
                      {impliedValuations.impliedFromPS != null
                        ? formatCurrency(impliedValuations.impliedFromPS)
                        : "—"}
                    </span>
                  </div>
                  <Separator className="bg-surface-800" />
                  <div className="flex justify-between items-center">
                    <span className="text-surface-300 text-sm font-semibold">
                      Avg. Implied
                    </span>
                    <span className="font-bold text-lg tabular-nums">
                      {impliedValuations.avgImplied != null
                        ? formatCurrency(impliedValuations.avgImplied)
                        : "—"}
                    </span>
                  </div>
                </div>

                {impliedValuations.upside != null && (
                  <div
                    className={cn(
                      "rounded-lg p-4 flex items-center justify-between",
                      impliedValuations.upside >= 0
                        ? "bg-emerald-500/10 border border-emerald-500/20"
                        : "bg-red-500/10 border border-red-500/20"
                    )}
                  >
                    <div>
                      <div className="text-xs text-surface-400 uppercase tracking-wide mb-1">
                        {impliedValuations.upside >= 0 ? "Upside" : "Downside"}
                      </div>
                      <div
                        className={cn(
                          "text-2xl font-bold tabular-nums",
                          impliedValuations.upside >= 0
                            ? "text-emerald-400"
                            : "text-red-400"
                        )}
                      >
                        {impliedValuations.upside >= 0 ? "+" : ""}
                        {formatNumber(impliedValuations.upside, 1)}%
                      </div>
                    </div>
                    {impliedValuations.upside >= 0 ? (
                      <TrendingUp className="h-8 w-8 text-emerald-500/40" />
                    ) : (
                      <TrendingDown className="h-8 w-8 text-red-500/40" />
                    )}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Scatter: P/E vs Revenue Growth */}
        <Card className="bg-surface-900 border-surface-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">P/E vs Revenue Growth</CardTitle>
            <CardDescription className="text-surface-400 text-xs">
              Growth-adjusted valuation scatter
            </CardDescription>
          </CardHeader>
          <CardContent>
            {scatterData1.length < 2 ? (
              <div className="h-48 flex items-center justify-center text-surface-500 text-sm">
                Select peers to populate chart
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 30, left: 10 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                    strokeOpacity={0.5}
                  />
                  <XAxis
                    dataKey="x"
                    type="number"
                    name="P/E"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                  >
                    <Label
                      value="P/E Ratio"
                      offset={-10}
                      position="insideBottom"
                      fill="#64748b"
                      fontSize={11}
                    />
                  </XAxis>
                  <YAxis
                    dataKey="y"
                    type="number"
                    name="Rev Growth %"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    tickFormatter={(v) => `${v.toFixed(0)}%`}
                  >
                    <Label
                      value="Rev Growth %"
                      angle={-90}
                      position="insideLeft"
                      fill="#64748b"
                      fontSize={11}
                    />
                  </YAxis>
                  <RechartsTooltip
                    cursor={{ strokeDasharray: "3 3", stroke: "#475569" }}
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f1f5f9",
                    }}
                    formatter={(value, name) => {
                      const v = Number(value);
                      return [
                        name === "x" ? `${v.toFixed(1)}x` : `${v.toFixed(1)}%`,
                        name === "x" ? "P/E" : "Rev Growth",
                      ];
                    }}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    labelFormatter={(_: any, payload: any) =>
                      payload?.[0]?.payload?.name ?? ""
                    }
                  />
                  <Scatter
                    data={scatterData1}
                    shape={<CustomScatterDot />}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Scatter: EV/EBITDA vs Net Margin */}
        <Card className="bg-surface-900 border-surface-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">EV/EBITDA vs Net Margin</CardTitle>
            <CardDescription className="text-surface-400 text-xs">
              Profitability-adjusted multiple scatter
            </CardDescription>
          </CardHeader>
          <CardContent>
            {scatterData2.length < 2 ? (
              <div className="h-48 flex items-center justify-center text-surface-500 text-sm">
                Select peers to populate chart
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 30, left: 10 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                    strokeOpacity={0.5}
                  />
                  <XAxis
                    dataKey="x"
                    type="number"
                    name="EV/EBITDA"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                  >
                    <Label
                      value="EV/EBITDA"
                      offset={-10}
                      position="insideBottom"
                      fill="#64748b"
                      fontSize={11}
                    />
                  </XAxis>
                  <YAxis
                    dataKey="y"
                    type="number"
                    name="Net Margin %"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    tickFormatter={(v) => `${v.toFixed(0)}%`}
                  >
                    <Label
                      value="Net Margin %"
                      angle={-90}
                      position="insideLeft"
                      fill="#64748b"
                      fontSize={11}
                    />
                  </YAxis>
                  <RechartsTooltip
                    cursor={{ strokeDasharray: "3 3", stroke: "#475569" }}
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f1f5f9",
                    }}
                    formatter={(value, name) => {
                      const v = Number(value);
                      return [
                        name === "x" ? `${v.toFixed(1)}x` : `${v.toFixed(1)}%`,
                        name === "x" ? "EV/EBITDA" : "Net Margin",
                      ];
                    }}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    labelFormatter={(_: any, payload: any) =>
                      payload?.[0]?.payload?.name ?? ""
                    }
                  />
                  <Scatter
                    data={scatterData2}
                    shape={<CustomScatterDot />}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Footer note */}
      <p className="text-surface-600 text-xs text-center pb-2">
        EV/EBITDA shown as proxy (P/E × 0.8). Net margin derived from EPS/Price × P/S. All data sourced from market data provider.
      </p>
    </div>
  );
}
