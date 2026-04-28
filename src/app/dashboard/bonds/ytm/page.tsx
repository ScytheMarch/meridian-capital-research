"use client";

import * as React from "react";
import { Search, CheckCircle, XCircle, RefreshCw } from "lucide-react";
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
import { solveYTMBisection, solveYTMNewtonRaphson, solveYTMBrent, priceBond } from "@/lib/finance";
import type { YTMResult, YTMInput, CompoundingFrequency } from "@/lib/finance";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import { BondWorkflowStrip } from "@/components/dashboard/bond-workflow-strip";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { InfoTip } from "@/components/ui/info-tip";
import { useBondState, bondHref, type SharedBond, type BondFrequency } from "@/lib/hooks/use-bond-state";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

// ── Constants ─────────────────────────────────────────────────────────────────

const FREQUENCY_OPTIONS: { label: string; value: CompoundingFrequency }[] = [
  { label: "Annual", value: 1 },
  { label: "Semi-Annual", value: 2 },
  { label: "Quarterly", value: 4 },
];

const METHOD_COLORS: Record<string, string> = {
  Bisection: "#6366f1",
  "Newton-Raphson": "#22c55e",
  Brent: "#f59e0b",
};

// ── Convergence chart tooltip ─────────────────────────────────────────────────

function ConvergenceTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-surface-400 mb-1">Iteration {label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {(p.value * 100).toFixed(4)}%
        </p>
      ))}
    </div>
  );
}

// ── Method Result Card ────────────────────────────────────────────────────────

interface MethodCardProps {
  name: string;
  result: YTMResult;
  color: string;
}

