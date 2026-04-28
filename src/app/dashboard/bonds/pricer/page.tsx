"use client";

import * as React from "react";
import {
  Calculator,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  Cell,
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
import { priceBond } from "@/lib/finance";
import type { BondPriceResult, BondCashFlow, CompoundingFrequency } from "@/lib/finance";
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

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildPriceYieldCurve(
  couponRate: number,
  faceValue: number,
  periods: number,
  frequency: CompoundingFrequency
): { ytm: number; price: number }[] {
  const points: { ytm: number; price: number }[] = [];
  for (let ytmPct = 0.5; ytmPct <= 15.0; ytmPct += 0.5) {
    try {
      const res = priceBond({
        couponRate,
        faceValue,
        frequency,
        periods,
        ytm: ytmPct / 100,
      });
      points.push({ ytm: ytmPct, price: res.dirtyPrice });
    } catch {
      // skip
    }
  }
  return points;
}

// ── Tooltip components ────────────────────────────────────────────────────────

function PriceYieldTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-surface-400">YTM: {payload[0]?.payload?.ytm?.toFixed(1)}%</p>
      <p className="text-surface-100 font-semibold">
        Price: {formatCurrency(payload[0]?.value ?? 0)}
      </p>
    </div>
  );
}

function CashFlowTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload as BondCashFlow;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-surface-400">Period {d?.period}</p>
      <p className="text-surface-200">Cash Flow: {formatCurrency(d?.cashFlow ?? 0)}</p>
      <p className="text-surface-200">PV: {formatCurrency(d?.presentValue ?? 0)}</p>
      <p className="text-surface-500">DF: {(d?.discountFactor ?? 0).toFixed(6)}</p>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function BondPricerPage() {
  return (
    <React.Suspense fallback={null}>
      <BondPricerPageInner />
    </React.Suspense>
  );
}

