"use client";

import * as React from "react";
import { Activity, Plus, Trash2 } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ReferenceLine,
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
import { computeDuration, priceApproximation, priceBond } from "@/lib/finance";
import type { DurationResult, CompoundingFrequency } from "@/lib/finance";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import { BondWorkflowStrip } from "@/components/dashboard/bond-workflow-strip";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { InfoTip } from "@/components/ui/info-tip";
import { useBondState, bondHref, type BondFrequency } from "@/lib/hooks/use-bond-state";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

// ── Constants ─────────────────────────────────────────────────────────────────

const FREQUENCY_OPTIONS: { label: string; value: CompoundingFrequency }[] = [
  { label: "Annual", value: 1 },
  { label: "Semi-Annual", value: 2 },
  { label: "Quarterly", value: 4 },
];

const YIELD_SHIFTS_BPS = [-300, -200, -100, -50, 50, 100, 200, 300];

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildCashFlows(
  couponRate: number,
  faceValue: number,
  periods: number,
  frequency: number
): { cashFlows: number[]; times: number[] } {
  const coupon = (couponRate * faceValue) / frequency;
  const cashFlows: number[] = [];
  const times: number[] = [];
  for (let t = 1; t <= periods; t++) {
    cashFlows.push(t === periods ? coupon + faceValue : coupon);
    times.push(t / frequency);
  }
  return { cashFlows, times };
}

function buildPriceYieldCurve(
  couponRate: number,
  faceValue: number,
  periods: number,
  frequency: CompoundingFrequency,
  baseYtm: number
): { ytm: number; price: number; durationApprox: number; dcApprox: number }[] {
  const { cashFlows, times } = buildCashFlows(couponRate, faceValue, periods, frequency);
  const baseDur = computeDuration({ cashFlows, times, yield: baseYtm, frequency });

  const points = [];
  for (let ytmPct = 0.5; ytmPct <= 15.0; ytmPct += 0.25) {
    try {
      const y = ytmPct / 100;
      const res = priceBond({ couponRate, faceValue, frequency, periods, ytm: y });
      const dy = y - baseYtm;
      const durApprox = baseDur.price * (1 - baseDur.modifiedDuration * dy);
      const dcApprox = baseDur.price * (1 - baseDur.modifiedDuration * dy + 0.5 * baseDur.convexity * dy * dy);
      points.push({ ytm: ytmPct, price: res.dirtyPrice, durationApprox: durApprox, dcApprox });
    } catch {
      // skip
    }
  }
  return points;
}

// ── Bond Input Form ───────────────────────────────────────────────────────────

interface BondFormProps {
  label: string;
  color: string;
  values: { coupon: string; face: string; maturity: string; frequency: CompoundingFrequency; ytm: string };
  onChange: (field: string, value: string | CompoundingFrequency) => void;
  onCalculate: () => void;
}

