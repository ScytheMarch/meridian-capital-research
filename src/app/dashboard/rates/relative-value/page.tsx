"use client";

import * as React from "react";
import {
  Scale,
  AlertTriangle,
  Filter,
  Info,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataSourceBadge } from "@/components/ui/data-source-badge";
import { BondWorkflowStrip } from "@/components/dashboard/bond-workflow-strip";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { BondDrilldown } from "@/components/dashboard/bond-explainer";
import {
  useTreasurySecurities,
  useTreasuryYieldCurve,
} from "@/lib/hooks/use-treasury-data";
import { priceBond, bootstrapSpotRates } from "@/lib/finance";
import type { ParYield } from "@/lib/finance";
import { cn } from "@/lib/utils";
import type {
  TreasurySecurity,
  YieldCurvePoint,
} from "@/lib/providers/treasury/types";

// Coupon-tenor par yields used for the semi-annual bootstrap. Bills omitted
// (different convention; not part of the par-yield bootstrap input).
const BOOTSTRAP_LABELS = ["2Y", "3Y", "5Y", "7Y", "10Y", "20Y", "30Y"] as const;

function extractParYields(points: YieldCurvePoint[]): ParYield[] {
  const out: ParYield[] = [];
  for (const p of points) {
    if (
      !BOOTSTRAP_LABELS.includes(p.label as (typeof BOOTSTRAP_LABELS)[number])
    )
      continue;
    if (!Number.isFinite(p.yield) || p.yield <= 0) continue;
    out.push({ maturity: p.maturityYears, parYield: p.yield });
  }
  return out;
}

// ── Repricing helper ─────────────────────────────────────────────────────────

/**
 * Reprice a Treasury security at an arbitrary yield. Returns the fair price
 * per $100 face implied by `fittedYield`, using the right convention for the
 * security type:
 *
 *   - Bills (or any zero-coupon): simple BEY formula P = 100 / (1 + y·t),
 *     matching the `bondEquivalentYield` convention already stored on bills
 *     (t = daysToMaturity / 365).
 *   - Notes/bonds: standard semi-annual discounting via `priceBond(…)`,
 *     dirty price. Coupon is the bond's own coupon; only the yield changes.
 *
 * Returns `null` for securities whose inputs don't fit either path (e.g. a
 * TIPS/FRN that slipped through, or any bond that fails to price).
 */
function repriceAtYield(s: TreasurySecurity, fittedYield: number): number | null {
  if (!Number.isFinite(fittedYield)) return null;

  if (s.securityType === "Bill" || s.couponRate === 0) {
    const t = s.daysToMaturity / 365;
    if (t <= 0) return null;
    return 100 / (1 + fittedYield * t);
  }

  const periods = Math.max(1, Math.round(s.yearsToMaturity * 2));
  try {
    const res = priceBond({
      couponRate: s.couponRate,
      faceValue: 100,
      frequency: 2,
      periods,
      ytm: fittedYield,
    });
    return res.dirtyPrice;
  } catch {
    return null;
  }
}

function fmtPrice(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return v.toFixed(4);
}

// ── Types ────────────────────────────────────────────────────────────────────

type SecurityFilter = "All" | "Bill" | "Note" | "Bond";

// ── Tooltip ──────────────────────────────────────────────────────────────────

function RVTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;

  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs space-y-1">
      <p className="font-medium text-surface-200">{d.cusip}</p>
      <p className="text-surface-400">{d.securityType} · {d.maturityDate}</p>
      <div className="flex gap-4">
        <span className="text-surface-500">Observed: <span className="text-surface-200 font-mono">{(d.observedYield * 100).toFixed(3)}%</span></span>
        <span className="text-surface-500">Fitted: <span className="text-surface-200 font-mono">{(d.fittedYield * 100).toFixed(3)}%</span></span>
      </div>
      <div className="flex gap-4">
        <span className="text-surface-500">Obs Px: <span className="text-surface-200 font-mono">{fmtPrice(d.observedPrice)}</span></span>
        <span className="text-surface-500">Fit Px: <span className="text-surface-200 font-mono">{fmtPrice(d.fittedPrice)}</span></span>
      </div>
      {d.priceDelta !== null && Number.isFinite(d.priceDelta) && (
        <p className="text-surface-500">
          Price Δ:{" "}
          <span className={cn(
            "font-mono font-semibold",
            d.priceDelta > 0 ? "text-emerald-400" : d.priceDelta < 0 ? "text-red-400" : "text-surface-400"
          )}>
            {d.priceDelta > 0 ? "+" : ""}{d.priceDelta.toFixed(4)}
          </span>
        </p>
      )}
      <p>
        Spread:{" "}
        <span className={cn(
          "font-mono font-semibold",
          d.spreadBps > 0 ? "text-emerald-400" : d.spreadBps < 0 ? "text-red-400" : "text-surface-400"
        )}>
          {d.spreadBps > 0 ? "+" : ""}{d.spreadBps.toFixed(1)} bps
        </span>
        {" "}
        <Badge
          variant="outline"
          className={cn(
            "text-2xs ml-1",
            d.richCheap === "rich" ? "text-red-400 border-red-400/30" :
            d.richCheap === "cheap" ? "text-emerald-400 border-emerald-400/30" :
            "text-surface-500 border-surface-700"
          )}
        >
          {d.richCheap}
        </Badge>
      </p>
    </div>
  );
}