function MethodCard({ name, result, color }: MethodCardProps) {
  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
            <span className="text-sm font-semibold text-surface-200">{name}</span>
          </div>
          {result.converged ? (
            <div className="flex items-center gap-1 text-emerald-400 text-xs">
              <CheckCircle className="h-3.5 w-3.5" />
              Converged
            </div>
          ) : (
            <div className="flex items-center gap-1 text-red-400 text-xs">
              <XCircle className="h-3.5 w-3.5" />
              Failed
            </div>
          )}
        </div>
        <div className="text-2xl font-bold font-mono text-accent-300 mb-3">
          {(result.ytm * 100).toFixed(6)}%
        </div>
        <Separator className="bg-surface-800 mb-3" />
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-surface-500 mb-0.5">Iterations</p>
            <p className="text-surface-200 font-mono font-semibold">{result.iterations}</p>
          </div>
          <div>
            <p className="text-surface-500 mb-0.5">Final Error</p>
            <p className="text-surface-200 font-mono font-semibold">
              {result.finalError.toExponential(3)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function YTMSolverPage() {
  // Suspense boundary so useSearchParams (via useBondState) doesn't bail
  // out the page from static prerendering.
  return (
    <React.Suspense fallback={null}>
      <YTMSolverPageInner />
    </React.Suspense>
  );
}

function YTMSolverPageInner() {
  const { bond, setBond } = useBondState();

  // Inputs hydrate from the shared bond. Market price defaults to 950 if no
  // marketPrice yet — the Pricer fills this in once a calculation has run.
  const [marketPrice, setMarketPrice] = React.useState(() =>
    bond.marketPrice !== undefined ? bond.marketPrice.toString() : "950"
  );
  const [couponRate, setCouponRate] = React.useState(() =>
    (bond.couponRate * 100).toString()
  );
  const [faceValue, setFaceValue] = React.useState(() => bond.faceValue.toString());
  const [maturity, setMaturity] = React.useState(() => bond.maturityYears.toString());
  const [frequency, setFrequency] = React.useState<CompoundingFrequency>(bond.frequency);

  // Method selection
  const [useBisection, setUseBisection] = React.useState(true);
  const [useNewton, setUseNewton] = React.useState(true);
  const [useBrent, setUseBrent] = React.useState(true);

  // Results
  const [results, setResults] = React.useState<Record<string, YTMResult>>({});
  const [repricedPrice, setRepricedPrice] = React.useState<number | null>(null);
  const [error, setError] = React.useState("");

  // Convergence chart data
  const convergenceData = React.useMemo(() => {
    const allMethods = Object.values(results);
    if (allMethods.length === 0) return [];

    const maxIter = Math.max(...allMethods.map((r) => r.convergenceData.length));
    const rows: Record<string, number | undefined>[] = [];

    for (let i = 0; i < maxIter; i++) {
      const row: Record<string, number | undefined> = { iteration: i + 1 };
      for (const [name, res] of Object.entries(results)) {
        if (i < res.convergenceData.length) {
          row[name] = res.convergenceData[i][1]; // ytm estimate
        }
      }
      rows.push(row);
    }
    return rows;
  }, [results]);

  const handleCalculate = () => {
    setError("");
    try {
      const price = parseFloat(marketPrice);
      const cr = parseFloat(couponRate) / 100;
      const fv = parseFloat(faceValue);
      const mat = parseFloat(maturity);

      if (isNaN(price) || isNaN(cr) || isNaN(fv) || isNaN(mat)) {
        setError("All fields must be valid numbers.");
        return;
      }
      if (price <= 0) { setError("Market price must be positive."); return; }
      if (fv <= 0) { setError("Face value must be positive."); return; }
      if (mat <= 0) { setError("Maturity must be positive."); return; }

      const periods = Math.round(mat * frequency);
      const input: YTMInput = { price, couponRate: cr, faceValue: fv, frequency, periods };

      const newResults: Record<string, YTMResult> = {};

      if (useBisection) {
        newResults["Bisection"] = solveYTMBisection(input);
      }
      if (useNewton) {
        newResults["Newton-Raphson"] = solveYTMNewtonRaphson(input);
      }
      if (useBrent) {
        newResults["Brent"] = solveYTMBrent(input);
      }

      if (Object.keys(newResults).length === 0) {
        setError("Select at least one method.");
        return;
      }

      setResults(newResults);

      // Repricing verification using the first converged method
      const firstConverged = Object.values(newResults).find((r) => r.converged);
      if (firstConverged) {
        const repriced = priceBond({
          couponRate: cr,
          faceValue: fv,
          frequency,
          periods,
          ytm: firstConverged.ytm,
        });
        setRepricedPrice(repriced.dirtyPrice);

        // Carry the solved bond forward.
        setBond({
          couponRate: cr,
          faceValue: fv,
          maturityYears: mat,
          frequency: frequency as BondFrequency,
          ytm: firstConverged.ytm,
          marketPrice: price,
        });
      }
    } catch (e: any) {
      setError(e?.message ?? "Calculation error.");
    }
  };

  const hasResults = Object.keys(results).length > 0;

  // Snapshot for Send-to links (uses solved YTM if available).
  const ytmSnapshot: SharedBond = React.useMemo(() => {
    const cr = parseFloat(couponRate) / 100;
    const fv = parseFloat(faceValue);
    const mat = parseFloat(maturity);
    const price = parseFloat(marketPrice);
    const firstConverged = Object.values(results).find((r) => r.converged);
    return {
      couponRate: !isNaN(cr) ? cr : bond.couponRate,
      faceValue: !isNaN(fv) ? fv : bond.faceValue,
      maturityYears: !isNaN(mat) ? mat : bond.maturityYears,
      frequency: frequency as BondFrequency,
      ytm: firstConverged?.ytm,
      marketPrice: !isNaN(price) ? price : undefined,
    };
  }, [couponRate, faceValue, maturity, marketPrice, frequency, results, bond]);

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-xl mx-auto px-6 py-8 space-y-6">
        <BondWorkflowStrip />

        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Search className="h-5 w-5 text-accent-400" />
            <h1 className="text-2xl font-bold text-surface-50">Yield to Maturity Solver</h1>
          </div>
          <p className="text-surface-500 text-sm">
            Solve for YTM using three root-finding algorithms and compare convergence speed.
          </p>
        </div>

        <ConceptCard
          what="Yield to maturity is the constant discount rate that makes a bond's projected cash flows sum to its market price — its internal rate of return."
          why="It's the single number that lets you compare bonds with different coupons and maturities on a like-for-like basis. Quoting prices is industry standard, but YTM is what investors actually compare."
          howToRead={
            <>
              Enter the bond's terms <em>and</em> its market price. Click <em>Solve YTM</em>. Each method iterates
              from a starting guess to the exact yield; the convergence chart shows how fast each one homes in.
              Faster convergence (fewer iterations) is better.
            </>
          }
          learnMoreSlug="yield-to-maturity"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input Panel */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-surface-200">Bond Parameters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  {
                    label: "Market Price ($)",
                    value: marketPrice,
                    set: setMarketPrice,
                    step: "1",
                    min: "1",
                    slug: "dirty-price",
                    tip: "The dollar price you actually pay to buy the bond, including accrued interest. The solver finds the YTM that makes the cash-flow PVs equal this number.",
                  },
                  {
                    label: "Coupon Rate (%)",
                    value: couponRate,
                    set: setCouponRate,
                    step: "0.1",
                    min: "0",
                    slug: "coupon-rate",
                    tip: "The fixed annual interest rate the bond pays on its face value.",
                  },
                  {
                    label: "Face Value ($)",
                    value: faceValue,
                    set: setFaceValue,
                    step: "100",
                    min: "1",
                    slug: "face-value",
                    tip: "The dollar amount the issuer repays at maturity. Typically $1,000.",
                  },
                  {
                    label: "Maturity (years)",
                    value: maturity,
                    set: setMaturity,
                    step: "1",
                    min: "0.5",
                    slug: "maturity",
                    tip: "Years until the bond's face value is repaid.",
                  },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="text-xs text-surface-500 mb-1.5 flex items-center gap-1">
                      {field.label}
                      <InfoTip learnMoreSlug={field.slug}>{field.tip}</InfoTip>
                    </label>
                    <Input
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      type="number"
                      step={field.step}
                      min={field.min}
                      className="bg-surface-800 border-surface-700 text-surface-100"
                    />
                  </div>
                ))}
                <div>
                  <label className="text-xs text-surface-500 mb-1.5 flex items-center gap-1">
                    Payment Frequency
                    <InfoTip learnMoreSlug="coupon-frequency">
                      How often the coupon is paid each year. U.S. Treasuries pay semi-annually.
                    </InfoTip>
                  </label>
                  <Select
                    value={String(frequency)}
                    onValueChange={(v) => setFrequency(Number(v) as CompoundingFrequency)}
                  >
                    <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface-800 border-surface-700">
                      {FREQUENCY_OPTIONS.map((o) => (
                        <SelectItem
                          key={o.value}
                          value={String(o.value)}
                          className="text-surface-200 focus:bg-surface-700"
                        >
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator className="bg-surface-800" />

                {/* Method selection */}
                <div>
                  <label className="text-xs text-surface-500 mb-2 block">Methods to Run</label>
                  <div className="space-y-2">
                    {[
                      { label: "Bisection", state: useBisection, set: setUseBisection, color: METHOD_COLORS.Bisection },
                      { label: "Newton-Raphson", state: useNewton, set: setUseNewton, color: METHOD_COLORS["Newton-Raphson"] },
                      { label: "Brent", state: useBrent, set: setUseBrent, color: METHOD_COLORS.Brent },
                    ].map((m) => (
                      <label
                        key={m.label}
                        className="flex items-center gap-2.5 cursor-pointer group"
                      >
                        <div
                          onClick={() => m.set(!m.state)}
                          className={cn(
                            "w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer",
                            m.state
                              ? "border-transparent"
                              : "border-surface-600 bg-surface-800"
                          )}
                          style={m.state ? { background: m.color } : {}}
                        >
                          {m.state && (
                            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <span className="text-sm text-surface-300 group-hover:text-surface-100 transition-colors">
                          {m.label}
                        </span>
                        <div className="w-3 h-1 rounded-full ml-auto" style={{ background: m.color }} />
                      </label>
                    ))}
                  </div>
                </div>

                {error && <p className="text-red-400 text-xs">{error}</p>}

                <Button
                  onClick={handleCalculate}
                  className="w-full bg-accent-600 hover:bg-accent-700 text-white gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Solve YTM
                </Button>
              </CardContent>
            </Card>

            {/* Repricing verification */}
            {repricedPrice !== null && (
              <Card className="bg-surface-900 border-surface-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base text-surface-200">Repricing Verification</CardTitle>
                  <CardDescription className="text-surface-500 text-xs">
                    Bond repriced at the solved YTM should match the market price.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-surface-500">Market Price</span>
                    <span className="text-sm font-mono text-surface-200">{formatCurrency(parseFloat(marketPrice))}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-surface-500">Repriced</span>
                    <span className="text-sm font-mono text-surface-200">{formatCurrency(repricedPrice)}</span>
                  </div>
                  <Separator className="bg-surface-800" />
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-surface-500">Error</span>
                    <span
                      className={cn(
                        "text-sm font-mono font-semibold",
                        Math.abs(repricedPrice - parseFloat(marketPrice)) < 0.01
                          ? "text-emerald-400"
                          : "text-yellow-400"
                      )}
                    >
                      {formatCurrency(Math.abs(repricedPrice - parseFloat(marketPrice)))}
                    </span>
                  </div>
                  {Math.abs(repricedPrice - parseFloat(marketPrice)) < 0.01 && (
                    <div className="flex items-center gap-1.5 text-emerald-400 text-xs mt-1">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Verified — error &lt; $0.01
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2 space-y-6">
            {hasResults ? (
              <>
                {/* Method Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {Object.entries(results).map(([name, res]) => (
                    <MethodCard
                      key={name}
                      name={name}
                      result={res}
                      color={METHOD_COLORS[name] ?? "#6366f1"}
                    />
                  ))}
                </div>

                {/* Comparison Table */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base text-surface-200">Method Comparison</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-surface-800">
                          {["Method", "YTM", "Iterations", "Error", "Converged"].map((h) => (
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
                        {Object.entries(results).map(([name, res]) => (
                          <tr key={name} className="border-b border-surface-800/60 hover:bg-surface-800/30">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-2 h-2 rounded-full"
                                  style={{ background: METHOD_COLORS[name] }}
                                />
                                <span className="text-surface-200 text-xs font-medium">{name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right text-accent-300 font-mono text-xs font-semibold">
                              {(res.ytm * 100).toFixed(6)}%
                            </td>
                            <td className="px-4 py-3 text-right text-surface-300 font-mono text-xs">
                              {res.iterations}
                            </td>
                            <td className="px-4 py-3 text-right text-surface-400 font-mono text-xs">
                              {res.finalError.toExponential(3)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {res.converged ? (
                                <span className="text-emerald-400 text-xs">Yes</span>
                              ) : (
                                <span className="text-red-400 text-xs">No</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Convergence Chart */}
                {convergenceData.length > 0 && (
                  <Card className="bg-surface-900 border-surface-800">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base text-surface-200">Convergence Chart</CardTitle>
                      <CardDescription className="text-surface-500 text-xs">
                        YTM estimate per iteration for each method. Faster convergence = fewer iterations.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={convergenceData} margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                          <XAxis
                            dataKey="iteration"
                            tick={{ fill: "#94a3b8", fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                            label={{ value: "Iteration", fill: "#64748b", fontSize: 10, position: "insideBottom", offset: -2 }}
                          />
                          <YAxis
                            tickFormatter={(v) => `${(v * 100).toFixed(2)}%`}
                            tick={{ fill: "#94a3b8", fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                            width={64}
                          />
                          <RechartsTooltip content={<ConvergenceTooltip />} />
                          <Legend
                            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                            formatter={(value) => (
                              <span style={{ color: "#94a3b8" }}>{value}</span>
                            )}
                          />
                          {Object.keys(results).map((name) => (
                            <Line
                              key={name}
                              type="monotone"
                              dataKey={name}
                              stroke={METHOD_COLORS[name] ?? "#6366f1"}
                              strokeWidth={2}
                              dot={false}
                              connectNulls
                              activeDot={{ r: 4 }}
                            />
                          ))}
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {/* Send-to chips — carry this bond into the next chapter. */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
                    <p className="text-xs text-surface-400">
                      Take this bond to another tool:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Link
                        href={bondHref("/dashboard/bonds/pricer", ytmSnapshot)}
                        className="inline-flex items-center gap-1 rounded-md border border-brand-500/25 bg-brand-500/10 px-2 py-1 text-[11px] font-medium text-brand-300 hover:bg-brand-500/20 hover:text-brand-200 transition-colors"
                      >
                        Price this Bond <ArrowRight size={11} />
                      </Link>
                      <Link
                        href={bondHref("/dashboard/bonds/duration-convexity", ytmSnapshot)}
                        className="inline-flex items-center gap-1 rounded-md border border-brand-500/25 bg-brand-500/10 px-2 py-1 text-[11px] font-medium text-brand-300 hover:bg-brand-500/20 hover:text-brand-200 transition-colors"
                      >
                        Duration & Convexity <ArrowRight size={11} />
                      </Link>
                      <Link
                        href="/dashboard/rates/curve"
                        className="inline-flex items-center gap-1 rounded-md border border-surface-700 bg-surface-800/60 px-2 py-1 text-[11px] font-medium text-surface-300 hover:bg-surface-800 hover:text-surface-100 transition-colors"
                      >
                        View Curve <ArrowRight size={11} />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="bg-surface-900 border-surface-800 border-dashed">
                <CardContent className="flex items-center justify-center py-24">
                  <div className="text-center">
                    <Search className="h-10 w-10 text-surface-700 mx-auto mb-3" />
                    <p className="text-surface-500 text-sm">Configure inputs and click Solve YTM</p>
                    <p className="text-surface-600 text-xs mt-1">
                      Supports Bisection, Newton-Raphson, and Brent methods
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
