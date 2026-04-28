"use client";

import * as React from "react";
import { GitBranch, Plus, Trash2, ArrowRight } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { forwardRateCurve, multiPeriodForwardRates } from "@/lib/finance";
import type { SpotRate, ForwardRate } from "@/lib/finance";
import { cn, formatNumber } from "@/lib/utils";
import { BondWorkflowStrip } from "@/components/dashboard/bond-workflow-strip";
import { ConceptCard } from "@/components/dashboard/concept-card";

// ── Default spot rates ────────────────────────────────────────────────────────

const DEFAULT_SPOT_RATES: { maturity: string; spotRate: string }[] = [
  { maturity: "0.5", spotRate: "4.82" },
  { maturity: "1", spotRate: "4.65" },
  { maturity: "1.5", spotRate: "4.48" },
  { maturity: "2", spotRate: "4.35" },
  { maturity: "3", spotRate: "4.22" },
  { maturity: "5", spotRate: "4.12" },
  { maturity: "7", spotRate: "4.18" },
  { maturity: "10", spotRate: "4.25" },
];

// ── Tooltip ───────────────────────────────────────────────────────────────────

function RateTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-surface-400 mb-1">{label}Y</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {(p.value * 100).toFixed(4)}%
        </p>
      ))}
    </div>
  );
}

// ── Arbitrage Equivalence Demo ────────────────────────────────────────────────