function BondForm({ label, color, values, onChange, onCalculate }: BondFormProps) {
  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ background: color }} />
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {[
          { label: "Coupon Rate (%)", field: "coupon", step: "0.1", min: "0" },
          { label: "Face Value ($)", field: "face", step: "100", min: "1" },
          { label: "Maturity (years)", field: "maturity", step: "1", min: "0.5" },
          { label: "YTM (%)", field: "ytm", step: "0.1", min: "0.1" },
        ].map((f) => (
          <div key={f.field}>
            <label className="text-xs text-surface-500 mb-1.5 block">{f.label}</label>
            <Input
              value={values[f.field as keyof typeof values] as string}
              onChange={(e) => onChange(f.field, e.target.value)}
              type="number"
              step={f.step}
              min={f.min}
              className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-sm"
            />
          </div>
        ))}
        <div>
          <label className="text-xs text-surface-500 mb-1.5 block">Frequency</label>
          <Select
            value={String(values.frequency)}
            onValueChange={(v) => onChange("frequency", Number(v) as CompoundingFrequency)}
          >
            <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-surface-800 border-surface-700">
              {FREQUENCY_OPTIONS.map((o) => (
                <SelectItem
                  key={o.value}
                  value={String(o.value)}
                  className="text-surface-200 focus:bg-surface-700 text-xs"
                >
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          onClick={onCalculate}
          className="w-full gap-2 mt-1"
          style={{ background: color }}
        >
          <Activity className="h-4 w-4" />
          Calculate
        </Button>
      </CardContent>
    </Card>
  );
}

// ── Duration Results Card ─────────────────────────────────────────────────────

function DurationResultsCard({
  label,
  color,
  result,
}: {
  label: string;
  color: string;
  result: DurationResult;
}) {
  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Macaulay Duration", value: `${result.macaulayDuration.toFixed(4)} yrs`, accent: true },
            { label: "Modified Duration", value: `${result.modifiedDuration.toFixed(4)} yrs`, accent: true },
            { label: "Dollar Duration", value: formatCurrency(result.dollarDuration), accent: false },
            { label: "Convexity", value: result.convexity.toFixed(4), accent: false },
            { label: "Price", value: formatCurrency(result.price), accent: false },
            { label: "DV01", value: formatCurrency(result.modifiedDuration * result.price * 0.0001), accent: false },
          ].map((item) => (
            <div key={item.label} className="bg-surface-800/50 rounded-lg p-3">
              <p className="text-xs text-surface-500 mb-1">{item.label}</p>
              <p
                className={cn(
                  "font-mono text-sm font-bold",
                  item.accent ? "text-accent-300" : "text-surface-200"
                )}
              >
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Sensitivity Table ─────────────────────────────────────────────────────────

function SensitivityTable({
  label,
  color,
  durationResult,
  couponRate,
  faceValue,
  periods,
  frequency,
  baseYtm,
}: {
  label: string;
  color: string;
  durationResult: DurationResult;
  couponRate: number;
  faceValue: number;
  periods: number;
  frequency: CompoundingFrequency;
  baseYtm: number;
}) {
  const rows = YIELD_SHIFTS_BPS.map((bps) => {
    const dy = bps / 10000;
    const newYtm = baseYtm + dy;
    let exactPrice: number | undefined;
    try {
      const res = priceBond({ couponRate, faceValue, frequency, periods, ytm: newYtm });
      exactPrice = res.dirtyPrice;
    } catch {
      exactPrice = undefined;
    }
    const approx = priceApproximation(durationResult, dy, exactPrice);
    return { bps, ...approx, exactPrice };
  });

  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-surface-200 flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
          {label} — Yield Sensitivity
        </CardTitle>
        <CardDescription className="text-surface-500 text-xs">
          Price approximations vs exact repricing for parallel yield shifts.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-surface-800">
                {["Δ Yield (bps)", "Duration Only", "Dur + Convexity", "Exact Price", "Dur Error", "DC Error"].map(
                  (h) => (
                    <th key={h} className="px-3 py-2.5 font-medium text-surface-500 text-right first:text-left">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const durErr = row.exactPrice !== undefined
                  ? row.durationApproximation - row.exactPrice
                  : null;
                const dcErr = row.exactPrice !== undefined
                  ? row.durationConvexityApproximation - row.exactPrice
                  : null;

                return (
                  <tr
                    key={row.bps}
                    className={cn(
                      "border-b border-surface-800/60 hover:bg-surface-800/30 transition-colors",
                      row.bps === 0 && "bg-accent-600/5"
                    )}
                  >
                    <td className={cn("px-3 py-2 font-mono font-medium", row.bps > 0 ? "text-red-400" : "text-emerald-400")}>
                      {row.bps > 0 ? "+" : ""}{row.bps}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-surface-300">
                      {formatCurrency(row.durationApproximation)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-surface-300">
                      {formatCurrency(row.durationConvexityApproximation)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-accent-300 font-semibold">
                      {row.exactPrice !== undefined ? formatCurrency(row.exactPrice) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-surface-500">
                      {durErr !== null ? formatCurrency(Math.abs(durErr)) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-surface-500">
                      {dcErr !== null ? formatCurrency(Math.abs(dcErr)) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

interface BondFormValues {
  coupon: string;
  face: string;
  maturity: string;
  frequency: CompoundingFrequency;
  ytm: string;
}

const DEFAULT_BOND_1: BondFormValues = {
  coupon: "5",
  face: "1000",
  maturity: "10",
  frequency: 2,
  ytm: "4.5",
};

const DEFAULT_BOND_2: BondFormValues = {
  coupon: "2",
  face: "1000",
  maturity: "20",
  frequency: 2,
  ytm: "4.5",
};

export default function DurationConvexityPage() {
  return (
    <React.Suspense fallback={null}>
      <DurationConvexityPageInner />
    </React.Suspense>
  );
}

function DurationConvexityPageInner() {
  const { bond: sharedBond, setBond: setSharedBond } = useBondState();

  // Bond 1 hydrates from the shared bond (carry-forward from Pricer/YTM).
  const [bond1, setBond1] = React.useState<BondFormValues>(() => ({
    coupon: (sharedBond.couponRate * 100).toString(),
    face: sharedBond.faceValue.toString(),
    maturity: sharedBond.maturityYears.toString(),
    frequency: sharedBond.frequency,
    ytm: sharedBond.ytm !== undefined ? (sharedBond.ytm * 100).toString() : "4.5",
  }));
  const [bond2, setBond2] = React.useState<BondFormValues>(DEFAULT_BOND_2);
  const [showBond2, setShowBond2] = React.useState(false);

  const [result1, setResult1] = React.useState<DurationResult | null>(null);
  const [result2, setResult2] = React.useState<DurationResult | null>(null);
  const [priceYieldData1, setPriceYieldData1] = React.useState<ReturnType<typeof buildPriceYieldCurve>>([]);
  const [priceYieldData2, setPriceYieldData2] = React.useState<ReturnType<typeof buildPriceYieldCurve>>([]);
  const [error1, setError1] = React.useState("");
  const [error2, setError2] = React.useState("");

  const calcBond = (
    values: BondFormValues,
    setResult: (r: DurationResult | null) => void,
    setCurve: (d: ReturnType<typeof buildPriceYieldCurve>) => void,
    setError: (e: string) => void,
    isPrimary: boolean = false
  ) => {
    setError("");
    try {
      const cr = parseFloat(values.coupon) / 100;
      const fv = parseFloat(values.face);
      const mat = parseFloat(values.maturity);
      const ytm = parseFloat(values.ytm) / 100;

      if (isNaN(cr) || isNaN(fv) || isNaN(mat) || isNaN(ytm)) {
        setError("All fields must be valid numbers.");
        return;
      }
      if (fv <= 0 || mat <= 0) { setError("Face value and maturity must be positive."); return; }

      const periods = Math.round(mat * values.frequency);
      const { cashFlows, times } = buildCashFlows(cr, fv, periods, values.frequency);

      const dur = computeDuration({ cashFlows, times, yield: ytm, frequency: values.frequency });
      setResult(dur);

      const curve = buildPriceYieldCurve(cr, fv, periods, values.frequency, ytm);
      setCurve(curve);

      // Bond 1 is the carry-forward bond.
      if (isPrimary) {
        setSharedBond({
          couponRate: cr,
          faceValue: fv,
          maturityYears: mat,
          frequency: values.frequency as BondFrequency,
          ytm,
        });
      }
    } catch (e: any) {
      setError(e?.message ?? "Calculation error.");
    }
  };

  const handleBond1Change = (field: string, value: string | CompoundingFrequency) => {
    setBond1((prev) => ({ ...prev, [field]: value }));
  };

  const handleBond2Change = (field: string, value: string | CompoundingFrequency) => {
    setBond2((prev) => ({ ...prev, [field]: value }));
  };

  // Combined chart data
  const combinedChartData = React.useMemo(() => {
    const yMap = new Map<number, { ytm: number; price1?: number; price2?: number; dur1?: number; dc1?: number }>();
    for (const p of priceYieldData1) {
      yMap.set(p.ytm, { ytm: p.ytm, price1: p.price, dur1: p.durationApprox, dc1: p.dcApprox });
    }
    for (const p of priceYieldData2) {
      const existing = yMap.get(p.ytm) ?? { ytm: p.ytm };
      yMap.set(p.ytm, { ...existing, price2: p.price });
    }
    return [...yMap.values()].sort((a, b) => a.ytm - b.ytm);
  }, [priceYieldData1, priceYieldData2]);

  const ytm1 = parseFloat(bond1.ytm);
  const ytm2 = parseFloat(bond2.ytm);

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-xl mx-auto px-6 py-8 space-y-6">
        <BondWorkflowStrip />

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Activity className="h-5 w-5 text-accent-400" />
              <h1 className="text-2xl font-bold text-surface-50">Duration & Convexity</h1>
            </div>
            <p className="text-surface-500 text-sm">
              Measure interest rate sensitivity using Macaulay, modified duration, and convexity.
            </p>
          </div>

          <Button
            onClick={() => setShowBond2(!showBond2)}
            variant="outline"
            className={cn(
              "border-surface-700 text-surface-400 hover:text-surface-100 gap-2",
              showBond2 && "border-blue-500/40 text-blue-400"
            )}
          >
            {showBond2 ? (
              <>
                <Trash2 className="h-4 w-4" />
                Remove Bond 2
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Compare Bond 2
              </>
            )}
          </Button>
        </div>

        <ConceptCard
          what="Duration is the weighted-average time to receive a bond's cash flows. Convexity is the curvature correction that makes duration's straight-line price estimate more accurate."
          why="A bond with modified duration of 7 loses ~7% of its price when yields rise 1%. Pension funds match duration to liabilities; traders hedge interest-rate risk one DV01 at a time. This is how the bond market measures rate exposure."
          howToRead={
            <>
              The big numbers — modified duration, convexity, DV01 — are the headline risk measures.
              The sensitivity table below shows how the duration-only and duration+convexity approximations
              diverge from the exact reprice as yields shift further from current. Convexity always helps
              the bondholder (it's positive for vanilla bonds).
            </>
          }
          learnMoreSlug="modified-duration"
          defaultOpen={false}
        />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Bond 1 Input */}
          <div className="lg:col-span-1 space-y-4">
            <BondForm
              label="Bond 1"
              color="#6366f1"
              values={bond1}
              onChange={handleBond1Change}
              onCalculate={() =>
                calcBond(bond1, setResult1, setPriceYieldData1, setError1, true)
              }
            />
            {error1 && <p className="text-red-400 text-xs">{error1}</p>}

            {/* Bond 2 Input */}
            {showBond2 && (
              <>
                <BondForm
                  label="Bond 2"
                  color="#22c55e"
                  values={bond2}
                  onChange={handleBond2Change}
                  onCalculate={() =>
                    calcBond(bond2, setResult2, setPriceYieldData2, setError2)
                  }
                />
                {error2 && <p className="text-red-400 text-xs">{error2}</p>}
              </>
            )}
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-3 space-y-6">
            {/* Duration Results */}
            <div className={cn("grid gap-4", showBond2 && result2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1")}>
              {result1 && (
                <DurationResultsCard label="Bond 1" color="#6366f1" result={result1} />
              )}
              {showBond2 && result2 && (
                <DurationResultsCard label="Bond 2" color="#22c55e" result={result2} />
              )}
            </div>

            {/* Price-Yield Curve */}
            {(priceYieldData1.length > 0 || priceYieldData2.length > 0) && (
              <Card className="bg-surface-900 border-surface-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base text-surface-200">Price–Yield Curve with Tangent Line</CardTitle>
                  <CardDescription className="text-surface-500 text-xs">
                    The solid lines show exact prices; dashed lines show the duration-only linear approximation from the current YTM.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={combinedChartData} margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis
                        dataKey="ytm"
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => `$${v.toFixed(0)}`}
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={60}
                      />
                      <RechartsTooltip
                        contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
                        labelStyle={{ color: "#94a3b8", fontSize: 11 }}
                        itemStyle={{ fontSize: 11 }}
                        formatter={(value, name) => [formatCurrency(Number(value)), String(name)]}
                        labelFormatter={(l) => `YTM: ${l}%`}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                        formatter={(v) => <span style={{ color: "#94a3b8" }}>{v}</span>}
                      />
                      {result1 && (
                        <ReferenceLine
                          x={ytm1}
                          stroke="#6366f1"
                          strokeDasharray="4 4"
                          strokeOpacity={0.5}
                        />
                      )}
                      {result2 && showBond2 && (
                        <ReferenceLine
                          x={ytm2}
                          stroke="#22c55e"
                          strokeDasharray="4 4"
                          strokeOpacity={0.5}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="price1"
                        name="Bond 1 (Exact)"
                        stroke="#6366f1"
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="dur1"
                        name="Bond 1 (Duration Approx)"
                        stroke="#6366f1"
                        strokeWidth={1.5}
                        strokeDasharray="5 3"
                        dot={false}
                        connectNulls
                      />
                      {showBond2 && (
                        <Line
                          type="monotone"
                          dataKey="price2"
                          name="Bond 2 (Exact)"
                          stroke="#22c55e"
                          strokeWidth={2}
                          dot={false}
                          connectNulls
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Sensitivity Tables */}
            {result1 && (
              <SensitivityTable
                label="Bond 1"
                color="#6366f1"
                durationResult={result1}
                couponRate={parseFloat(bond1.coupon) / 100}
                faceValue={parseFloat(bond1.face)}
                periods={Math.round(parseFloat(bond1.maturity) * bond1.frequency)}
                frequency={bond1.frequency}
                baseYtm={parseFloat(bond1.ytm) / 100}
              />
            )}

            {showBond2 && result2 && (
              <SensitivityTable
                label="Bond 2"
                color="#22c55e"
                durationResult={result2}
                couponRate={parseFloat(bond2.coupon) / 100}
                faceValue={parseFloat(bond2.face)}
                periods={Math.round(parseFloat(bond2.maturity) * bond2.frequency)}
                frequency={bond2.frequency}
                baseYtm={parseFloat(bond2.ytm) / 100}
              />
            )}

            {!result1 && (
              <Card className="bg-surface-900 border-surface-800 border-dashed">
                <CardContent className="flex items-center justify-center py-20">
                  <div className="text-center">
                    <Activity className="h-10 w-10 text-surface-700 mx-auto mb-3" />
                    <p className="text-surface-500 text-sm">Enter bond parameters and click Calculate</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {result1 && (
              <Card className="bg-surface-900 border-surface-800">
                <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
                  <p className="text-xs text-surface-400">
                    Continue with Bond 1:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Link
                      href={bondHref("/dashboard/bonds/pricer", {
                        couponRate: parseFloat(bond1.coupon) / 100,
                        faceValue: parseFloat(bond1.face),
                        maturityYears: parseFloat(bond1.maturity),
                        frequency: bond1.frequency as BondFrequency,
                        ytm: parseFloat(bond1.ytm) / 100,
                      })}
                      className="inline-flex items-center gap-1 rounded-md border border-brand-500/25 bg-brand-500/10 px-2 py-1 text-[11px] font-medium text-brand-300 hover:bg-brand-500/20 hover:text-brand-200 transition-colors"
                    >
                      Re-price Exact <ArrowRight size={11} />
                    </Link>
                    <Link
                      href={bondHref("/dashboard/bonds/ytm", {
                        couponRate: parseFloat(bond1.coupon) / 100,
                        faceValue: parseFloat(bond1.face),
                        maturityYears: parseFloat(bond1.maturity),
                        frequency: bond1.frequency as BondFrequency,
                        ytm: parseFloat(bond1.ytm) / 100,
                      })}
                      className="inline-flex items-center gap-1 rounded-md border border-brand-500/25 bg-brand-500/10 px-2 py-1 text-[11px] font-medium text-brand-300 hover:bg-brand-500/20 hover:text-brand-200 transition-colors"
                    >
                      Solve YTM <ArrowRight size={11} />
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