// ── Color mapping ────────────────────────────────────────────────────────────

function dotColor(richCheap: string): string {
  if (richCheap === "rich") return "#f87171";    // red-400
  if (richCheap === "cheap") return "#34d399";   // emerald-400
  return "#71717a";                               // surface-500
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function RelativeValuePage() {
  const { data: envelope, isLoading, error } = useTreasurySecurities();
  // The drill-down panel needs the par-yield curve to bootstrap from. Fetched
  // once at page level; the result is shared across every expanded row.
  const { data: curveEnvelope } = useTreasuryYieldCurve();
  const [filter, setFilter] = React.useState<SecurityFilter>("All");
  // Expanded CUSIPs — multiple rows can be open at once.
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set());

  const toggleExpanded = React.useCallback((cusip: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(cusip)) next.delete(cusip);
      else next.add(cusip);
      return next;
    });
  }, []);

  // Bootstrap the live par curve once. Passed to every BondDrilldown so each
  // drill-down doesn't re-bootstrap on its own.
  const { bootstrapResult, bootstrapInput, curvePoints } = React.useMemo(() => {
    const points = curveEnvelope?.data?.points ?? [];
    const parYields = extractParYields(points);
    if (parYields.length < 2) {
      return { bootstrapResult: null, bootstrapInput: parYields, curvePoints: points };
    }
    try {
      const result = bootstrapSpotRates(parYields, 2);
      return { bootstrapResult: result, bootstrapInput: parYields, curvePoints: points };
    } catch {
      return { bootstrapResult: null, bootstrapInput: parYields, curvePoints: points };
    }
  }, [curveEnvelope]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-bold text-surface-100">Relative Value</h1>
        <p className="text-sm text-surface-500">Loading securities data...</p>
        <Card>
          <CardContent className="p-6 h-80 animate-pulse bg-surface-800/50" />
        </Card>
      </div>
    );
  }

  if (error || !envelope) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-bold text-surface-100">Relative Value</h1>
        <Card>
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-3" />
            <p className="text-surface-300">Failed to load securities data</p>
            <p className="text-xs text-surface-600 mt-1">
              {error instanceof Error ? error.message : "FedInvest data may not be available yet today"}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data: securities, source, status } = envelope;

  // Filter securities
  const filtered = filter === "All"
    ? securities
    : securities.filter((s) => s.securityType === filter);

  // Compute relative value for securities with YTM
  const withYTM = filtered.filter((s) => s.ytm !== null && s.spreadToFitted !== null);

  // Enrich each security with its fitted yield and both prices (observed from
  // the FedInvest feed, fitted by repricing at the interpolated curve yield).
  // Doing it once here means both the scatter tooltip and the table share the
  // same numbers — no risk of them drifting out of sync.
  const enriched = withYTM.map((s) => {
    const fittedYield = s.ytm! - (s.spreadToFitted! / 10000);
    const observedPrice = s.eodPrice;
    const fittedPrice = repriceAtYield(s, fittedYield);
    const priceDelta =
      observedPrice !== null && fittedPrice !== null
        ? observedPrice - fittedPrice
        : null;
    return { security: s, fittedYield, observedPrice, fittedPrice, priceDelta };
  });

  // Build scatter data
  const scatterData = enriched.map(({ security: s, fittedYield, observedPrice, fittedPrice, priceDelta }) => ({
    yearsToMaturity: s.yearsToMaturity,
    spreadBps: s.spreadToFitted!,
    cusip: s.cusip,
    securityType: s.securityType,
    maturityDate: s.maturityDate,
    observedYield: s.ytm!,
    fittedYield,
    observedPrice,
    fittedPrice,
    priceDelta,
    richCheap: s.richCheap ?? "fair",
  }));

  // Summary stats
  const richCount = withYTM.filter((s) => s.richCheap === "rich").length;
  const cheapCount = withYTM.filter((s) => s.richCheap === "cheap").length;
  const fairCount = withYTM.filter((s) => s.richCheap === "fair").length;

  // Full mispricings table (sorted by |spread| — richest/cheapest first, but
  // every security is shown so the row count matches the scatter's point count).
  const topMispricings = [...enriched].sort(
    (a, b) => Math.abs(b.security.spreadToFitted!) - Math.abs(a.security.spreadToFitted!),
  );

  return (
    <div className="space-y-6">
      <BondWorkflowStrip />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10 border border-violet-500/20">
            <Scale size={18} className="text-violet-400" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-surface-100">
              Relative Value
            </h1>
            <p className="text-sm text-surface-500">
              Rich/Cheap Analysis vs. Fitted Curve
            </p>
          </div>
        </div>
        <DataSourceBadge source={source} status={status} variant="inline" />
      </div>

      <ConceptCard
        what="Relative value compares each Treasury security's actual yield against a smooth fitted curve. Bonds above the line are 'cheap' (yield more than the curve says they should); bonds below are 'rich'."
        why="Even Treasuries don't trade exactly on the curve — there are liquidity premia, on-the-run vs. off-the-run dislocations, and supply-demand quirks. Relative-value traders make their living finding these gaps."
        howToRead={
          <>
            The scatter plot maps each bond's yield at its time-to-maturity, with the fitted Nelson-Siegel
            curve drawn through. Distance from the line = richness/cheapness in basis points. Watch for
            bonds clustering on one side — usually a structural story (e.g. recently auctioned 10y is rich).
          </>
        }
        defaultOpen={false}
      />

      {/* Data freshness banner */}
      {!status.isCurrentDay && status.state !== "DEMO_FALLBACK" && (
        <div className="flex items-center gap-2.5 rounded-lg px-4 py-3 bg-amber-500/10 border border-amber-500/20">
          <Info className="h-4 w-4 text-amber-400 shrink-0" />
          <p className="text-sm text-amber-300">
            Today&apos;s data is not yet available. Showing historical data from{" "}
            <span className="font-semibold">{status.asOfDate}</span>.
          </p>
        </div>
      )}

      {/* Filter + Summary */}
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-surface-500" />
          {(["All", "Bill", "Note", "Bond"] as SecurityFilter[]).map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f)}
              className={cn(
                "h-7 text-xs",
                filter === f
                  ? "bg-brand-500/20 text-brand-300 border-brand-500/30"
                  : "text-surface-400 border-surface-700 hover:text-surface-200"
              )}
            >
              {f}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-red-400">{richCount} Rich</span>
          <span className="text-surface-500">{fairCount} Fair</span>
          <span className="text-emerald-400">{cheapCount} Cheap</span>
          <span className="text-surface-600">of {withYTM.length} securities</span>
        </div>
      </div>

      {/* Scatter Chart */}
      {scatterData.length > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Spread to Fitted Curve</CardTitle>
            <CardDescription>
              Basis points above (+cheap) or below (-rich) the interpolated yield curve
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis
                    type="number"
                    dataKey="yearsToMaturity"
                    name="Maturity"
                    tick={{ fill: "#71717a", fontSize: 11 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                    tickLine={false}
                    label={{
                      value: "Years to Maturity",
                      position: "insideBottomRight",
                      offset: -5,
                      fill: "#52525b",
                      fontSize: 10,
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="spreadBps"
                    name="Spread"
                    tick={{ fill: "#71717a", fontSize: 11 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                    tickLine={false}
                    label={{
                      value: "Spread (bps)",
                      angle: -90,
                      position: "insideLeft",
                      offset: 10,
                      fill: "#52525b",
                      fontSize: 10,
                    }}
                  />
                  <RechartsTooltip content={<RVTooltip />} />
                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 4" />
                  <ReferenceLine y={3} stroke="rgba(52,211,153,0.2)" strokeDasharray="2 2" />
                  <ReferenceLine y={-3} stroke="rgba(248,113,113,0.2)" strokeDasharray="2 2" />
                  <Scatter data={scatterData} isAnimationActive={false}>
                    {scatterData.map((entry, i) => (
                      <Cell key={i} fill={dotColor(entry.richCheap)} fillOpacity={0.7} r={4} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-surface-400">No relative value data available</p>
            <p className="text-xs text-surface-600 mt-1">
              Requires FedInvest pricing data with computed yields
            </p>
          </CardContent>
        </Card>
      )}

      {/* All Mispricings Table */}
      {topMispricings.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Mispricings — All Securities</CardTitle>
                <CardDescription>
                  Sorted by largest absolute spread first. Observed price is the
                  FedInvest end-of-day quote; fitted price is the bond repriced
                  at the interpolated curve yield. Price Δ = Observed − Fitted:
                  positive means the market is paying less than fair
                  (<span className="text-emerald-400">cheap</span>), negative
                  means the market is paying more
                  (<span className="text-red-400">rich</span>).
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="text-2xs text-surface-400 border-surface-700 bg-surface-900/50 shrink-0"
              >
                {topMispricings.length} rows
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="max-h-[600px] overflow-auto rounded-md border border-surface-800">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10 bg-surface-900/95 backdrop-blur-sm">
                  <tr className="border-b border-surface-800">
                    <th className="text-left py-2 px-3 text-xs font-medium text-surface-500">CUSIP</th>
                    <th className="text-left py-2 px-3 text-xs font-medium text-surface-500">Type</th>
                    <th className="text-left py-2 px-3 text-xs font-medium text-surface-500">Maturity</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">Observed Price</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">Fitted Price</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">Price Δ</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">YTM</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">Fitted YTM</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">Spread (bps)</th>
                    <th className="text-center py-2 px-3 text-xs font-medium text-surface-500">Signal</th>
                  </tr>
                </thead>
                <tbody>
                  {topMispricings.map(({ security: s, fittedYield, observedPrice, fittedPrice, priceDelta }) => {
                    const isOpen = expanded.has(s.cusip);
                    return (
                      <React.Fragment key={s.cusip}>
                        <tr
                          onClick={() => toggleExpanded(s.cusip)}
                          className={cn(
                            "border-b border-surface-800/50 cursor-pointer transition-colors",
                            isOpen
                              ? "bg-violet-500/[0.06] hover:bg-violet-500/[0.09]"
                              : "hover:bg-white/[0.02]"
                          )}
                          aria-expanded={isOpen}
                          title="Click to see how this security was repriced"
                        >
                          <td className="py-2 px-3 font-mono text-xs text-surface-300">
                            <span className="inline-flex items-center gap-1.5">
                              {isOpen ? (
                                <ChevronDown className="h-3 w-3 text-violet-400 shrink-0" />
                              ) : (
                                <ChevronRight className="h-3 w-3 text-surface-600 shrink-0" />
                              )}
                              {s.cusip}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-xs text-surface-400">{s.securityType}</td>
                          <td className="py-2 px-3 text-xs text-surface-400">{s.maturityDate}</td>
                          <td className="py-2 px-3 text-right font-mono text-surface-200">
                            {fmtPrice(observedPrice)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-surface-500">
                            {fmtPrice(fittedPrice)}
                          </td>
                          <td className={cn(
                            "py-2 px-3 text-right font-mono font-semibold",
                            priceDelta === null || !Number.isFinite(priceDelta)
                              ? "text-surface-600"
                              : priceDelta > 0
                              ? "text-emerald-400"
                              : priceDelta < 0
                              ? "text-red-400"
                              : "text-surface-400"
                          )}>
                            {priceDelta === null || !Number.isFinite(priceDelta)
                              ? "—"
                              : `${priceDelta > 0 ? "+" : ""}${priceDelta.toFixed(4)}`}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-surface-200">
                            {(s.ytm! * 100).toFixed(3)}%
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-surface-500">
                            {(fittedYield * 100).toFixed(3)}%
                          </td>
                          <td className={cn(
                            "py-2 px-3 text-right font-mono font-semibold",
                            s.spreadToFitted! > 0 ? "text-emerald-400" : "text-red-400"
                          )}>
                            {s.spreadToFitted! > 0 ? "+" : ""}{s.spreadToFitted!.toFixed(1)}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-2xs",
                                s.richCheap === "rich"
                                  ? "text-red-400 border-red-400/30 bg-red-400/5"
                                  : s.richCheap === "cheap"
                                  ? "text-emerald-400 border-emerald-400/30 bg-emerald-400/5"
                                  : "text-surface-500 border-surface-700"
                              )}
                            >
                              {s.richCheap}
                            </Badge>
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="bg-surface-950/40">
                            <td colSpan={10} className="p-0">
                              {bootstrapResult ? (
                                <BondDrilldown
                                  security={s}
                                  curvePoints={curvePoints}
                                  bootstrap={bootstrapResult}
                                  bootstrapInput={bootstrapInput}
                                  observedPrice={observedPrice}
                                  fittedPrice={fittedPrice}
                                  fittedYield={fittedYield}
                                  spreadBps={s.spreadToFitted!}
                                  richCheap={s.richCheap ?? undefined}
                                />
                              ) : (
                                <div className="p-6 text-center text-xs text-surface-500 italic">
                                  Loading the par-yield curve to bootstrap from…
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Source */}
      <DataSourceBadge source={source} status={status} variant="full" />
    </div>
  );
}