function ArbitrageDemo({
  spotRates,
  forwardRates,
}: {
  spotRates: SpotRate[];
  forwardRates: ForwardRate[];
}) {
  const [t1Idx, setT1Idx] = React.useState("0");
  const [t2Idx, setT2Idx] = React.useState("1");

  if (spotRates.length < 2) return null;

  const t1 = spotRates[parseInt(t1Idx)];
  const t2 = spotRates[parseInt(t2Idx)];

  if (!t1 || !t2 || t2.maturity <= t1.maturity) return null;

  // Path 1: Invest at spot rate for t2 years → (1 + s_t2)^t2
  const path1 = Math.pow(1 + t2.spotRate, t2.maturity);

  // Path 2: Invest at spot rate for t1 years, then roll at the implied forward
  const matchingForward = forwardRates.find(
    (f) =>
      Math.abs(f.startMaturity - t1.maturity) < 1e-6 &&
      Math.abs(f.endMaturity - t2.maturity) < 1e-6
  );
  const fwdRate = matchingForward?.forwardRate ?? null;
  const path2 =
    fwdRate !== null
      ? Math.pow(1 + t1.spotRate, t1.maturity) *
        Math.pow(1 + fwdRate, t2.maturity - t1.maturity)
      : null;

  const arePaths = path2 !== null;

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200">Arbitrage Equivalence</CardTitle>
        <CardDescription className="text-surface-500 text-xs">
          No-arbitrage: investing at the long spot rate must equal investing at the short spot rate
          then rolling at the implied forward rate.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-surface-500 mb-1.5 block">Start Maturity (T₁)</label>
            <Select value={t1Idx} onValueChange={setT1Idx}>
              <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-surface-800 border-surface-700">
                {spotRates.slice(0, -1).map((s, i) => (
                  <SelectItem
                    key={i}
                    value={String(i)}
                    className="text-surface-200 focus:bg-surface-700 text-xs"
                  >
                    {s.maturity}Y ({(s.spotRate * 100).toFixed(3)}%)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-surface-500 mb-1.5 block">End Maturity (T₂)</label>
            <Select value={t2Idx} onValueChange={setT2Idx}>
              <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-surface-800 border-surface-700">
                {spotRates.slice(1).map((s, i) => (
                  <SelectItem
                    key={i + 1}
                    value={String(i + 1)}
                    className="text-surface-200 focus:bg-surface-700 text-xs"
                  >
                    {s.maturity}Y ({(s.spotRate * 100).toFixed(3)}%)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Path 1 */}
          <div className="bg-surface-800/50 rounded-lg p-4 border border-surface-700">
            <p className="text-xs text-surface-500 mb-2">Path 1: Invest at spot for {t2.maturity}Y</p>
            <div className="text-center my-3">
              <span className="text-lg font-mono font-bold text-emerald-400">
                $1.00 → ${path1.toFixed(6)}
              </span>
            </div>
            <p className="text-xs text-surface-600 text-center">
              (1 + {(t2.spotRate * 100).toFixed(3)}%)^{t2.maturity}
            </p>
          </div>

          {/* Path 2 */}
          <div className="bg-surface-800/50 rounded-lg p-4 border border-surface-700">
            <p className="text-xs text-surface-500 mb-2">
              Path 2: {t1.maturity}Y spot → f({t1.maturity}Y,{t2.maturity}Y) forward
            </p>
            {fwdRate !== null && path2 !== null ? (
              <>
                <div className="text-center my-3">
                  <span className="text-lg font-mono font-bold text-blue-400">
                    $1.00 → ${path2.toFixed(6)}
                  </span>
                </div>
                <p className="text-xs text-surface-600 text-center">
                  Forward rate: {(fwdRate * 100).toFixed(4)}%
                </p>
              </>
            ) : (
              <p className="text-xs text-surface-500 text-center mt-6">
                No matching forward rate for this pair
              </p>
            )}
          </div>
        </div>

        {arePaths && path2 !== null && (
          <div
            className={cn(
              "rounded-lg px-4 py-3 text-xs font-medium text-center",
              Math.abs(path1 - path2) < 1e-8
                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
            )}
          >
            {Math.abs(path1 - path2) < 1e-8
              ? "No arbitrage — both paths yield identical returns"
              : `Difference: ${Math.abs(path1 - path2).toExponential(4)} (rounding)`}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ForwardRatesPage() {
  const [rows, setRows] = React.useState(DEFAULT_SPOT_RATES);
  const [onePeriodFwds, setOnePeriodFwds] = React.useState<ForwardRate[]>([]);
  const [multiPeriodFwds, setMultiPeriodFwds] = React.useState<ForwardRate[]>([]);
  const [spotRates, setSpotRates] = React.useState<SpotRate[]>([]);
  const [startMaturity, setStartMaturity] = React.useState("0");
  const [error, setError] = React.useState("");

  const handleAddRow = () => {
    setRows((prev) => [...prev, { maturity: "", spotRate: "" }]);
  };

  const handleRemoveRow = (idx: number) => {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRowChange = (
    idx: number,
    field: "maturity" | "spotRate",
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r))
    );
  };

  const handleCalculate = () => {
    setError("");
    try {
      const spots: SpotRate[] = rows
        .map((r) => ({
          maturity: parseFloat(r.maturity),
          spotRate: parseFloat(r.spotRate) / 100,
        }))
        .filter((r) => !isNaN(r.maturity) && !isNaN(r.spotRate) && r.maturity > 0)
        .sort((a, b) => a.maturity - b.maturity);

      if (spots.length < 2) {
        setError("Enter at least two valid spot rates.");
        return;
      }

      setSpotRates(spots);

      const onePeriod = forwardRateCurve(spots);
      setOnePeriodFwds(onePeriod);

      const startM = parseFloat(startMaturity);
      const multi = multiPeriodForwardRates(spots, isNaN(startM) ? 0 : startM);
      setMultiPeriodFwds(multi);
    } catch (e: any) {
      setError(e?.message ?? "Calculation error.");
    }
  };

  // Chart data
  const chartData = React.useMemo(() => {
    const spotMap = new Map(spotRates.map((s) => [s.maturity, s.spotRate]));
    const fwdMap = new Map(
      onePeriodFwds.map((f) => [f.endMaturity, f.forwardRate])
    );
    const allMats = [...new Set([...spotRates.map((s) => s.maturity), ...onePeriodFwds.map((f) => f.endMaturity)])].sort((a, b) => a - b);
    return allMats.map((m) => ({
      maturity: m,
      "Spot Rate": spotMap.get(m),
      "Forward Rate": fwdMap.get(m),
    }));
  }, [spotRates, onePeriodFwds]);

  const hasResults = onePeriodFwds.length > 0;

  const startMaturities = [0, ...spotRates.slice(0, -1).map((s) => s.maturity)];

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-xl mx-auto px-6 py-8 space-y-6">
        <BondWorkflowStrip />

        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <GitBranch className="h-5 w-5 text-accent-400" />
            <h1 className="text-2xl font-bold text-surface-50">Forward Rate Calculator</h1>
          </div>
          <p className="text-surface-500 text-sm">
            Derive implied forward rates from the spot rate curve using no-arbitrage pricing.
          </p>
        </div>

        <ConceptCard
          what="A forward rate is the interest rate set today for a loan that starts at some future date. It's not a forecast — it's a no-arbitrage consequence of today's spot curve."
          why="If today's 1y spot is 4% and 2y spot is 5%, then the implied 1y-from-now 1y rate has to be ~6% — otherwise you could lock in a free profit by combining bonds. Forward rates are what governs FX-hedged returns, the futures market, and bank funding."
          howToRead={
            <>
              The chart overlays your spot curve with the implied one-period forwards. When the spot curve is
              steep, forwards run above spots. The arbitrage panel shows the no-arbitrage identity numerically:
              two paths to the same future date must give the same return.
            </>
          }
          learnMoreSlug="forward-rate"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input Panel */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-surface-200 flex items-center justify-between">
                  <span>Spot Rate Inputs</span>
                  <button
                    onClick={handleAddRow}
                    className="flex items-center gap-1 text-xs text-accent-400 hover:text-accent-300 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="grid grid-cols-2 gap-2 mb-1">
                  <span className="text-xs text-surface-500">Maturity (yrs)</span>
                  <span className="text-xs text-surface-500">Spot Rate (%)</span>
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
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
                        value={row.spotRate}
                        onChange={(e) => handleRowChange(idx, "spotRate", e.target.value)}
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="4.25"
                        className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs"
                      />
                      <button
                        onClick={() => handleRemoveRow(idx)}
                        disabled={rows.length <= 2}
                        className="text-surface-600 hover:text-red-400 transition-colors disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-3">
                  <label className="text-xs text-surface-500 mb-1.5 block">Multi-Period Start (T₁)</label>
                  <Input
                    value={startMaturity}
                    onChange={(e) => setStartMaturity(e.target.value)}
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="0"
                    className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-xs"
                  />
                  <p className="text-xs text-surface-600 mt-1">
                    Compute f(T₁, Tₙ) for all Tₙ &gt; T₁. Use 0 for spot rates.
                  </p>
                </div>

                {error && <p className="text-red-400 text-xs mt-1">{error}</p>}

                <Button
                  onClick={handleCalculate}
                  className="w-full bg-accent-600 hover:bg-accent-700 text-white gap-2 mt-3"
                >
                  <GitBranch className="h-4 w-4" />
                  Calculate
                </Button>
              </CardContent>
            </Card>

            {/* Economic meaning card */}
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-surface-300">Forward Rate Interpretation</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-surface-500 space-y-2 leading-relaxed">
                <p>
                  The forward rate f(T₁, T₂) is the interest rate agreed today for a loan starting at
                  T₁ and maturing at T₂, implied by the current spot curve.
                </p>
                <p>
                  No-arbitrage requires: (1+s₂)^T₂ = (1+s₁)^T₁ × (1+f)^(T₂−T₁)
                </p>
                <p>
                  An upward-sloping spot curve implies forward rates above current spot rates —
                  the market expects rates to rise.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2 space-y-6">
            {hasResults ? (
              <>
                {/* Spot + Forward Curve Chart */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-surface-200">Spot & Forward Curves</CardTitle>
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
                        <RechartsTooltip content={<RateTooltip />} />
                        <Legend
                          wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                          formatter={(v) => <span style={{ color: "#94a3b8" }}>{v}</span>}
                        />
                        <Line
                          type="monotone"
                          dataKey="Spot Rate"
                          stroke="#6366f1"
                          strokeWidth={2}
                          dot={{ r: 3, fill: "#6366f1" }}
                          connectNulls
                        />
                        <Line
                          type="monotone"
                          dataKey="Forward Rate"
                          stroke="#f59e0b"
                          strokeWidth={2}
                          strokeDasharray="5 3"
                          dot={{ r: 3, fill: "#f59e0b" }}
                          connectNulls
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* One-period Forward Rate Table */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-surface-200">One-Period Forward Rates</CardTitle>
                    <CardDescription className="text-surface-500 text-xs">
                      f(T₁, T₂) for consecutive tenors on the spot curve.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-surface-800">
                          {["Start (T₁)", "End (T₂)", "Forward Rate", "Fwd Discount Factor"].map(
                            (h) => (
                              <th
                                key={h}
                                className="px-4 py-2.5 text-xs font-medium text-surface-500 text-right first:text-left"
                              >
                                {h}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {onePeriodFwds.map((f, i) => (
                          <tr
                            key={i}
                            className="border-b border-surface-800/60 hover:bg-surface-800/30 transition-colors"
                          >
                            <td className="px-4 py-2.5 text-surface-400 font-mono text-xs">
                              {f.startMaturity}Y
                            </td>
                            <td className="px-4 py-2.5 text-right text-surface-400 font-mono text-xs">
                              {f.endMaturity}Y
                            </td>
                            <td className="px-4 py-2.5 text-right text-amber-300 font-mono text-xs font-semibold">
                              {(f.forwardRate * 100).toFixed(4)}%
                            </td>
                            <td className="px-4 py-2.5 text-right text-surface-500 font-mono text-xs">
                              {f.forwardDiscountFactor.toFixed(6)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Multi-Period Forward Rate Table */}
                {multiPeriodFwds.length > 0 && (
                  <Card className="bg-surface-900 border-surface-800">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base text-surface-200">
                        Multi-Period Forward Rates (from {startMaturity}Y)
                      </CardTitle>
                      <CardDescription className="text-surface-500 text-xs">
                        f({startMaturity}Y, Tₙ) for all Tₙ &gt; {startMaturity}Y.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-surface-800">
                            {["Start", "End", "Forward Rate", "Fwd Discount Factor"].map((h) => (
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
                          {multiPeriodFwds.map((f, i) => (
                            <tr
                              key={i}
                              className="border-b border-surface-800/60 hover:bg-surface-800/30 transition-colors"
                            >
                              <td className="px-4 py-2.5 text-surface-400 font-mono text-xs">
                                {f.startMaturity}Y
                              </td>
                              <td className="px-4 py-2.5 text-right text-surface-400 font-mono text-xs">
                                {f.endMaturity}Y
                              </td>
                              <td className="px-4 py-2.5 text-right text-blue-300 font-mono text-xs font-semibold">
                                {(f.forwardRate * 100).toFixed(4)}%
                              </td>
                              <td className="px-4 py-2.5 text-right text-surface-500 font-mono text-xs">
                                {f.forwardDiscountFactor.toFixed(6)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Arbitrage Demo */}
                <ArbitrageDemo spotRates={spotRates} forwardRates={onePeriodFwds} />
              </>
            ) : (
              <Card className="bg-surface-900 border-surface-800 border-dashed">
                <CardContent className="flex items-center justify-center py-24">
                  <div className="text-center">
                    <GitBranch className="h-10 w-10 text-surface-700 mx-auto mb-3" />
                    <p className="text-surface-500 text-sm">Enter spot rates and click Calculate</p>
                    <p className="text-surface-600 text-xs mt-1">
                      Default spot rates preloaded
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