function BondPricerPageInner() {
  const { bond, setBond } = useBondState();

  // Form fields are *strings* so the user can type freely (including
  // partial entries like "4."). They re-hydrate from the shared bond.
  const [couponRate, setCouponRate] = React.useState(() =>
    (bond.couponRate * 100).toString()
  );
  const [faceValue, setFaceValue] = React.useState(() => bond.faceValue.toString());
  const [maturity, setMaturity] = React.useState(() => bond.maturityYears.toString());
  const [frequency, setFrequency] = React.useState<CompoundingFrequency>(bond.frequency);
  const [ytm, setYtm] = React.useState(() =>
    bond.ytm !== undefined ? (bond.ytm * 100).toString() : "4.5"
  );

  const [result, setResult] = React.useState<BondPriceResult | null>(null);
  const [priceYieldData, setPriceYieldData] = React.useState<{ ytm: number; price: number }[]>([]);
  const [error, setError] = React.useState("");

  const handleCalculate = () => {
    setError("");
    try {
      const cr = parseFloat(couponRate) / 100;
      const fv = parseFloat(faceValue);
      const mat = parseFloat(maturity);
      const y = parseFloat(ytm) / 100;

      if (isNaN(cr) || isNaN(fv) || isNaN(mat) || isNaN(y)) {
        setError("All fields must be valid numbers.");
        return;
      }
      if (fv <= 0) { setError("Face value must be positive."); return; }
      if (mat <= 0) { setError("Maturity must be positive."); return; }

      const periods = Math.round(mat * frequency) as number;
      const res = priceBond({ couponRate: cr, faceValue: fv, frequency, periods, ytm: y });
      setResult(res);

      const curve = buildPriceYieldCurve(cr, fv, periods, frequency);
      setPriceYieldData(curve);

      // Carry this bond forward to other rates pages via URL params.
      setBond({
        couponRate: cr,
        faceValue: fv,
        maturityYears: mat,
        frequency: frequency as BondFrequency,
        ytm: y,
        marketPrice: res.dirtyPrice,
      });
    } catch (e: any) {
      setError(e?.message ?? "Calculation error.");
    }
  };

  // Build a snapshot of the current form-state as a SharedBond, used to
  // craft Send-to-→ links even when the user hasn't pressed Calculate yet.
  const currentBondSnapshot: SharedBond = React.useMemo(() => {
    const cr = parseFloat(couponRate) / 100;
    const fv = parseFloat(faceValue);
    const mat = parseFloat(maturity);
    const y = parseFloat(ytm) / 100;
    return {
      couponRate: !isNaN(cr) ? cr : bond.couponRate,
      faceValue: !isNaN(fv) ? fv : bond.faceValue,
      maturityYears: !isNaN(mat) ? mat : bond.maturityYears,
      frequency: frequency as BondFrequency,
      ytm: !isNaN(y) ? y : undefined,
      marketPrice: result?.dirtyPrice,
    };
  }, [couponRate, faceValue, maturity, ytm, frequency, result, bond]);

  const priceLabel = React.useMemo(() => {
    if (!result) return null;
    const fv = parseFloat(faceValue);
    const price = result.dirtyPrice;
    if (Math.abs(price - fv) < 0.01) return { text: "Par", color: "text-surface-400", icon: Minus };
    if (price > fv) return { text: "Premium", color: "text-emerald-400", icon: TrendingUp };
    return { text: "Discount", color: "text-red-400", icon: TrendingDown };
  }, [result, faceValue]);

  const ytmNum = parseFloat(ytm);

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-xl mx-auto px-6 py-8 space-y-6">
        <BondWorkflowStrip />

        {/* Page Header */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Calculator className="h-5 w-5 text-accent-400" />
            <h1 className="text-2xl font-bold text-surface-50">Bond Pricer</h1>
          </div>
          <p className="text-surface-500 text-sm">
            Compute the fair value, cash flows, and price-yield relationship of a fixed-rate coupon bond.
          </p>
        </div>

        <ConceptCard
          what="A bond's price is the present value of every coupon payment plus the face-value repayment, all discounted back at the yield to maturity."
          why="If the bond's coupon rate matches market yields, it trades at par ($1,000). Higher coupon → premium; lower coupon → discount. This is the first chapter of the rates story — every other tool here builds on it."
          howToRead={
            <>
              Enter a bond's terms on the left and click <em>Calculate</em>. Then read the cash-flow timeline,
              the present-value table, and the price-yield curve on the right. Use the Send-to chips below the
              result to carry this same bond into the YTM solver, the duration calculator, or onto the live curve.
            </>
          }
          learnMoreSlug="bond-price"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input Card */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-surface-200">Bond Parameters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-xs text-surface-500 mb-1.5 flex items-center gap-1">
                    Coupon Rate (%)
                    <InfoTip learnMoreSlug="coupon-rate">
                      The fixed annual interest rate the bond pays on its face value. A 5% coupon on $1,000 face pays $50/year.
                    </InfoTip>
                  </label>
                  <Input
                    value={couponRate}
                    onChange={(e) => setCouponRate(e.target.value)}
                    type="number"
                    step="0.1"
                    min="0"
                    className="bg-surface-800 border-surface-700 text-surface-100"
                  />
                </div>
                <div>
                  <label className="text-xs text-surface-500 mb-1.5 flex items-center gap-1">
                    Face Value ($)
                    <InfoTip learnMoreSlug="face-value">
                      The dollar amount the issuer repays at maturity. Typically $1,000 for U.S. Treasury and corporate notes.
                    </InfoTip>
                  </label>
                  <Input
                    value={faceValue}
                    onChange={(e) => setFaceValue(e.target.value)}
                    type="number"
                    step="100"
                    min="1"
                    className="bg-surface-800 border-surface-700 text-surface-100"
                  />
                </div>
                <div>
                  <label className="text-xs text-surface-500 mb-1.5 flex items-center gap-1">
                    Maturity (years)
                    <InfoTip learnMoreSlug="maturity">
                      How many years until the bond's face value is repaid. Treasury notes are 2–10y, bonds are 20–30y.
                    </InfoTip>
                  </label>
                  <Input
                    value={maturity}
                    onChange={(e) => setMaturity(e.target.value)}
                    type="number"
                    step="1"
                    min="0.5"
                    className="bg-surface-800 border-surface-700 text-surface-100"
                  />
                </div>
                <div>
                  <label className="text-xs text-surface-500 mb-1.5 flex items-center gap-1">
                    Payment Frequency
                    <InfoTip learnMoreSlug="coupon-frequency">
                      How often the coupon is paid each year. U.S. Treasuries and most corporates pay semi-annually.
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
                <div>
                  <label className="text-xs text-surface-500 mb-1.5 flex items-center gap-1">
                    YTM (%)
                    <InfoTip learnMoreSlug="yield-to-maturity">
                      The total annualized return if you hold the bond to maturity — its IRR. The discount rate that makes the cash-flow PVs equal the price.
                    </InfoTip>
                  </label>
                  <Input
                    value={ytm}
                    onChange={(e) => setYtm(e.target.value)}
                    type="number"
                    step="0.1"
                    min="0.1"
                    className="bg-surface-800 border-surface-700 text-surface-100"
                  />
                </div>

                {error && <p className="text-red-400 text-xs">{error}</p>}

                <Button
                  onClick={handleCalculate}
                  className="w-full bg-accent-600 hover:bg-accent-700 text-white gap-2 mt-2"
                >
                  <Calculator className="h-4 w-4" />
                  Calculate
                </Button>
              </CardContent>
            </Card>

            {/* Results Card */}
            {result && priceLabel && (
              <Card className="bg-surface-900 border-surface-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base text-surface-200 flex items-center justify-between">
                    <span>Pricing Results</span>
                    <Badge
                      className={cn(
                        "text-xs border-0",
                        priceLabel.text === "Premium"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : priceLabel.text === "Discount"
                          ? "bg-red-500/15 text-red-400"
                          : "bg-surface-700 text-surface-400"
                      )}
                    >
                      {priceLabel.text}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { label: "Dirty Price", value: formatCurrency(result.dirtyPrice), highlight: true },
                    { label: "Clean Price", value: formatCurrency(result.cleanPrice), highlight: false },
                    { label: "Accrued Interest", value: formatCurrency(result.accruedInterest), highlight: false },
                    { label: "Face Value", value: formatCurrency(parseFloat(faceValue)), highlight: false },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <span className="text-xs text-surface-500">{item.label}</span>
                      <span
                        className={cn(
                          "font-mono text-sm font-semibold",
                          item.highlight ? "text-accent-300" : "text-surface-300"
                        )}
                      >
                        {item.value}
                      </span>
                    </div>
                  ))}
                  <Separator className="bg-surface-800" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-surface-500">Price / Par</span>
                    <span className={cn("font-mono text-sm font-semibold", priceLabel.color)}>
                      {((result.dirtyPrice / parseFloat(faceValue)) * 100).toFixed(2)}
                    </span>
                  </div>

                  {/* Send-to chips — carry this bond into the next chapter. */}
                  <Separator className="bg-surface-800" />
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600">
                      Continue with this bond
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Link
                        href={bondHref("/dashboard/bonds/ytm", currentBondSnapshot)}
                        className="inline-flex items-center gap-1 rounded-md border border-brand-500/25 bg-brand-500/10 px-2 py-1 text-[11px] font-medium text-brand-300 hover:bg-brand-500/20 hover:text-brand-200 transition-colors"
                      >
                        Solve YTM <ArrowRight size={11} />
                      </Link>
                      <Link
                        href={bondHref("/dashboard/bonds/duration-convexity", currentBondSnapshot)}
                        className="inline-flex items-center gap-1 rounded-md border border-brand-500/25 bg-brand-500/10 px-2 py-1 text-[11px] font-medium text-brand-300 hover:bg-brand-500/20 hover:text-brand-200 transition-colors"
                      >
                        Compute Duration <ArrowRight size={11} />
                      </Link>
                      <Link
                        href="/dashboard/rates/curve"
                        className="inline-flex items-center gap-1 rounded-md border border-surface-700 bg-surface-800/60 px-2 py-1 text-[11px] font-medium text-surface-300 hover:bg-surface-800 hover:text-surface-100 transition-colors"
                      >
                        View Curve <ArrowRight size={11} />
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Charts + Table */}
          <div className="lg:col-span-2 space-y-6">
            {/* Price-Yield Curve */}
            {priceYieldData.length > 0 && (
              <Card className="bg-surface-900 border-surface-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base text-surface-200">Price–Yield Curve</CardTitle>
                  <CardDescription className="text-surface-500 text-xs">
                    Bond price as a function of YTM. Vertical line marks the current YTM.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={priceYieldData} margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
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
                      <RechartsTooltip content={<PriceYieldTooltip />} />
                      <ReferenceLine
                        x={ytmNum}
                        stroke="#818cf8"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                        label={{ value: `YTM ${ytmNum}%`, fill: "#818cf8", fontSize: 10, position: "top" }}
                      />
                      <Line
                        type="monotone"
                        dataKey="price"
                        stroke="#6366f1"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4, fill: "#6366f1" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Cash Flow Timeline */}
            {result && (
              <Card className="bg-surface-900 border-surface-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base text-surface-200">Cash Flow Timeline</CardTitle>
                  <CardDescription className="text-surface-500 text-xs">
                    Coupon and principal cash flows by period. Final bar includes face value.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart
                      data={result.cashFlowTable}
                      margin={{ top: 4, right: 16, bottom: 4, left: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis
                        dataKey="period"
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        label={{ value: "Period", fill: "#64748b", fontSize: 10, position: "insideBottom", offset: -2 }}
                      />
                      <YAxis
                        tickFormatter={(v) => `$${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`}
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={56}
                      />
                      <RechartsTooltip content={<CashFlowTooltip />} />
                      <Bar dataKey="cashFlow" radius={[2, 2, 0, 0]}>
                        {result.cashFlowTable.map((entry, index) => (
                          <Cell
                            key={entry.period}
                            fill={
                              index === result.cashFlowTable.length - 1
                                ? "#6366f1"
                                : "#3b82f6"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Cash Flow Table */}
            {result && (
              <Card className="bg-surface-900 border-surface-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base text-surface-200">Cash Flow Table</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto max-h-64 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-surface-900">
                        <tr className="border-b border-surface-800">
                          {["Period", "Time (yr)", "Cash Flow", "Discount Factor", "Present Value"].map(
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
                        {result.cashFlowTable.map((row) => (
                          <tr
                            key={row.period}
                            className={cn(
                              "border-b border-surface-800/60 hover:bg-surface-800/30 transition-colors",
                              row.period === result.cashFlowTable.length && "bg-accent-600/5"
                            )}
                          >
                            <td className="px-4 py-2 text-surface-400 font-mono text-xs">{row.period}</td>
                            <td className="px-4 py-2 text-right text-surface-400 font-mono text-xs">
                              {row.time.toFixed(2)}
                            </td>
                            <td className="px-4 py-2 text-right text-surface-200 font-mono text-xs font-medium">
                              {formatCurrency(row.cashFlow)}
                            </td>
                            <td className="px-4 py-2 text-right text-surface-500 font-mono text-xs">
                              {row.discountFactor.toFixed(6)}
                            </td>
                            <td className="px-4 py-2 text-right text-accent-300 font-mono text-xs font-medium">
                              {formatCurrency(row.presentValue)}
                            </td>
                          </tr>
                        ))}
                        {/* Sum row */}
                        <tr className="border-t border-surface-700 bg-surface-800/40">
                          <td colSpan={2} className="px-4 py-2 text-xs text-surface-400 font-medium">Total</td>
                          <td className="px-4 py-2 text-right text-surface-200 font-mono text-xs font-bold">
                            {formatCurrency(
                              result.cashFlowTable.reduce((s, r) => s + r.cashFlow, 0)
                            )}
                          </td>
                          <td className="px-4 py-2"></td>
                          <td className="px-4 py-2 text-right text-accent-300 font-mono text-xs font-bold">
                            {formatCurrency(result.dirtyPrice)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {!result && (
              <Card className="bg-surface-900 border-surface-800 border-dashed">
                <CardContent className="flex items-center justify-center py-20">
                  <div className="text-center">
                    <Calculator className="h-10 w-10 text-surface-700 mx-auto mb-3" />
                    <p className="text-surface-500 text-sm">Enter bond parameters and click Calculate</p>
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
