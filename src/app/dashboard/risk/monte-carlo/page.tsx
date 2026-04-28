"use client";

import * as React from "react";
import {
  Play,
  AlertTriangle,
  TrendingUp,
  Activity,
  Target,
  BarChart2,
  Sigma,
  Percent,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { runMonteCarlo } from "@/lib/finance";
import type { MonteCarloResult } from "@/lib/finance";
import { cn, formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { InfoTip } from "@/components/ui/info-tip";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type StepFrequency = "daily" | "monthly" | "quarterly";

interface SimParams {
  initialValue: number;
  mu: number;        // annual return as decimal
  sigma: number;     // annual vol as decimal
  T: number;         // years
  paths: number;
  frequency: StepFrequency;
  targetValue: number;
  seed: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const STEPS_PER_YEAR: Record<StepFrequency, number> = {
  daily: 252,
  monthly: 12,
  quarterly: 4,
};

const CHART_COLORS = {
  p95Fill: "#6366f1",
  p75Fill: "#818cf8",
  p50: "#a5b4fc",
  samplePath: "#334155",
  mean: "#f59e0b",
  var95: "#ef4444",
  target: "#10b981",
  bar: "#6366f1",
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function stepsForParams(T: number, freq: StepFrequency): number {
  return Math.round(T * STEPS_PER_YEAR[freq]);
}

function buildFanChartData(
  result: MonteCarloResult,
  maxPoints = 100
): {
  step: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  // sample paths stored separately
}[] {
  const { simulatedPaths } = result;
  const totalSteps = simulatedPaths[0].length; // steps+1 including S0
  const stride = Math.max(1, Math.floor(totalSteps / maxPoints));
  const indices: number[] = [];
  for (let i = 0; i < totalSteps; i += stride) {
    indices.push(i);
  }
  if (indices[indices.length - 1] !== totalSteps - 1) {
    indices.push(totalSteps - 1);
  }

  return indices.map((idx) => {
    const vals = simulatedPaths.map((p) => p[idx]).sort((a, b) => a - b);
    const len = vals.length;
    const pct = (q: number) => {
      const pos = q * (len - 1);
      const lo = Math.floor(pos);
      const hi = Math.ceil(pos);
      if (lo === hi) return vals[lo];
      return vals[lo] * (hi - pos) + vals[hi] * (pos - lo);
    };
    return {
      step: idx,
      p5: pct(0.05),
      p25: pct(0.25),
      p50: pct(0.5),
      p75: pct(0.75),
      p95: pct(0.95),
    };
  });
}

function buildSamplePaths(
  result: MonteCarloResult,
  nPaths = 20,
  maxPoints = 100
): { step: number; [key: string]: number }[] {
  const { simulatedPaths } = result;
  const totalSteps = simulatedPaths[0].length;
  const stride = Math.max(1, Math.floor(totalSteps / maxPoints));
  const indices: number[] = [];
  for (let i = 0; i < totalSteps; i += stride) {
    indices.push(i);
  }
  if (indices[indices.length - 1] !== totalSteps - 1) {
    indices.push(totalSteps - 1);
  }

  const selected = simulatedPaths.slice(0, nPaths);
  return indices.map((idx) => {
    const row: { step: number; [key: string]: number } = { step: idx };
    selected.forEach((path, i) => {
      row[`path${i}`] = path[idx];
    });
    return row;
  });
}

interface HistogramBin {
  binCenter: number;
  count: number;
  binLabel: string;
}

function buildHistogram(values: number[], bins = 30): HistogramBin[] {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [{ binCenter: min, count: values.length, binLabel: formatCurrency(min, 0) }];
  const width = (max - min) / bins;
  const counts = new Array(bins).fill(0);
  values.forEach((v) => {
    const i = Math.min(Math.floor((v - min) / width), bins - 1);
    counts[i]++;
  });
  return counts.map((count, i) => {
    const binCenter = min + (i + 0.5) * width;
    return {
      binCenter,
      count,
      binLabel: formatCurrencyCompact(binCenter),
    };
  });
}

function formatCurrencyCompact(v: number): string {
  if (Math.abs(v) >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (Math.abs(v) >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Stat card
// ─────────────────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent?: string;
  sub?: string;
}

function StatCard({ label, value, icon, accent = "text-brand-400", sub }: StatCardProps) {
  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-surface-400 text-xs uppercase tracking-wider mb-1">
              {label}
            </p>
            <p className={cn("text-xl font-bold tabular-nums", accent)}>{value}</p>
            {sub && <p className="text-surface-500 text-xs mt-0.5">{sub}</p>}
          </div>
          <div className="text-surface-600">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export default function MonteCarloPage() {
  // Form state
  const [initialValue, setInitialValue] = React.useState(100_000);
  const [muPct, setMuPct] = React.useState(8);         // % e.g. 8 → 0.08
  const [sigmaPct, setSigmaPct] = React.useState(20);  // % e.g. 20 → 0.20
  const [T, setT] = React.useState(10);
  const [pathCount, setPathCount] = React.useState<string>("1000");
  const [frequency, setFrequency] = React.useState<StepFrequency>("daily");
  const [targetValue, setTargetValue] = React.useState(200_000);
  const [seedStr, setSeedStr] = React.useState("");

  // Results
  const [result, setResult] = React.useState<MonteCarloResult | null>(null);
  const [isRunning, setIsRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Derived display params
  const paths = parseInt(pathCount, 10) || 1000;
  const steps = stepsForParams(T, frequency);

  const runSimulation = React.useCallback(() => {
    setIsRunning(true);
    setError(null);

    // Use setTimeout to allow UI to update before the heavy computation
    setTimeout(() => {
      try {
        const seed = seedStr.trim() ? parseInt(seedStr.trim(), 10) : undefined;
        const res = runMonteCarlo({
          S0: initialValue,
          mu: muPct / 100,
          sigma: sigmaPct / 100,
          T,
          steps,
          paths,
          seed: seed != null && !isNaN(seed) ? seed : undefined,
          targetPrice: targetValue,
        });
        setResult(res);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Simulation failed");
      } finally {
        setIsRunning(false);
      }
    }, 10);
  }, [initialValue, muPct, sigmaPct, T, steps, paths, seedStr, targetValue]);

  // Derived chart data
  const fanData = React.useMemo(
    () => (result ? buildFanChartData(result, 100) : []),
    [result]
  );

  const samplePathData = React.useMemo(
    () => (result ? buildSamplePaths(result, 20, 100) : []),
    [result]
  );

  const histogramData = React.useMemo(
    () => (result ? buildHistogram(result.terminalPrices, 30) : []),
    [result]
  );

  // X-axis tick formatter: convert step index → year label
  const stepToYear = React.useCallback(
    (stepIdx: number) => {
      const yr = (stepIdx / steps) * T;
      if (yr === 0) return "0";
      if (yr % 1 === 0) return `Y${yr.toFixed(0)}`;
      return "";
    },
    [steps, T]
  );

  const nSamplePaths = result
    ? Math.min(20, result.simulatedPaths.length)
    : 0;

  return (
    <div className="min-h-screen bg-surface-950 text-surface-50 p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Monte Carlo Simulation
        </h1>
        <p className="text-surface-400 text-sm mt-1">
          Geometric Brownian Motion portfolio path simulation with risk analytics
        </p>
      </div>

      <ConceptCard
        what="Monte Carlo runs thousands of randomized simulations of how your portfolio could play out, instead of giving you one single average answer."
        why="A single 'expected return' number hides the tails. Monte Carlo shows you the full distribution: how often you hit your target, how bad the worst outcomes look, what the 5%-tail loss is. That's how risk managers actually size positions."
        howToRead={
          <>
            Set your starting value, time horizon, expected return (μ), and volatility (σ),
            then click <em>Run Simulation</em>. Read the histogram and percentile bands first
            to see the spread of outcomes. Value-at-Risk and Expected Shortfall summarize the
            left-tail risk in one number each.
          </>
        }
        learnMoreSlug="monte-carlo"
        defaultOpen={false}
      />

      {/* Input form */}
      <Card className="bg-surface-900 border-surface-800">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Simulation Parameters</CardTitle>
          <CardDescription className="text-surface-400">
            Configure GBM parameters and run the simulation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {/* Initial Value */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-surface-300 flex items-center gap-1.5">
                Initial Value ($)
                <InfoTip>The starting dollar value of the portfolio. The simulator scales returns multiplicatively, so this just sets the y-axis units.</InfoTip>
              </label>
              <Input
                type="number"
                value={initialValue}
                onChange={(e) => setInitialValue(Number(e.target.value))}
                className="bg-surface-800 border-surface-700 text-surface-50"
                min={1}
              />
              <p className="text-xs text-surface-500">
                {formatCurrencyCompact(initialValue)} starting portfolio
              </p>
            </div>

            {/* Expected Return */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-surface-300 flex items-center gap-1.5">
                Expected Annual Return
                <InfoTip>Annual drift (μ) — the long-run expected return per year. The S&P 500's historical real return is ~7%; nominal is ~10%. Treasuries: 2-5%.</InfoTip>
              </label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={muPct}
                  onChange={(e) => setMuPct(Number(e.target.value))}
                  className="bg-surface-800 border-surface-700 text-surface-50 w-20 flex-shrink-0"
                  step={0.5}
                />
                <span className="text-surface-400 text-sm">%</span>
              </div>
              <Slider
                value={[muPct]}
                onValueChange={([v]) => setMuPct(v)}
                min={-20}
                max={40}
                step={0.5}
                className="mt-1"
              />
              <p className="text-xs text-surface-500">
                μ = {(muPct / 100).toFixed(3)} (annual drift)
              </p>
            </div>

            {/* Volatility */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-surface-300 flex items-center gap-1.5">
                Annual Volatility
                <InfoTip learnMoreSlug="volatility">Annualized standard deviation of returns (σ). S&P 500: ~15-20%. A single tech stock: 25-50%. Higher = wider fan of outcomes.</InfoTip>
              </label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={sigmaPct}
                  onChange={(e) => setSigmaPct(Number(e.target.value))}
                  className="bg-surface-800 border-surface-700 text-surface-50 w-20 flex-shrink-0"
                  step={1}
                  min={0}
                />
                <span className="text-surface-400 text-sm">%</span>
              </div>
              <Slider
                value={[sigmaPct]}
                onValueChange={([v]) => setSigmaPct(v)}
                min={1}
                max={80}
                step={1}
                className="mt-1"
              />
              <p className="text-xs text-surface-500">
                σ = {(sigmaPct / 100).toFixed(2)} (annual vol)
              </p>
            </div>

            {/* Time Horizon */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-surface-300 flex items-center gap-1.5">
                Time Horizon (years)
                <InfoTip>How far into the future to project. The longer the horizon, the wider the fan — variance grows with √T.</InfoTip>
              </label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={T}
                  onChange={(e) => setT(Math.max(1, Number(e.target.value)))}
                  className="bg-surface-800 border-surface-700 text-surface-50 w-20 flex-shrink-0"
                  min={1}
                  max={30}
                />
                <span className="text-surface-400 text-sm">yr</span>
              </div>
              <Slider
                value={[T]}
                onValueChange={([v]) => setT(v)}
                min={1}
                max={30}
                step={1}
                className="mt-1"
              />
              <p className="text-xs text-surface-500">
                T = {T} years · {steps.toLocaleString()} steps
              </p>
            </div>

            {/* Paths */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-surface-300 flex items-center gap-1.5">
                Number of Simulations
                <InfoTip>How many random paths to generate. More paths = smoother distribution but longer compute. 1,000 is a good default for interactive use; 5,000+ for tail-risk research.</InfoTip>
              </label>
              <Select value={pathCount} onValueChange={setPathCount}>
                <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-surface-800 border-surface-700">
                  {["100", "500", "1000", "5000"].map((v) => (
                    <SelectItem
                      key={v}
                      value={v}
                      className="text-surface-200 focus:bg-surface-700"
                    >
                      {parseInt(v).toLocaleString()} paths
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Frequency */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-surface-300">
                Step Frequency
              </label>
              <Select
                value={frequency}
                onValueChange={(v) => setFrequency(v as StepFrequency)}
              >
                <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-surface-800 border-surface-700">
                  <SelectItem value="daily" className="text-surface-200 focus:bg-surface-700">
                    Daily (252/yr)
                  </SelectItem>
                  <SelectItem value="monthly" className="text-surface-200 focus:bg-surface-700">
                    Monthly (12/yr)
                  </SelectItem>
                  <SelectItem value="quarterly" className="text-surface-200 focus:bg-surface-700">
                    Quarterly (4/yr)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Target Value */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-surface-300 flex items-center gap-1.5">
                Target Value ($)
                <InfoTip>The dollar value you want to hit by end-of-horizon. We compute the probability that at least one path reaches it — a useful framing for goal-based planning ("Will I have $1M at retirement?").</InfoTip>
              </label>
              <Input
                type="number"
                value={targetValue}
                onChange={(e) => setTargetValue(Number(e.target.value))}
                className="bg-surface-800 border-surface-700 text-surface-50"
                min={1}
              />
              <p className="text-xs text-surface-500">
                Goal: {formatCurrencyCompact(targetValue)}
              </p>
            </div>

            {/* Seed */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-surface-300">
                Random Seed{" "}
                <span className="text-surface-500 font-normal">(optional)</span>
              </label>
              <Input
                type="number"
                value={seedStr}
                onChange={(e) => setSeedStr(e.target.value)}
                placeholder="e.g. 42"
                className="bg-surface-800 border-surface-700 text-surface-50 placeholder:text-surface-600"
              />
              <p className="text-xs text-surface-500">
                Fixed seed for reproducible runs
              </p>
            </div>
          </div>

          <Separator className="bg-surface-800 my-5" />

          <div className="flex items-center gap-4">
            <Button
              onClick={runSimulation}
              disabled={isRunning}
              size="lg"
              className="bg-brand-600 hover:bg-brand-500 text-white font-semibold px-8"
            >
              {isRunning ? (
                <>
                  <Activity className="h-4 w-4 mr-2 animate-pulse" />
                  Simulating…
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Run Simulation
                </>
              )}
            </Button>
            {result && !isRunning && (
              <span className="text-surface-400 text-sm">
                {paths.toLocaleString()} paths × {steps.toLocaleString()} steps
                completed
              </span>
            )}
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-sm">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results section */}
      {isRunning && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full bg-surface-900" />
            ))}
          </div>
          <Skeleton className="h-72 w-full bg-surface-900" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-64 w-full bg-surface-900" />
            <Skeleton className="h-64 w-full bg-surface-900" />
          </div>
        </div>
      )}

      {!isRunning && result && (
        <>
          {/* ── Summary stats ── */}
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard
              label="Mean Terminal"
              value={formatCurrencyCompact(result.meanTerminal)}
              icon={<TrendingUp className="h-5 w-5" />}
              accent="text-emerald-400"
              sub={`${formatPercent(((result.meanTerminal - initialValue) / initialValue) * 100, 1)} total`}
            />
            <StatCard
              label="Median (p50)"
              value={formatCurrencyCompact(result.percentiles.p50)}
              icon={<BarChart2 className="h-5 w-5" />}
              accent="text-brand-300"
              sub={`${formatPercent(((result.percentiles.p50 - initialValue) / initialValue) * 100, 1)} total`}
            />
            <StatCard
              label="VaR 95%"
              value={formatCurrencyCompact(result.var95)}
              icon={<AlertTriangle className="h-5 w-5" />}
              accent="text-red-400"
              sub="Max loss at 95% conf."
            />
            <StatCard
              label="CVaR 95%"
              value={formatCurrencyCompact(result.cvar95)}
              icon={<AlertTriangle className="h-5 w-5" />}
              accent="text-red-500"
              sub="Expected tail loss"
            />
            <StatCard
              label="Prob. of Target"
              value={
                result.probabilityOfTarget != null
                  ? `${(result.probabilityOfTarget * 100).toFixed(1)}%`
                  : "—"
              }
              icon={<Target className="h-5 w-5" />}
              accent={
                result.probabilityOfTarget != null &&
                result.probabilityOfTarget > 0.5
                  ? "text-emerald-400"
                  : "text-amber-400"
              }
              sub={`≥ ${formatCurrencyCompact(targetValue)}`}
            />
            <StatCard
              label="Std. Deviation"
              value={formatCurrencyCompact(result.stdTerminal)}
              icon={<Sigma className="h-5 w-5" />}
              accent="text-surface-200"
              sub="Terminal dispersion"
            />
          </div>

          {/* ── Fan chart (simulated paths) ── */}
          <Card className="bg-surface-900 border-surface-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Simulated Portfolio Paths</CardTitle>
              <CardDescription className="text-surface-400 text-xs">
                Percentile fan (p5–p95, p25–p75, median) with 20 individual sample paths
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={340}>
                <ComposedChart
                  data={fanData}
                  margin={{ top: 10, right: 20, bottom: 20, left: 20 }}
                >
                  <defs>
                    <linearGradient id="outerBandGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.12} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="innerBandGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#818cf8" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.5} />
                  <XAxis
                    dataKey="step"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    tickFormatter={stepToYear}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    tickFormatter={formatCurrencyCompact}
                    width={70}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: "8px",
                      fontSize: "11px",
                      color: "#f1f5f9",
                    }}
                    formatter={(value, name) => [
                      formatCurrencyCompact(Number(value)),
                      String(name),
                    ]}
                    labelFormatter={(stepIdx) => {
                      const yr = (Number(stepIdx) / steps) * T;
                      return `Year ${yr.toFixed(1)}`;
                    }}
                  />

                  {/* Outer band: p5 to p95 */}
                  <Area
                    type="monotone"
                    dataKey="p95"
                    stroke="none"
                    fill="url(#outerBandGrad)"
                    legendType="none"
                    dot={false}
                    activeDot={false}
                    name="p95"
                  />
                  <Area
                    type="monotone"
                    dataKey="p5"
                    stroke="none"
                    fill="#0f172a"
                    legendType="none"
                    dot={false}
                    activeDot={false}
                    name="p5"
                  />

                  {/* Inner band: p25 to p75 */}
                  <Area
                    type="monotone"
                    dataKey="p75"
                    stroke="none"
                    fill="url(#innerBandGrad)"
                    legendType="none"
                    dot={false}
                    activeDot={false}
                    name="p75"
                  />
                  <Area
                    type="monotone"
                    dataKey="p25"
                    stroke="none"
                    fill="#0f172a"
                    legendType="none"
                    dot={false}
                    activeDot={false}
                    name="p25"
                  />

                  {/* Median line */}
                  <Line
                    type="monotone"
                    dataKey="p50"
                    stroke="#a5b4fc"
                    strokeWidth={2}
                    dot={false}
                    name="Median (p50)"
                    strokeDasharray="none"
                  />

                  {/* Reference lines */}
                  <ReferenceLine
                    y={initialValue}
                    stroke="#475569"
                    strokeDasharray="4 3"
                    label={{
                      value: "Initial",
                      fill: "#64748b",
                      fontSize: 10,
                      position: "insideTopLeft",
                    }}
                  />
                  {targetValue > 0 && (
                    <ReferenceLine
                      y={targetValue}
                      stroke="#10b981"
                      strokeDasharray="4 3"
                      strokeOpacity={0.7}
                      label={{
                        value: "Target",
                        fill: "#10b981",
                        fontSize: 10,
                        position: "insideTopRight",
                      }}
                    />
                  )}

                  <Legend
                    wrapperStyle={{ fontSize: "11px", color: "#94a3b8", paddingTop: "8px" }}
                    formatter={(value) => (
                      <span style={{ color: "#94a3b8" }}>{value}</span>
                    )}
                  />
                </ComposedChart>
              </ResponsiveContainer>

              {/* Sample paths overlay — separate chart layered visually via margin */}
              <div className="-mt-[340px] pointer-events-none" style={{ height: 340 }}>
                <ResponsiveContainer width="100%" height={340}>
                  <LineChart
                    data={samplePathData}
                    margin={{ top: 10, right: 20, bottom: 20, left: 20 }}
                  >
                    <XAxis dataKey="step" hide />
                    <YAxis hide domain={["dataMin", "dataMax"]} />
                    {Array.from({ length: nSamplePaths }).map((_, i) => (
                      <Line
                        key={`path${i}`}
                        type="monotone"
                        dataKey={`path${i}`}
                        stroke="#475569"
                        strokeWidth={0.75}
                        dot={false}
                        strokeOpacity={0.35}
                        legendType="none"
                        isAnimationActive={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* ── Histogram + Percentile table ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Terminal value distribution */}
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Terminal Value Distribution</CardTitle>
                <CardDescription className="text-surface-400 text-xs">
                  Histogram of {paths.toLocaleString()} terminal portfolio values
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={histogramData}
                    margin={{ top: 10, right: 10, bottom: 30, left: 20 }}
                    barCategoryGap="2%"
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#334155"
                      strokeOpacity={0.5}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="binLabel"
                      tick={{ fill: "#94a3b8", fontSize: 10 }}
                      tickLine={false}
                      interval={Math.floor(histogramData.length / 6)}
                    />
                    <YAxis
                      tick={{ fill: "#94a3b8", fontSize: 10 }}
                      tickLine={false}
                      tickFormatter={(v) => v.toLocaleString()}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#1e293b",
                        border: "1px solid #334155",
                        borderRadius: "8px",
                        fontSize: "11px",
                        color: "#f1f5f9",
                      }}
                      formatter={(v) => [Number(v).toLocaleString(), "Paths"]}
                      labelFormatter={(label) => `~${label}`}
                    />
                    <Bar
                      dataKey="count"
                      fill="#6366f1"
                      fillOpacity={0.75}
                      radius={[2, 2, 0, 0]}
                    />

                    {/* Reference lines on histogram using binCenter */}
                    <ReferenceLine
                      x={histogramData.reduce(
                        (best, b) =>
                          Math.abs(b.binCenter - result.meanTerminal) <
                          Math.abs(best.binCenter - result.meanTerminal)
                            ? b
                            : best,
                        histogramData[0]
                      )?.binLabel}
                      stroke="#f59e0b"
                      strokeDasharray="4 3"
                      label={{ value: "Mean", fill: "#f59e0b", fontSize: 10, position: "top" }}
                    />
                    <ReferenceLine
                      x={histogramData.reduce(
                        (best, b) =>
                          Math.abs(b.binCenter - (result.percentiles.p5)) <
                          Math.abs(best.binCenter - (result.percentiles.p5))
                            ? b
                            : best,
                        histogramData[0]
                      )?.binLabel}
                      stroke="#ef4444"
                      strokeDasharray="4 3"
                      label={{ value: "VaR95", fill: "#ef4444", fontSize: 10, position: "top" }}
                    />
                    {targetValue > 0 && histogramData.length > 0 && (
                      <ReferenceLine
                        x={histogramData.reduce(
                          (best, b) =>
                            Math.abs(b.binCenter - targetValue) <
                            Math.abs(best.binCenter - targetValue)
                              ? b
                              : best,
                          histogramData[0]
                        )?.binLabel}
                        stroke="#10b981"
                        strokeDasharray="4 3"
                        label={{ value: "Target", fill: "#10b981", fontSize: 10, position: "top" }}
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Percentile table */}
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Percentile Summary</CardTitle>
                <CardDescription className="text-surface-400 text-xs">
                  Terminal value distribution across confidence intervals
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-surface-800">
                      <th className="text-left py-2.5 text-surface-400 font-medium">
                        Percentile
                      </th>
                      <th className="text-right py-2.5 text-surface-400 font-medium">
                        Terminal Value
                      </th>
                      <th className="text-right py-2.5 text-surface-400 font-medium">
                        Total Return
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        ["p1", "1st", result.percentiles.p1],
                        ["p5", "5th", result.percentiles.p5],
                        ["p10", "10th", result.percentiles.p10],
                        ["p25", "25th", result.percentiles.p25],
                        ["p50", "50th (Median)", result.percentiles.p50],
                        ["p75", "75th", result.percentiles.p75],
                        ["p90", "90th", result.percentiles.p90],
                        ["p95", "95th", result.percentiles.p95],
                        ["p99", "99th", result.percentiles.p99],
                      ] as [string, string, number][]
                    ).map(([key, label, val]) => {
                      const ret = ((val - initialValue) / initialValue) * 100;
                      const isMedian = key === "p50";
                      return (
                        <tr
                          key={key}
                          className={cn(
                            "border-b border-surface-800/50",
                            isMedian
                              ? "bg-brand-600/10 font-semibold"
                              : "hover:bg-surface-800/30"
                          )}
                        >
                          <td className="py-2.5 text-surface-300">
                            {label}
                            {isMedian && (
                              <Badge className="ml-2 bg-brand-600/20 text-brand-300 text-[10px] px-1.5 py-0 border-0">
                                median
                              </Badge>
                            )}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-surface-200">
                            {formatCurrency(val, 0)}
                          </td>
                          <td
                            className={cn(
                              "py-2.5 text-right tabular-nums",
                              ret >= 0 ? "text-emerald-400" : "text-red-400"
                            )}
                          >
                            {formatPercent(ret, 1)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>

                <Separator className="bg-surface-800 my-4" />

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-surface-500">VaR 95%</span>
                    <span className="text-red-400 tabular-nums font-medium">
                      −{formatCurrencyCompact(result.var95)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-surface-500">CVaR 95%</span>
                    <span className="text-red-500 tabular-nums font-medium">
                      −{formatCurrencyCompact(result.cvar95)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-surface-500">VaR 99%</span>
                    <span className="text-red-400 tabular-nums font-medium">
                      −{formatCurrencyCompact(result.var99)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-surface-500">CVaR 99%</span>
                    <span className="text-red-500 tabular-nums font-medium">
                      −{formatCurrencyCompact(result.cvar99)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Methodology note */}
          <p className="text-surface-600 text-xs text-center pb-2">
            GBM simulation: S(t+dt) = S(t) × exp[(μ − σ²/2)dt + σ√dt × Z], Z ~ N(0,1).
            VaR and CVaR expressed as dollar loss from S₀. Seeded runs use Mulberry32 PRNG.
          </p>
        </>
      )}
    </div>
  );
}
