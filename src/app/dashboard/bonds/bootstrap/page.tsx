"use client";

import * as React from "react";
import { Layers, Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { bootstrapSpotRates, spotRatesToDiscountFactors } from "@/lib/finance";
import type { BootstrapResult, ParYield, SpotRate } from "@/lib/finance";
import { cn, formatNumber } from "@/lib/utils";
import { useTreasuryYieldCurve } from "@/lib/hooks/use-treasury-data";
import { DataSourceBadge } from "@/components/ui/data-source-badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader2 } from "lucide-react";
import { BondWorkflowStrip } from "@/components/dashboard/bond-workflow-strip";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { InfoTip } from "@/components/ui/info-tip";

// ── Default par yields (Treasury-like) ────────────────────────────────────────

const DEFAULT_PAR_YIELDS: { maturity: number; parYield: number }[] = [
  { maturity: 0.5, parYield: 4.8 },
  { maturity: 1, parYield: 4.6 },
  { maturity: 1.5, parYield: 4.4 },
  { maturity: 2, parYield: 4.3 },
  { maturity: 3, parYield: 4.2 },
  { maturity: 5, parYield: 4.1 },
  { maturity: 7, parYield: 4.15 },
  { maturity: 10, parYield: 4.2 },
];

// ── Step explanation card ─────────────────────────────────────────────────────

function StepCard({ step, index }: { step: BootstrapResult["steps"][0]; index: number }) {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="border border-surface-800 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-surface-800/40 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-full bg-accent-600/20 flex items-center justify-center text-xs text-accent-400 font-bold shrink-0">
            {index + 1}
          </div>
          <div className="text-left">
            <span className="text-sm text-surface-200 font-medium">
              {step.maturity}Y
            </span>
            <span className="text-xs text-surface-500 ml-2">
              Par: {(step.parYield * 100).toFixed(3)}%
              {" → "}
              Spot: {(step.spotRate * 100).toFixed(4)}%
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge
            className="text-xs bg-surface-800 text-surface-400 border-surface-700"
          >
            DF: {step.discountFactor.toFixed(6)}
          </Badge>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-surface-600" />
          ) : (
            <ChevronDown className="h-4 w-4 text-surface-600" />
          )}
        </div>
      </button>
      {expanded && (
        <div className="px-4 pb-4 bg-surface-900/50 border-t border-surface-800">
          <p className="text-xs text-surface-400 mt-3 leading-relaxed font-mono whitespace-pre-wrap">
            {step.explanation}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Curve chart tooltip ───────────────────────────────────────────────────────

function CurveTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-surface-400 mb-1">{label}Y Maturity</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {(p.value * 100).toFixed(4)}%
        </p>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

type BootstrapMode = "manual" | "live";

export default function BootstrapPage() {
  const [mode, setMode] = React.useState<BootstrapMode>("manual");

  const [rows, setRows] = React.useState(
    DEFAULT_PAR_YIELDS.map((r) => ({ maturity: String(r.maturity), parYield: String(r.parYield) }))
  );
  const [result, setResult] = React.useState<BootstrapResult | null>(null);
  const [discountFactors, setDiscountFactors] = React.useState<{ maturity: number; discountFactor: number }[]>([]);
  const [error, setError] = React.useState("");

  // Live Treasury par curve. Only fetched when mode === "live" so the manual
  // tab stays purely client-side.
  const liveCurve = useTreasuryYieldCurve(undefined, { enabled: mode === "live" });

  // When in live mode, mirror the FRED par yields into `rows` whenever the
  // server returns fresh data. The user can still edit rows post-load.
  React.useEffect(() => {
    if (mode !== "live") return;
    const points = liveCurve.data?.data?.points;
    if (!points || points.length === 0) return;
    setRows(
      points.map((p) => ({
        maturity: String(p.maturityYears),
        parYield: (p.yield * 100).toFixed(3),
      }))
    );
  }, [mode, liveCurve.data]);

  const handleAddRow = () => {
    setRows((prev) => [...prev, { maturity: "", parYield: "" }]);
  };

  const handleRemoveRow = (idx: number) => {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRowChange = (
    idx: number,
    field: "maturity" | "parYield",
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r))
    );
  };

  const handleCalculate = () => {
    setError("");
    try {
      const parYields: ParYield[] = rows
        .map((r) => ({
          maturity: parseFloat(r.maturity),
          parYield: parseFloat(r.parYield) / 100,
        }))
        .filter((r) => !isNaN(r.maturity) && !isNaN(r.parYield) && r.maturity > 0 && r.parYield > 0)
        .sort((a, b) => a.maturity - b.maturity);

      if (parYields.length < 1) {
        setError("Enter at least one valid par yield.");
        return;
      }

      const bootstrapResult = bootstrapSpotRates(parYields, 2);
      setResult(bootstrapResult);

      const dfs = spotRatesToDiscountFactors(bootstrapResult.spotRates);
      setDiscountFactors(dfs);
    } catch (e: any) {
      setError(e?.message ?? "Bootstrapping error.");
    }
  };

  // Auto-bootstrap once the live curve has populated the rows.
  React.useEffect(() => {
    if (mode !== "live") return;
    const points = liveCurve.data?.data?.points;
    if (!points || points.length === 0) return;
    handleCalculate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, liveCurve.data]);

  // Chart data: merge par yields and spot rates by maturity
  const chartData = React.useMemo(() => {
    if (!result) return [];
    const spotMap = new Map(result.spotRates.map((s) => [s.maturity, s.spotRate]));

    const allMaturities = [
      ...new Set([
        ...rows
          .map((r) => parseFloat(r.maturity))
          .filter((m) => !isNaN(m)),
        ...result.spotRates.map((s) => s.maturity),
      ]),
    ].sort((a, b) => a - b);

    const parMap = new Map<number, number>(
      rows
        .map((r): [number, number] => [parseFloat(r.maturity), parseFloat(r.parYield) / 100])
        .filter(([m, p]) => !isNaN(m) && !isNaN(p))
    );

    return allMaturities.map((m) => ({
      maturity: m,
      "Par Yield": parMap.get(m),
      "Spot Rate": spotMap.get(m),
    }));
  }, [result, rows]);

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-xl mx-auto px-6 py-8 space-y-6">
        <BondWorkflowStrip />

        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Layers className="h-5 w-5 text-accent-400" />
            <h1 className="text-2xl font-bold text-surface-50">Spot Rate Bootstrapping</h1>
          </div>
          <p className="text-surface-500 text-sm">
            Derive zero-coupon (spot) rates from par yields using iterative bootstrapping.
          </p>
        </div>

        <ConceptCard
          what="Bootstrapping strips out spot rates one tenor at a time from the prices of coupon bonds. Spot rates are the 'pure' interest rates for single-cash-flow loans of each maturity."
          why="Coupon bonds are bundles of cash flows at different dates. To price any new bond cleanly, you need the discount rate for each individual date — that's the spot curve. The par yields you see quoted on the news are actually a derived view of those underlying spots."
          howToRead={
            <>
              Enter par yields on the left (or use the live Treasury toggle below the inputs), then watch the
              right-hand panel solve them out maturity-by-maturity. Each step shows the arithmetic — discount factor
              first, then spot rate. Spots are usually higher than par yields when the curve is upward-sloping.
            </>
          }
          learnMoreSlug="bootstrapping"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input Panel */}
          <div className="lg:col-span-1 space-y-3">
            {/* Mode toggle */}
            <Tabs value={mode} onValueChange={(v) => setMode(v as BootstrapMode)}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="manual">Manual entry</TabsTrigger>
                <TabsTrigger value="live">Live Treasury</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Live data status banner */}
            {mode === "live" && (
              <div className="rounded-lg border border-brand-500/20 bg-brand-500/[0.04] p-3 space-y-2">
                {liveCurve.isLoading ? (
                  <div className="flex items-center gap-2 text-xs text-surface-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Pulling live FRED par yields…
                  </div>
                ) : liveCurve.data ? (
                  <>
                    <p className="text-xs text-surface-300 leading-relaxed">
                      Par yields below are pre-filled from FRED's Constant Maturity Treasury series.
                      You can still edit any row before bootstrapping.
                    </p>
                    <DataSourceBadge
                      source={liveCurve.data.source}
                      status={liveCurve.data.status}
                      variant="inline"
                    />
                  </>
                ) : liveCurve.error ? (
                  <p className="text-xs text-red-400">
                    Couldn't load live curve. Switch back to Manual entry.
                  </p>
                ) : null}
              </div>
            )}

            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-surface-200 flex items-center justify-between">
                  <span>Par Yield Inputs</span>
                  <button
                    onClick={handleAddRow}
                    className="flex items-center gap-1 text-xs text-accent-400 hover:text-accent-300 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Row
                  </button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="grid grid-cols-2 gap-2 mb-1">
                  <span className="text-xs text-surface-500 flex items-center gap-1">
                    Maturity (yrs)
                    <InfoTip>Time until the bond pays back face value. 0.5 = 6 months, 10 = 10 years.</InfoTip>
                  </span>
                  <span className="text-xs text-surface-500 flex items-center gap-1">
                    Par Yield (%)
                    <InfoTip learnMoreSlug="par-yield">
                      The coupon rate that would price a fresh bond exactly at par. Treasury "yield curve" charts show these.
                    </InfoTip>
                  </span>
                </div>
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {rows.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <Input
                        value={row.maturity}
                        onChange={(e) => handleRowChange(idx, "maturity", e.target.value)}
                        type="number"
                        step="0.5"
                        min="0.5"
                        placeholder="2.0"
                        className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs"
                      />
                      <Input
                        value={row.parYield}
                        onChange={(e) => handleRowChange(idx, "parYield", e.target.value)}
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="4.20"
                        className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs"
                      />
                      <button
                        onClick={() => handleRemoveRow(idx)}
                        disabled={rows.length <= 1}
                        className="text-surface-600 hover:text-red-400 transition-colors disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {error && <p className="text-red-400 text-xs">{error}</p>}

                <Button
                  onClick={handleCalculate}
                  className="w-full bg-accent-600 hover:bg-accent-700 text-white gap-2 mt-3"
                >
                  <Layers className="h-4 w-4" />
                  Bootstrap
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2 space-y-6">
            {result ? (
              <>
                {/* Spot vs Par Curve */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-surface-200">Spot vs Par Curve</CardTitle>
                    <CardDescription className="text-surface-500 text-xs">
                      Bootstrapped spot rates typically differ from par yields, especially for longer maturities.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={260}>
                      <LineChart data={chartData} margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis
                          dataKey="maturity"
                          tickFormatter={(v) => `${v}Y`}
                          tick={{ fill: "#94a3b8", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={(v) => `${(v * 100).toFixed(2)}%`}
                          tick={{ fill: "#94a3b8", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          width={64}
                        />
                        <RechartsTooltip content={<CurveTooltip />} />
                        <Legend
                          wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                          formatter={(v) => <span style={{ color: "#94a3b8" }}>{v}</span>}
                        />
                        <Line
                          type="monotone"
                          dataKey="Par Yield"
                          stroke="#94a3b8"
                          strokeWidth={2}
                          strokeDasharray="5 3"
                          dot={{ r: 3, fill: "#94a3b8" }}
                          connectNulls
                        />
                        <Line
                          type="monotone"
                          dataKey="Spot Rate"
                          stroke="#6366f1"
                          strokeWidth={2}
                          dot={{ r: 3, fill: "#6366f1" }}
                          connectNulls
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Results Table */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-surface-200">Bootstrapped Results</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-surface-800">
                            {["Maturity", "Par Yield", "Spot Rate", "Discount Factor"].map((h) => (
                              <th
                                key={h}
                                className="px-4 py-2.5 text-xs font-medium text-surface-500 text-right first:text-left"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {result.steps.map((step, idx) => {
                            const df = discountFactors.find(
                              (d) => Math.abs(d.maturity - step.maturity) < 1e-6
                            );
                            return (
                              <tr
                                key={step.maturity}
                                className="border-b border-surface-800/60 hover:bg-surface-800/30 transition-colors"
                              >
                                <td className="px-4 py-2.5 text-surface-300 font-mono text-xs font-medium">
                                  {step.maturity}Y
                                </td>
                                <td className="px-4 py-2.5 text-right text-surface-400 font-mono text-xs">
                                  {(step.parYield * 100).toFixed(3)}%
                                </td>
                                <td className="px-4 py-2.5 text-right text-accent-300 font-mono text-xs font-semibold">
                                  {(step.spotRate * 100).toFixed(4)}%
                                </td>
                                <td className="px-4 py-2.5 text-right text-surface-400 font-mono text-xs">
                                  {(df?.discountFactor ?? step.discountFactor).toFixed(6)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Step-by-step explanations */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-surface-200">Step-by-Step Derivation</CardTitle>
                    <CardDescription className="text-surface-500 text-xs">
                      Click each step to see the bootstrapping calculation details.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {result.steps.map((step, idx) => (
                      <StepCard key={step.maturity} step={step} index={idx} />
                    ))}
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="bg-surface-900 border-surface-800 border-dashed">
                <CardContent className="flex items-center justify-center py-24">
                  <div className="text-center">
                    <Layers className="h-10 w-10 text-surface-700 mx-auto mb-3" />
                    <p className="text-surface-500 text-sm">Enter par yields and click Bootstrap</p>
                    <p className="text-surface-600 text-xs mt-1">
                      Default data preloaded — click Bootstrap to run immediately
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
