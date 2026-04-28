"use client";

import * as React from "react";
import {
  TrendingUp,
  Calculator,
  AlertCircle,
  BarChart3,
  DollarSign,
  Layers,
  Target,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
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
import { Separator } from "@/components/ui/separator";
import { runDCF } from "@/lib/finance";
import type { DCFInput, DCFResult, WACCInput } from "@/lib/finance";
import { cn, formatCompactNumber, formatNumber } from "@/lib/utils";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { InfoTip } from "@/components/ui/info-tip";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type Scenario = "base" | "bull" | "bear";

interface YearInputs {
  revenueGrowth: string[];
  ebitdaMargin: string[];
  daPercent: string[];
  capexPercent: string[];
  nwcPercent: string[];
}

interface FormState {
  baseRevenue: string;
  sharesOutstanding: string;
  netDebt: string;
  equityValue: string;
  debtValue: string;
  costOfEquity: string;
  costOfDebt: string;
  taxRate: string;
  terminalGrowthRate: string;
  exitMultiple: string;
  yearInputs: YearInputs;
}

// ─────────────────────────────────────────────────────────────────────────────
// Scenario presets
// ─────────────────────────────────────────────────────────────────────────────

const SCENARIO_PRESETS: Record<Scenario, Partial<FormState>> = {
  base: {
    baseRevenue: "100",
    sharesOutstanding: "15",
    netDebt: "50",
    equityValue: "2500",
    debtValue: "500",
    costOfEquity: "10",
    costOfDebt: "4",
    taxRate: "21",
    terminalGrowthRate: "3",
    exitMultiple: "15",
    yearInputs: {
      revenueGrowth: ["10", "8", "7", "6", "5"],
      ebitdaMargin: ["35", "35", "36", "36", "37"],
      daPercent: ["4", "4", "4", "4", "4"],
      capexPercent: ["6", "6", "6", "6", "6"],
      nwcPercent: ["1", "1", "1", "1", "1"],
    },
  },
  bull: {
    baseRevenue: "100",
    sharesOutstanding: "15",
    netDebt: "50",
    equityValue: "2500",
    debtValue: "500",
    costOfEquity: "10",
    costOfDebt: "4",
    taxRate: "21",
    terminalGrowthRate: "3.5",
    exitMultiple: "18",
    yearInputs: {
      revenueGrowth: ["15", "12", "10", "8", "7"],
      ebitdaMargin: ["38", "38", "38", "38", "38"],
      daPercent: ["4", "4", "4", "4", "4"],
      capexPercent: ["6", "6", "6", "6", "6"],
      nwcPercent: ["1", "1", "1", "1", "1"],
    },
  },
  bear: {
    baseRevenue: "100",
    sharesOutstanding: "15",
    netDebt: "50",
    equityValue: "2500",
    debtValue: "500",
    costOfEquity: "10",
    costOfDebt: "4",
    taxRate: "21",
    terminalGrowthRate: "2",
    exitMultiple: "12",
    yearInputs: {
      revenueGrowth: ["5", "4", "3", "2", "2"],
      ebitdaMargin: ["30", "30", "30", "30", "30"],
      daPercent: ["4", "4", "4", "4", "4"],
      capexPercent: ["6", "6", "6", "6", "6"],
      nwcPercent: ["1", "1", "1", "1", "1"],
    },
  },
};

function buildDefaultForm(scenario: Scenario): FormState {
  const p = SCENARIO_PRESETS[scenario];
  return {
    baseRevenue: p.baseRevenue!,
    sharesOutstanding: p.sharesOutstanding!,
    netDebt: p.netDebt!,
    equityValue: p.equityValue!,
    debtValue: p.debtValue!,
    costOfEquity: p.costOfEquity!,
    costOfDebt: p.costOfDebt!,
    taxRate: p.taxRate!,
    terminalGrowthRate: p.terminalGrowthRate!,
    exitMultiple: p.exitMultiple!,
    yearInputs: { ...p.yearInputs! },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function pct(v: number) {
  return `${(v * 100).toFixed(2)}%`;
}

function usd(v: number | null) {
  if (v === null || !isFinite(v)) return "—";
  return `$${formatCompactNumber(v)}`;
}

function sharePrice(v: number | null) {
  if (v === null || !isFinite(v)) return "—";
  return `$${formatNumber(v, 2)}`;
}

function sensitivityColor(
  value: number,
  min: number,
  max: number
): string {
  if (!isFinite(value)) return "bg-surface-800 text-surface-500";
  const t = max === min ? 0.5 : (value - min) / (max - min);
  // Green at high, red at low
  if (t >= 0.8) return "bg-emerald-500/30 text-emerald-300";
  if (t >= 0.6) return "bg-emerald-500/15 text-emerald-400";
  if (t >= 0.4) return "bg-surface-700 text-surface-200";
  if (t >= 0.2) return "bg-red-500/15 text-red-400";
  return "bg-red-500/30 text-red-300";
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Tooltip
// ─────────────────────────────────────────────────────────────────────────────

function FCFTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-surface-400 mb-1">Year {label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} className="text-surface-100 font-semibold">
          {p.name}: ${formatCompactNumber(p.value)}B
        </p>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function YearGrid({
  label,
  values,
  onChange,
  suffix = "%",
  step = "0.5",
}: {
  label: string;
  values: string[];
  onChange: (idx: number, val: string) => void;
  suffix?: string;
  step?: string;
}) {
  return (
    <div>
      <p className="text-xs text-surface-500 mb-1.5">{label}</p>
      <div className="grid grid-cols-5 gap-1.5">
        {values.map((v, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            <span className="text-[10px] text-surface-600 text-center">Y{i + 1}</span>
            <div className="relative">
              <Input
                value={v}
                onChange={(e) => onChange(i, e.target.value)}
                type="number"
                step={step}
                className="bg-surface-800 border-surface-700 text-surface-100 text-xs h-7 px-2 pr-6 text-right"
              />
              <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-surface-500 pointer-events-none">
                {suffix}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WACCBreakdown({ waccInput }: { waccInput: WACCInput }) {
  const total = waccInput.equityValue + waccInput.debtValue;
  const wE = waccInput.equityValue / total;
  const wD = waccInput.debtValue / total;
  const afterTaxKd = waccInput.costOfDebt * (1 - waccInput.taxRate);
  const equityContrib = wE * waccInput.costOfEquity;
  const debtContrib = wD * afterTaxKd;
  const wacc = equityContrib + debtContrib;

  const rows = [
    { label: "Equity Weight (wE)", value: pct(wE) },
    { label: "Cost of Equity (ke)", value: pct(waccInput.costOfEquity) },
    { label: "Equity Contribution", value: pct(equityContrib) },
    { label: "Debt Weight (wD)", value: pct(wD) },
    { label: "Pre-tax Cost of Debt (kd)", value: pct(waccInput.costOfDebt) },
    { label: "Tax Rate (τ)", value: pct(waccInput.taxRate) },
    { label: "After-tax Cost of Debt", value: pct(afterTaxKd) },
    { label: "Debt Contribution", value: pct(debtContrib) },
  ];

  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between items-center">
          <span className="text-xs text-surface-500">{r.label}</span>
          <span className="text-xs font-mono text-surface-300">{r.value}</span>
        </div>
      ))}
      <Separator className="bg-surface-700 my-1" />
      <div className="flex justify-between items-center">
        <span className="text-xs font-semibold text-surface-200">WACC</span>
        <span className="text-sm font-mono font-bold text-brand-400">{pct(wacc)}</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function DCFValuationPage() {
  const [scenario, setScenario] = React.useState<Scenario>("base");
  const [form, setForm] = React.useState<FormState>(() => buildDefaultForm("base"));
  const [result, setResult] = React.useState<DCFResult | null>(null);
  const [error, setError] = React.useState<string>("");
  const [hasRun, setHasRun] = React.useState(false);

  // Load scenario preset
  function applyScenario(s: Scenario) {
    setScenario(s);
    setForm(buildDefaultForm(s));
    setResult(null);
    setError("");
    setHasRun(false);
  }

  function setField(key: keyof Omit<FormState, "yearInputs">, val: string) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function setYearField(
    key: keyof YearInputs,
    idx: number,
    val: string
  ) {
    setForm((f) => ({
      ...f,
      yearInputs: {
        ...f.yearInputs,
        [key]: f.yearInputs[key].map((v, i) => (i === idx ? val : v)),
      },
    }));
  }

  function handleRun() {
    setError("");
    try {
      const baseRevenue = parseFloat(form.baseRevenue) * 1e9;
      const sharesOutstanding = parseFloat(form.sharesOutstanding) * 1e9;
      const netDebt = parseFloat(form.netDebt) * 1e9;
      const equityValue = parseFloat(form.equityValue) * 1e9;
      const debtValue = parseFloat(form.debtValue) * 1e9;
      const costOfEquity = parseFloat(form.costOfEquity) / 100;
      const costOfDebt = parseFloat(form.costOfDebt) / 100;
      const taxRate = parseFloat(form.taxRate) / 100;
      const terminalGrowthRate = parseFloat(form.terminalGrowthRate) / 100;
      const exitMultiple = parseFloat(form.exitMultiple);

      const revenueGrowthRates = form.yearInputs.revenueGrowth.map((v) => parseFloat(v) / 100);
      const ebitdaMargins = form.yearInputs.ebitdaMargin.map((v) => parseFloat(v) / 100);
      const daPercentOfRevenue = form.yearInputs.daPercent.map((v) => parseFloat(v) / 100);
      const capexPercentOfRevenue = form.yearInputs.capexPercent.map((v) => parseFloat(v) / 100);
      const nwcPercentOfRevenue = form.yearInputs.nwcPercent.map((v) => parseFloat(v) / 100);

      const allNums = [
        baseRevenue, sharesOutstanding, netDebt, equityValue, debtValue,
        costOfEquity, costOfDebt, taxRate, terminalGrowthRate, exitMultiple,
        ...revenueGrowthRates, ...ebitdaMargins, ...daPercentOfRevenue,
        ...capexPercentOfRevenue, ...nwcPercentOfRevenue,
      ];
      if (allNums.some(isNaN)) {
        setError("All fields must contain valid numbers.");
        return;
      }

      const input: DCFInput = {
        baseRevenue,
        sharesOutstanding,
        netDebt,
        wacc: { equityValue, debtValue, costOfEquity, costOfDebt, taxRate },
        revenueGrowthRates,
        ebitdaMargins,
        daPercentOfRevenue,
        capexPercentOfRevenue,
        nwcPercentOfRevenue,
        taxRate,
        terminalGrowthRate,
        exitMultiple,
      };

      const res = runDCF(input);
      setResult(res);
      setHasRun(true);
    } catch (e: any) {
      setError(e?.message ?? "Calculation error.");
    }
  }

  // Sensitivity matrix derived values
  const { matrixMin, matrixMax } = React.useMemo(() => {
    if (!result) return { matrixMin: 0, matrixMax: 0 };
    const flat = result.sensitivityMatrix.values.flat().filter(isFinite);
    return { matrixMin: Math.min(...flat), matrixMax: Math.max(...flat) };
  }, [result]);

  // Football field data
  const footballFieldData = React.useMemo(() => {
    if (!result) return [];
    const items: { method: string; low: number; high: number; mid: number }[] = [];
    const sm = result.sensitivityMatrix;
    const flat = sm.values.flat().filter(isFinite);
    if (flat.length) {
      items.push({
        method: "Sensitivity Range",
        low: Math.min(...flat),
        high: Math.max(...flat),
        mid: (Math.min(...flat) + Math.max(...flat)) / 2,
      });
    }
    if (result.impliedSharePricePerpetuity !== null) {
      items.push({
        method: "Perpetuity Growth",
        low: result.impliedSharePricePerpetuity * 0.85,
        high: result.impliedSharePricePerpetuity * 1.15,
        mid: result.impliedSharePricePerpetuity,
      });
    }
    if (result.impliedSharePriceExitMultiple !== null) {
      items.push({
        method: "Exit Multiple",
        low: result.impliedSharePriceExitMultiple * 0.85,
        high: result.impliedSharePriceExitMultiple * 1.15,
        mid: result.impliedSharePriceExitMultiple,
      });
    }
    return items;
  }, [result]);

  // FCF bar chart data (in billions for readability)
  const fcfChartData = React.useMemo(() => {
    if (!result) return [];
    return result.projections.map((p) => ({
      year: p.year,
      FCF: parseFloat((p.freeCashFlow / 1e9).toFixed(2)),
      PV: parseFloat((p.presentValue / 1e9).toFixed(2)),
    }));
  }, [result]);

  const waccInputForDisplay: WACCInput | null = React.useMemo(() => {
    try {
      return {
        equityValue: parseFloat(form.equityValue) * 1e9,
        debtValue: parseFloat(form.debtValue) * 1e9,
        costOfEquity: parseFloat(form.costOfEquity) / 100,
        costOfDebt: parseFloat(form.costOfDebt) / 100,
        taxRate: parseFloat(form.taxRate) / 100,
      };
    } catch {
      return null;
    }
  }, [form.equityValue, form.debtValue, form.costOfEquity, form.costOfDebt, form.taxRate]);

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {/* ── Page Header ───────────────────────────────────────────────── */}
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Calculator className="h-5 w-5 text-brand-400" />
              <h1 className="text-2xl font-bold text-surface-50">DCF Valuation Model</h1>
              <Badge className="bg-brand-500/15 text-brand-400 border-0 text-xs">Beta</Badge>
            </div>
            <p className="text-surface-500 text-sm max-w-xl">
              Discounted cash flow analysis with WACC build-up, terminal value, and sensitivity matrices. All revenue inputs in billions (B).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(["bear", "base", "bull"] as Scenario[]).map((s) => (
              <button
                key={s}
                onClick={() => applyScenario(s)}
                className={cn(
                  "text-xs px-3 py-1.5 rounded-md border font-medium transition-colors capitalize",
                  scenario === s
                    ? s === "bull"
                      ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                      : s === "bear"
                      ? "bg-red-500/20 border-red-500/40 text-red-300"
                      : "bg-brand-500/20 border-brand-500/40 text-brand-300"
                    : "bg-surface-800 border-surface-700 text-surface-400 hover:text-surface-200"
                )}
              >
                {s === "bull" ? "Bull" : s === "bear" ? "Bear" : "Base"}
              </button>
            ))}
          </div>
        </div>

        <ConceptCard
          what="A Discounted Cash Flow model values a business by projecting its future free cash flows and discounting each one back to today at the firm's cost of capital (WACC)."
          why="DCF is the textbook 'intrinsic value' approach — it doesn't care what other companies trade at. The output is a per-share fair value you can compare directly to the current stock price. Every assumption is yours; sensitivity tables let you see how robust the answer is."
          howToRead={
            <>
              <strong>If you're new:</strong> click <em>Base</em>, <em>Bull</em>, or <em>Bear</em> in the top-right
              to load a preset of reasonable assumptions, then press <em>Run DCF</em>. Read the implied share
              price first, then look at the sensitivity matrix to see how much the answer depends on WACC and
              terminal-growth assumptions. The football-field chart at the bottom summarizes the value range.
            </>
          }
          learnMoreSlug="dcf"
          defaultOpen={true}
        />

        {/* ── Main Layout ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-[420px_1fr] gap-6 items-start">

          {/* ══ LEFT: Inputs ══════════════════════════════════════════════ */}
          <div className="space-y-4">

            {/* Company Basics */}
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-brand-400" />
                  Company Basics
                </CardTitle>
                <CardDescription className="text-surface-600 text-xs">Values in billions (B)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Base Revenue ($B)", key: "baseRevenue" as const },
                    { label: "Shares Out. (B)", key: "sharesOutstanding" as const },
                    { label: "Net Debt ($B)", key: "netDebt" as const },
                  ].map(({ label, key }) => (
                    <div key={key}>
                      <label className="text-[11px] text-surface-500 mb-1 block">{label}</label>
                      <Input
                        value={form[key]}
                        onChange={(e) => setField(key, e.target.value)}
                        type="number"
                        step="1"
                        className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Growth & Margins */}
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-brand-400" />
                  5-Year Projections
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <YearGrid
                  label="Revenue Growth (%)"
                  values={form.yearInputs.revenueGrowth}
                  onChange={(i, v) => setYearField("revenueGrowth", i, v)}
                />
                <YearGrid
                  label="EBITDA Margin (%)"
                  values={form.yearInputs.ebitdaMargin}
                  onChange={(i, v) => setYearField("ebitdaMargin", i, v)}
                />
                <YearGrid
                  label="D&A % Revenue"
                  values={form.yearInputs.daPercent}
                  onChange={(i, v) => setYearField("daPercent", i, v)}
                />
                <YearGrid
                  label="Capex % Revenue"
                  values={form.yearInputs.capexPercent}
                  onChange={(i, v) => setYearField("capexPercent", i, v)}
                />
                <YearGrid
                  label="ΔNWC % Revenue"
                  values={form.yearInputs.nwcPercent}
                  onChange={(i, v) => setYearField("nwcPercent", i, v)}
                />
              </CardContent>
            </Card>

            {/* WACC Inputs */}
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-400" />
                  WACC Inputs
                </CardTitle>
                <CardDescription className="text-surface-600 text-xs">Capital structure in billions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      label: "Equity Value ($B)",
                      key: "equityValue" as const,
                      tip: "Market cap of the company. Used as the equity weight in WACC.",
                    },
                    {
                      label: "Debt Value ($B)",
                      key: "debtValue" as const,
                      tip: "Total debt outstanding. Used as the debt weight in WACC.",
                      slug: "wacc",
                    },
                    {
                      label: "Cost of Equity (%)",
                      key: "costOfEquity" as const,
                      tip: "Return shareholders demand. CAPM: risk-free rate + β × equity risk premium. For S&P 500 names this is typically 8–10%.",
                      slug: "cost-of-equity",
                    },
                    {
                      label: "Cost of Debt (%)",
                      key: "costOfDebt" as const,
                      tip: "Pre-tax interest rate the firm pays to borrow. Investment-grade corporates: ~5–7%; high-yield: 7–10%+.",
                      slug: "cost-of-debt",
                    },
                    {
                      label: "Tax Rate (%)",
                      key: "taxRate" as const,
                      tip: "Effective corporate tax rate. U.S. statutory rate is 21%; effective rate is often lower thanks to deductions.",
                    },
                  ].map(({ label, key, tip, slug }) => (
                    <div key={key} className={key === "taxRate" ? "col-span-2" : ""}>
                      <label className="text-[11px] text-surface-500 mb-1 flex items-center gap-1">
                        {label}
                        <InfoTip learnMoreSlug={slug}>{tip}</InfoTip>
                      </label>
                      <Input
                        value={form[key]}
                        onChange={(e) => setField(key, e.target.value)}
                        type="number"
                        step="0.1"
                        className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Terminal Value */}
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                  <Target className="h-4 w-4 text-brand-400" />
                  Terminal Value
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-surface-500 mb-1 flex items-center gap-1">
                      Growth Rate (%)
                      <InfoTip learnMoreSlug="perpetuity-growth">
                        Long-run perpetual growth rate. Should be ≤ long-run nominal GDP — typically 2–3%. Higher than 3% implies the firm grows faster than the economy forever, which can't be true.
                      </InfoTip>
                    </label>
                    <Input
                      value={form.terminalGrowthRate}
                      onChange={(e) => setField("terminalGrowthRate", e.target.value)}
                      type="number"
                      step="0.1"
                      className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-surface-500 mb-1 flex items-center gap-1">
                      Exit Multiple (EV/EBITDA)
                      <InfoTip learnMoreSlug="exit-multiple">
                        EV/EBITDA multiple at the end of the forecast — i.e. what the business would sell for. Typical S&P 500: 12–14×. Stable utilities: 8–10×. Tech: 15–25×.
                      </InfoTip>
                    </label>
                    <Input
                      value={form.exitMultiple}
                      onChange={(e) => setField("exitMultiple", e.target.value)}
                      type="number"
                      step="0.5"
                      className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-sm"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {error && (
              <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2.5 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <Button
              onClick={handleRun}
              className="w-full bg-brand-600 hover:bg-brand-700 text-white gap-2 h-10"
            >
              <Calculator className="h-4 w-4" />
              Run DCF Model
            </Button>
          </div>

          {/* ══ RIGHT: Results ═════════════════════════════════════════════ */}
          <div className="space-y-6">
            {!hasRun ? (
              <Card className="bg-brand-500/[0.04] border-brand-500/25">
                <CardContent className="py-10 px-8 space-y-5">
                  <div>
                    <h3 className="text-base font-semibold text-surface-100 mb-1">
                      DCF in three steps
                    </h3>
                    <p className="text-sm text-surface-400">
                      The math is heavy but the workflow is short.
                    </p>
                  </div>

                  <ol className="space-y-3">
                    {[
                      {
                        num: 1,
                        title: "Pick a starting preset",
                        body: 'Click "Bear", "Base", or "Bull" in the top-right. Each loads a coherent set of assumptions you can later tweak.',
                      },
                      {
                        num: 2,
                        title: "Skim the inputs on the left",
                        body: "Hover any label's question-mark to see what it means. Edit anything that looks off for your target company.",
                      },
                      {
                        num: 3,
                        title: 'Click "Run DCF Model"',
                        body: "We discount five years of free cash flow plus a terminal value back at WACC, then back out a per-share fair value with sensitivity tables.",
                      },
                    ].map((step) => (
                      <li key={step.num} className="flex gap-3">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-500/20 border border-brand-500/30 text-xs font-bold text-brand-300 flex-shrink-0 mt-0.5">
                          {step.num}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-surface-200">{step.title}</p>
                          <p className="text-xs text-surface-500 leading-relaxed mt-0.5">{step.body}</p>
                        </div>
                      </li>
                    ))}
                  </ol>

                  <div className="pt-3 border-t border-brand-500/15">
                    <div className="flex flex-wrap gap-2">
                      {(["bear", "base", "bull"] as Scenario[]).map((s) => (
                        <Button
                          key={s}
                          onClick={() => applyScenario(s)}
                          variant="outline"
                          size="sm"
                          className={cn(
                            "capitalize border-surface-700 text-surface-300 hover:text-surface-100 gap-2",
                            s === "bull" && "hover:bg-emerald-500/10 hover:border-emerald-500/30",
                            s === "bear" && "hover:bg-red-500/10 hover:border-red-500/30"
                          )}
                        >
                          {s} preset
                        </Button>
                      ))}
                      <Button
                        onClick={handleRun}
                        size="sm"
                        className="bg-accent-600 hover:bg-accent-700 text-white gap-2 ml-auto"
                      >
                        <Calculator className="h-3.5 w-3.5" />
                        Run DCF
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : result ? (
              <>
                {/* ── WACC Card ─────────────────────────────────────────── */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                        <Layers className="h-4 w-4 text-brand-400" />
                        WACC Build-Up
                      </CardTitle>
                      <span className="text-2xl font-bold font-mono text-brand-300">
                        {pct(result.wacc)}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {waccInputForDisplay && (
                      <WACCBreakdown waccInput={waccInputForDisplay} />
                    )}
                  </CardContent>
                </Card>

                {/* ── Plain-English summary ─────────────────────────────── */}
                {(() => {
                  const perp = result.impliedSharePricePerpetuity;
                  const exit = result.impliedSharePriceExitMultiple;
                  const both = [perp, exit].filter((v): v is number => v !== null);
                  if (both.length === 0) return null;
                  const lo = Math.min(...both);
                  const hi = Math.max(...both);
                  const mid = (lo + hi) / 2;
                  return (
                    <Card className="bg-brand-500/[0.04] border-brand-500/25">
                      <CardContent className="p-5">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-1.5">
                          Plain-English summary
                        </p>
                        <p className="text-sm text-surface-200 leading-relaxed">
                          At a WACC of <span className="font-mono font-semibold text-brand-300">{pct(result.wacc)}</span>,
                          this DCF gives an implied share price of roughly{" "}
                          <span className="font-mono font-semibold text-brand-300">${mid.toFixed(2)}</span>
                          {lo !== hi && (
                            <>
                              {" "}— spanning <span className="font-mono">${lo.toFixed(2)}</span> to{" "}
                              <span className="font-mono">${hi.toFixed(2)}</span> across the perpetuity-growth and exit-multiple methods
                            </>
                          )}
                          . Read the FCF projection below to see where the value comes from, then check the
                          sensitivity matrix to see how robust this answer is to the WACC and terminal-growth
                          assumptions you chose.
                        </p>
                      </CardContent>
                    </Card>
                  );
                })()}

                {/* ── FCF Projection Table ──────────────────────────────── */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-brand-400" />
                      FCF Projection
                    </CardTitle>
                    <CardDescription className="text-surface-600 text-xs">All values in $B</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-surface-800">
                            {["Metric", "Year 1", "Year 2", "Year 3", "Year 4", "Year 5"].map((h) => (
                              <th
                                key={h}
                                className="px-3 py-2.5 text-left font-medium text-surface-500 whitespace-nowrap"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(
                            [
                              { label: "Revenue", key: "revenue" as const, highlight: false },
                              { label: "EBITDA", key: "ebitda" as const, highlight: false },
                              { label: "EBIT", key: "ebit" as const, highlight: false },
                              { label: "NOPAT", key: "nopat" as const, highlight: false },
                              { label: "D&A", key: "da" as const, highlight: false },
                              { label: "Capex", key: "capex" as const, highlight: false },
                              { label: "ΔNWC", key: "deltaWorkingCapital" as const, highlight: false },
                              { label: "Free Cash Flow", key: "freeCashFlow" as const, highlight: true },
                              { label: "PV of FCF", key: "presentValue" as const, highlight: true },
                            ] as { label: string; key: keyof (typeof result.projections)[0]; highlight: boolean }[]
                          ).map(({ label, key, highlight }) => (
                            <tr
                              key={label}
                              className={cn(
                                "border-b border-surface-800/50 hover:bg-surface-800/30 transition-colors",
                                highlight && "bg-brand-500/5"
                              )}
                            >
                              <td
                                className={cn(
                                  "px-3 py-2 whitespace-nowrap",
                                  highlight ? "text-surface-200 font-semibold" : "text-surface-500"
                                )}
                              >
                                {label}
                              </td>
                              {result.projections.map((p) => {
                                const val = p[key] as number;
                                return (
                                  <td
                                    key={p.year}
                                    className={cn(
                                      "px-3 py-2 font-mono text-right whitespace-nowrap",
                                      highlight ? "text-brand-300 font-semibold" : "text-surface-300"
                                    )}
                                  >
                                    {formatCompactNumber(val / 1e9)}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* ── Terminal Value ────────────────────────────────────── */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                      <Target className="h-4 w-4 text-brand-400" />
                      Terminal Value
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-surface-800/60 rounded-lg p-4">
                        <p className="text-xs text-surface-500 mb-1">Perpetuity Growth (Gordon)</p>
                        <p className="text-xl font-bold font-mono text-emerald-300">
                          {usd(result.terminalValue.perpetuityGrowthTV)}
                        </p>
                        <p className="text-xs text-surface-600 mt-1">
                          g = {pct(parseFloat(form.terminalGrowthRate) / 100)}
                        </p>
                        <Separator className="bg-surface-700 my-2" />
                        <p className="text-xs text-surface-500">PV of Terminal Value</p>
                        <p className="text-sm font-mono font-semibold text-surface-200">
                          {usd(result.pvTerminalValuePerpetuity)}
                        </p>
                      </div>
                      <div className="bg-surface-800/60 rounded-lg p-4">
                        <p className="text-xs text-surface-500 mb-1">Exit Multiple (EV/EBITDA)</p>
                        <p className="text-xl font-bold font-mono text-blue-300">
                          {usd(result.terminalValue.exitMultipleTV)}
                        </p>
                        <p className="text-xs text-surface-600 mt-1">
                          {form.exitMultiple}x terminal EBITDA
                        </p>
                        <Separator className="bg-surface-700 my-2" />
                        <p className="text-xs text-surface-500">PV of Terminal Value</p>
                        <p className="text-sm font-mono font-semibold text-surface-200">
                          {usd(result.pvTerminalValueExitMultiple)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ── Valuation Summary ─────────────────────────────────── */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-brand-400" />
                      Valuation Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      {/* Perpetuity Method */}
                      <div>
                        <p className="text-xs font-semibold text-surface-400 mb-3 pb-1.5 border-b border-surface-800">
                          Perpetuity Growth Method
                        </p>
                        <div className="space-y-2">
                          {[
                            { label: "PV of FCFs", value: usd(result.pvOfFCFs) },
                            { label: "+ PV of Terminal Value", value: usd(result.pvTerminalValuePerpetuity) },
                            { label: "= Enterprise Value", value: usd(result.enterpriseValuePerpetuity), bold: true },
                            { label: "Less Net Debt", value: usd(-parseFloat(form.netDebt) * 1e9) },
                            { label: "= Equity Value", value: usd(result.equityValuePerpetuity), bold: true },
                            { label: "÷ Shares Outstanding", value: `${form.sharesOutstanding}B` },
                          ].map(({ label, value, bold }) => (
                            <div key={label} className="flex justify-between items-center">
                              <span className={cn("text-xs", bold ? "text-surface-200 font-semibold" : "text-surface-500")}>
                                {label}
                              </span>
                              <span className={cn("font-mono text-xs", bold ? "text-surface-100 font-bold" : "text-surface-300")}>
                                {value}
                              </span>
                            </div>
                          ))}
                          <Separator className="bg-surface-700" />
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-bold text-surface-100">Implied Share Price</span>
                            <span className="text-lg font-bold font-mono text-emerald-300">
                              {sharePrice(result.impliedSharePricePerpetuity)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Exit Multiple Method */}
                      <div>
                        <p className="text-xs font-semibold text-surface-400 mb-3 pb-1.5 border-b border-surface-800">
                          Exit Multiple Method
                        </p>
                        <div className="space-y-2">
                          {[
                            { label: "PV of FCFs", value: usd(result.pvOfFCFs) },
                            { label: "+ PV of Terminal Value", value: usd(result.pvTerminalValueExitMultiple) },
                            { label: "= Enterprise Value", value: usd(result.enterpriseValueExitMultiple), bold: true },
                            { label: "Less Net Debt", value: usd(-parseFloat(form.netDebt) * 1e9) },
                            { label: "= Equity Value", value: usd(result.equityValueExitMultiple), bold: true },
                            { label: "÷ Shares Outstanding", value: `${form.sharesOutstanding}B` },
                          ].map(({ label, value, bold }) => (
                            <div key={label} className="flex justify-between items-center">
                              <span className={cn("text-xs", bold ? "text-surface-200 font-semibold" : "text-surface-500")}>
                                {label}
                              </span>
                              <span className={cn("font-mono text-xs", bold ? "text-surface-100 font-bold" : "text-surface-300")}>
                                {value}
                              </span>
                            </div>
                          ))}
                          <Separator className="bg-surface-700" />
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-bold text-surface-100">Implied Share Price</span>
                            <span className="text-lg font-bold font-mono text-blue-300">
                              {sharePrice(result.impliedSharePriceExitMultiple)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ── FCF Bar Chart ─────────────────────────────────────── */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-brand-400" />
                      Projected Free Cash Flows
                    </CardTitle>
                    <CardDescription className="text-surface-600 text-xs">FCF and discounted PV by year ($B)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart
                        data={fcfChartData}
                        margin={{ top: 4, right: 16, bottom: 4, left: 8 }}
                        barGap={4}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis
                          dataKey="year"
                          tickFormatter={(v) => `Y${v}`}
                          tick={{ fill: "#64748b", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={(v) => `$${v}B`}
                          tick={{ fill: "#64748b", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          width={52}
                        />
                        <RechartsTooltip content={<FCFTooltip />} />
                        <Legend
                          wrapperStyle={{ fontSize: 11, color: "#94a3b8", paddingTop: 8 }}
                        />
                        <Bar dataKey="FCF" name="Free Cash Flow" fill="#6366f1" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="PV" name="PV of FCF" fill="#818cf8" radius={[3, 3, 0, 0]} opacity={0.7} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* ── Sensitivity Matrix ────────────────────────────────── */}
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                      <Layers className="h-4 w-4 text-brand-400" />
                      Sensitivity Matrix — Implied Share Price
                    </CardTitle>
                    <CardDescription className="text-surface-600 text-xs">
                      Rows: {result.sensitivityMatrix.rowLabel} &nbsp;|&nbsp; Cols: {result.sensitivityMatrix.colLabel}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-surface-800">
                            <th className="px-3 py-2.5 text-left text-surface-600 font-medium whitespace-nowrap">
                              WACC \ {result.sensitivityMatrix.colLabel}
                            </th>
                            {result.sensitivityMatrix.colValues.map((cv) => (
                              <th
                                key={cv}
                                className="px-3 py-2.5 text-center text-surface-500 font-medium whitespace-nowrap"
                              >
                                {result.sensitivityMatrix.colLabel === "Exit Multiple"
                                  ? `${cv.toFixed(1)}x`
                                  : `${(cv * 100).toFixed(1)}%`}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {result.sensitivityMatrix.rowValues.map((rv, ri) => (
                            <tr key={rv} className="border-b border-surface-800/40">
                              <td className="px-3 py-2 text-surface-500 font-mono whitespace-nowrap font-medium">
                                {(rv * 100).toFixed(2)}%
                              </td>
                              {result.sensitivityMatrix.values[ri].map((cell, ci) => (
                                <td key={ci} className="px-3 py-2 text-center">
                                  <span
                                    className={cn(
                                      "inline-block px-2 py-0.5 rounded text-[11px] font-mono font-semibold",
                                      sensitivityColor(cell, matrixMin, matrixMax)
                                    )}
                                  >
                                    {isFinite(cell) ? `$${formatNumber(cell, 2)}` : "—"}
                                  </span>
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* ── Football Field Chart ──────────────────────────────── */}
                {footballFieldData.length > 0 && (
                  <Card className="bg-surface-900 border-surface-800">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm text-surface-200 flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-brand-400" />
                        Football Field — Implied Share Price Ranges
                      </CardTitle>
                      <CardDescription className="text-surface-600 text-xs">
                        ±15% around point estimates; sensitivity range shown for matrix min/max
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-2">
                      {footballFieldData.map((item, idx) => {
                        const allMids = footballFieldData.map((d) => d.mid);
                        const globalMin = Math.min(...footballFieldData.map((d) => d.low));
                        const globalMax = Math.max(...footballFieldData.map((d) => d.high));
                        const range = globalMax - globalMin || 1;
                        const leftPct = ((item.low - globalMin) / range) * 100;
                        const widthPct = ((item.high - item.low) / range) * 100;
                        const midPct = ((item.mid - globalMin) / range) * 100;

                        const colors = [
                          "bg-brand-500/30 border-brand-500/50",
                          "bg-emerald-500/30 border-emerald-500/50",
                          "bg-blue-500/30 border-blue-500/50",
                        ];
                        const midColors = ["bg-brand-400", "bg-emerald-400", "bg-blue-400"];

                        return (
                          <div key={idx}>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-xs text-surface-400 font-medium">{item.method}</span>
                              <span className="text-xs font-mono text-surface-300">
                                {sharePrice(item.low)} – {sharePrice(item.high)}
                              </span>
                            </div>
                            <div className="relative h-8 bg-surface-800 rounded-md overflow-hidden">
                              {/* Bar */}
                              <div
                                className={cn("absolute top-1 bottom-1 rounded border", colors[idx % colors.length])}
                                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              />
                              {/* Mid marker */}
                              <div
                                className={cn("absolute top-0 bottom-0 w-0.5", midColors[idx % midColors.length])}
                                style={{ left: `${midPct}%` }}
                              />
                              {/* Mid label */}
                              <div
                                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-[10px] font-mono font-bold text-white"
                                style={{ left: `${midPct}%` }}
                              >
                                {sharePrice(item.mid)}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {/* X-axis labels */}
                      {footballFieldData.length > 0 && (() => {
                        const globalMin = Math.min(...footballFieldData.map((d) => d.low));
                        const globalMax = Math.max(...footballFieldData.map((d) => d.high));
                        const ticks = Array.from({ length: 5 }, (_, i) =>
                          globalMin + (i * (globalMax - globalMin)) / 4
                        );
                        return (
                          <div className="flex justify-between mt-1 px-0.5">
                            {ticks.map((t, i) => (
                              <span key={i} className="text-[10px] text-surface-600 font-mono">
                                {sharePrice(t)}
                              </span>
                            ))}
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>
                )}
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
