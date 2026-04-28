"use client";

import * as React from "react";
import {
  Landmark,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DataSourceBadge, FeedStatusCountdown } from "@/components/ui/data-source-badge";
import { RelatedResearch } from "@/components/dashboard/related-research";
import { BondWorkflowStrip } from "@/components/dashboard/bond-workflow-strip";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { useTreasuryYieldCurve } from "@/lib/hooks/use-treasury-data";
import { cn } from "@/lib/utils";

// ── Tooltip ──────────────────────────────────────────────────────────────────

function CurveTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-surface-400 mb-1.5 font-medium">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
          <span style={{ color: p.color }}>
            {p.name}: {typeof p.value === "number" ? (p.value * 100).toFixed(3) + "%" : "—"}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Spread Card ──────────────────────────────────────────────────────────────

function SpreadCard({
  label,
  valueBps,
  description,
}: {
  label: string;
  valueBps: number | null;
  description: string;
}) {
  if (valueBps === null) return null;

  const isInverted = valueBps < 0;
  const isFlat = Math.abs(valueBps) < 5;

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-surface-500 font-medium">{label}</span>
          {isInverted && (
            <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span
            className={cn(
              "text-xl font-mono font-bold",
              isInverted ? "text-red-400" : isFlat ? "text-surface-300" : "text-emerald-400"
            )}
          >
            {valueBps > 0 ? "+" : ""}{valueBps}
          </span>
          <span className="text-xs text-surface-600">bps</span>
        </div>
        <p className="text-2xs text-surface-600 mt-1">{description}</p>
        {isInverted && (
          <Badge variant="outline" className="mt-2 text-red-400 border-red-400/30 bg-red-400/5 text-2xs">
            Inverted
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}

// ── Change indicator ─────────────────────────────────────────────────────────

function ChangeIndicator({ changeBps }: { changeBps: number | null }) {
  if (changeBps === null) return <span className="text-surface-600">—</span>;

  const Icon = changeBps > 0 ? ArrowUpRight : changeBps < 0 ? ArrowDownRight : Minus;
  const color = changeBps > 0 ? "text-red-400" : changeBps < 0 ? "text-emerald-400" : "text-surface-500";

  return (
    <span className={cn("inline-flex items-center gap-0.5 font-mono text-xs", color)}>
      <Icon className="h-3 w-3" />
      {changeBps > 0 ? "+" : ""}{changeBps.toFixed(1)}
    </span>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function TreasuryMonitorPage() {
  const { data: envelope, isLoading, error } = useTreasuryYieldCurve();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-surface-100">Treasury Monitor</h1>
          <p className="text-sm text-surface-500 mt-1">Loading yield curve data...</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4 h-24 animate-pulse bg-surface-800/50" />
            </Card>
          ))}
        </div>
        <Card>
          <CardContent className="p-6 h-80 animate-pulse bg-surface-800/50" />
        </Card>
      </div>
    );
  }

  if (error || !envelope) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-bold text-surface-100">Treasury Monitor</h1>
        <Card>
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-3" />
            <p className="text-surface-300">Failed to load Treasury data</p>
            <p className="text-xs text-surface-600 mt-1">
              {error instanceof Error ? error.message : "Please try again later"}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data: curve, source, status } = envelope;
  const { points, slopes } = curve;

  // Build chart data
  const chartData = points.map((p) => ({
    label: p.label,
    current: p.yield,
    previous: p.previousYield,
  }));

  // Key rates for the summary row
  const keyRates = points.filter((p) =>
    ["2Y", "5Y", "10Y", "30Y"].includes(p.label)
  );

  return (
    <div className="space-y-6">
      <BondWorkflowStrip />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10 border border-brand-500/20">
              <Landmark size={18} className="text-brand-400" />
            </div>
            <div>
              <h1 className="text-2xl font-display font-bold text-surface-100">
                Treasury Monitor
              </h1>
              <p className="text-sm text-surface-500">
                U.S. Treasury Yield Curve · {curve.date}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <FeedStatusCountdown status={status} />
          <DataSourceBadge source={source} status={status} variant="inline" />
        </div>
      </div>

      <ConceptCard
        what="A snapshot of every actively-traded U.S. Treasury maturity — from 1-month bills to 30-year bonds — pulled live from FRED."
        why="The Treasury curve is the foundation everything else is priced off: corporate bonds, mortgages, the discount rate in DCF, the risk-free rate in CAPM. When this moves, everything moves."
        howToRead={
          <>
            The four big tiles up top are the most-watched maturities. The curve chart shows today vs. yesterday;
            the bottom table is the full term structure. Watch the 10Y–2Y spread badge on the curve page —
            inversions there have signaled every U.S. recession since 1955.
          </>
        }
        learnMoreSlug="yield-curve"
        defaultOpen={false}
      />

      {/* Key Rates Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {keyRates.map((rate) => (
          <Card key={rate.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-surface-500 font-medium">{rate.label} Treasury</span>
                <ChangeIndicator changeBps={rate.changeBps} />
              </div>
              <span className="text-2xl font-mono font-bold text-surface-100">
                {(rate.yield * 100).toFixed(3)}%
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Yield Curve Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Yield Curve</CardTitle>
          <CardDescription>
            Current vs. previous day
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#71717a", fontSize: 11 }}
                  axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  tickLine={false}
                  tickFormatter={(v) => (v * 100).toFixed(2) + "%"}
                  domain={["auto", "auto"]}
                />
                <RechartsTooltip content={<CurveTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: 11, color: "#a1a1aa" }}
                />
                <Line
                  type="monotone"
                  dataKey="current"
                  name="Current"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#6366f1", strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: "#6366f1", stroke: "#1e1b4b", strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="previous"
                  name="Previous"
                  stroke="#6366f1"
                  strokeWidth={1.5}
                  strokeDasharray="6 3"
                  strokeOpacity={0.35}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Slope Metrics */}
      <div>
        <h2 className="text-sm font-semibold text-surface-400 uppercase tracking-wider mb-3">
          Curve Spreads
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <SpreadCard label="2s10s" valueBps={slopes.spread2s10s} description="10Y − 2Y" />
          <SpreadCard label="3m10y" valueBps={slopes.spread3m10y} description="10Y − 3M" />
          <SpreadCard label="5s30s" valueBps={slopes.spread5s30s} description="30Y − 5Y" />
          <SpreadCard label="Butterfly" valueBps={slopes.butterfly2s10s30s} description="2×10Y − 2Y − 30Y" />
        </div>
      </div>

      {/* Full Rates Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">All Maturities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-800">
                  <th className="text-left py-2 px-3 text-xs font-medium text-surface-500">Maturity</th>
                  <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">Yield</th>
                  <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">Previous</th>
                  <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">Change (bps)</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.label} className="border-b border-surface-800/50 hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 font-medium text-surface-200">{p.label}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-surface-100">
                      {(p.yield * 100).toFixed(3)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-surface-500">
                      {p.previousYield !== null ? (p.previousYield * 100).toFixed(3) + "%" : "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <ChangeIndicator changeBps={p.changeBps} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Related research */}
      <RelatedResearch />

      {/* Source Attribution */}
      <DataSourceBadge source={source} status={status} variant="full" />
    </div>
  );
}
