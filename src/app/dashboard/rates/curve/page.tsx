"use client";

/**
 * Yield Curve — `/dashboard/rates/curve`
 *
 * Merged successor to the former `/dashboard/bonds/yield-curve` (par+spot+
 * forward overlay) and `/dashboard/bonds/live-breakdown` (bootstrap walk-
 * through + bond pricing). Those old routes are now thin redirects.
 *
 * Layout (top → bottom):
 *   1. Header + historical date scrubber
 *   2. 10Y–2Y / 10Y–3M spread badges + inversion warning
 *   3. Combined par / spot / forward chart with per-curve visibility toggles
 *   4. Rate table (maturity × par / spot / forward / 10Y-spread)
 *   5. Bootstrap walk-through, collapsible, anchor id="bootstrap":
 *        5a. Per-tenor StepCard list (click any row to see arithmetic)
 *        5b. Discount-factor table
 *        5c. Pricing cards for the on-the-run bond in each maturity bucket
 *
 * Single data source: `useTreasuryYieldCurve(date)` feeds par yields →
 * `bootstrapSpotRates` → `forwardRateCurve` → chart + walk-through.
 * `useTreasurySecurities()` feeds the bond pricing cards.
 *
 * Historical scrubber uses the `date` arg on `useTreasuryYieldCurve` — the
 * FRED series lookup already supports arbitrary prior dates.
 */

import * as React from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Minus,
  Download,
  Calendar as CalendarIcon,
  Landmark,
  Play,
  Pause,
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
import { DataSourceBadge } from "@/components/ui/data-source-badge";
import { RelatedResearch } from "@/components/dashboard/related-research";
import { BondWorkflowStrip } from "@/components/dashboard/bond-workflow-strip";
import { ConceptCard } from "@/components/dashboard/concept-card";
import {
  BootstrapStepCard,
  RepricingCard,
} from "@/components/dashboard/bond-explainer";
import {
  useTreasuryYieldCurve,
  useTreasurySecurities,
  useYieldCurveRange,
} from "@/lib/hooks/use-treasury-data";
import {
  bootstrapSpotRates,
  forwardRateCurve,
  priceBond,
} from "@/lib/finance";
import type {
  BootstrapResult,
  BondPriceResult,
  ParYield,
} from "@/lib/finance";
import type {
  TreasurySecurity,
  YieldCurvePoint,
} from "@/lib/providers/treasury/types";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

/** Coupon-tenor par yields used for the semi-annual bootstrap. Bills omitted
 *  (already-zero-coupon, different convention). */
const BOOTSTRAP_LABELS = ["2Y", "3Y", "5Y", "7Y", "10Y", "20Y", "30Y"] as const;

const PRICING_BUCKETS = ["2Y", "3Y", "5Y", "7Y", "10Y", "20Y", "30Y"] as const;
type PricingBucket = (typeof PRICING_BUCKETS)[number];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function extractParYields(points: YieldCurvePoint[]): ParYield[] {
  const out: ParYield[] = [];
  for (const p of points) {
    if (!BOOTSTRAP_LABELS.includes(p.label as (typeof BOOTSTRAP_LABELS)[number])) continue;
    if (!Number.isFinite(p.yield) || p.yield <= 0) continue;
    out.push({ maturity: p.maturityYears, parYield: p.yield });
  }
  return out;
}

function pickRepresentativeBonds(
  securities: TreasurySecurity[],
): Map<PricingBucket, TreasurySecurity> {
  const byBucket = new Map<PricingBucket, TreasurySecurity>();
  for (const sec of securities) {
    if (
      sec.securityType === "Bill" ||
      sec.securityType === "TIPS" ||
      sec.securityType === "FRN"
    ) {
      continue;
    }
    if (!sec.maturityBucket) continue;
    if (!PRICING_BUCKETS.includes(sec.maturityBucket as PricingBucket)) continue;
    if (!Number.isFinite(sec.couponRate) || sec.couponRate <= 0) continue;
    if (sec.ytm === null || !Number.isFinite(sec.ytm) || sec.ytm <= 0) continue;

    const bucket = sec.maturityBucket as PricingBucket;
    const existing = byBucket.get(bucket);
    if (!existing || sec.issueDate > existing.issueDate) {
      byBucket.set(bucket, sec);
    }
  }
  return byBucket;
}

function fmtPct(v: number, digits = 4): string {
  return `${(v * 100).toFixed(digits)}%`;
}
function fmtPrice(v: number): string {
  return v.toFixed(6);
}
function fmtDF(v: number): string {
  return v.toFixed(8);
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Preset offsets for the historical scrubber, in calendar days. */
const DATE_PRESETS: { label: string; offsetDays: number }[] = [
  { label: "Today", offsetDays: 0 },
  { label: "1W ago", offsetDays: 7 },
  { label: "1M ago", offsetDays: 30 },
  { label: "3M ago", offsetDays: 90 },
  { label: "1Y ago", offsetDays: 365 },
];

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function YieldCurveTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="text-surface-400 mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full shrink-0"
            style={{ background: p.color }}
          />
          <span style={{ color: p.color }}>
            {p.name}:{" "}
            {typeof p.value === "number"
              ? (p.value * 100).toFixed(3) + "%"
              : "—"}
          </span>
        </div>
      ))}
    </div>
  );
}

function SpreadBadge({
  label,
  value,
  inverted,
}: {
  label: string;
  value: number;
  inverted: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 border",
        inverted
          ? "bg-red-500/10 border-red-500/20"
          : value > 0
            ? "bg-emerald-500/10 border-emerald-500/20"
            : "bg-surface-800 border-surface-700",
      )}
    >
      {inverted && (
        <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0" />
      )}
      <div>
        <p className="text-xs text-surface-500">{label}</p>
        <p
          className={cn(
            "text-sm font-mono font-bold",
            inverted
              ? "text-red-400"
              : value > 0
                ? "text-emerald-400"
                : "text-surface-300",
          )}
        >
          {value >= 0 ? "+" : ""}
          {(value * 100 * 100).toFixed(0)} bps
        </p>
      </div>
    </div>
  );
}

function CurveToggle({
  label,
  color,
  active,
  onToggle,
}: {
  label: string;
  color: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors",
        active
          ? "border-surface-700 bg-surface-800/70 text-surface-100"
          : "border-surface-800 bg-surface-900/50 text-surface-500 hover:text-surface-300",
      )}
    >
      <span
        className="inline-block h-2 w-2 rounded-full shrink-0"
        style={{ background: active ? color : "transparent", borderColor: color, borderWidth: 1 }}
      />
      {label}
    </button>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function CurvePage() {
  // Historical scrubber. `undefined` = latest curve. Only the date arg flips
  // the query key, so changing it naturally refetches.
  const [selectedDate, setSelectedDate] = React.useState<string | undefined>(
    undefined,
  );
  const [bootstrapOpen, setBootstrapOpen] = React.useState(true);
  const [showPar, setShowPar] = React.useState(true);
  const [showSpot, setShowSpot] = React.useState(true);
  const [showForward, setShowForward] = React.useState(true);

  // ── Curve "movie" ────────────────────────────────────────────────────────
  //
  // Animation feeds frames from a single batched bundle (`useYieldCurveRange`)
  // instead of issuing one HTTP request per tick. The first time the user
  // clicks Play, we flip `wantRange` so the bundle is fetched in the background
  // (server-side fanout, ~252 dates in one round-trip). Once the bundle is
  // ready, the timer starts. Subsequent Play/Pause is just toggling the timer —
  // no more network.
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [playSpeedMs, setPlaySpeedMs] = React.useState(180);
  // Start the prefetch on mount — the 252-date bundle takes a few minutes
  // cold (FRED rate limits per-request) but warms in <100ms on subsequent
  // hits via the 24h server cache. Front-running it here means by the time
  // the user reaches for the Play button, the bundle is almost always ready.
  const rangeQuery = useYieldCurveRange(252, { enabled: true });
  const rangeBundle = rangeQuery.data;

  // Animation timer — only runs once the bundle is in hand. Walks
  // bundle.dates oldest → newest, then loops.
  React.useEffect(() => {
    if (!isPlaying) return;
    if (!rangeBundle || rangeBundle.dates.length === 0) return;
    // dates come from the API as most-recent-first; iterate oldest-first for
    // a natural "watching the past play forward" feel.
    const oldestFirst = [...rangeBundle.dates].reverse();
    let i = 0;
    // Snap to the first frame immediately so the user sees movement
    // without waiting one tick.
    setSelectedDate(oldestFirst[i]);
    const id = window.setInterval(() => {
      i = (i + 1) % oldestFirst.length;
      setSelectedDate(oldestFirst[i]);
    }, playSpeedMs);
    return () => window.clearInterval(id);
  }, [isPlaying, playSpeedMs, rangeBundle]);

  const handlePlayToggle = () => {
    setIsPlaying((p) => !p);
  };

  const curveQuery = useTreasuryYieldCurve(selectedDate);
  const securitiesQuery = useTreasurySecurities();

  // Auto-scroll to #bootstrap if the URL hash is set (so redirects from the
  // old `/bonds/live-breakdown#bootstrap` land at the right spot).
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash === "#bootstrap") {
      setBootstrapOpen(true);
      const el = document.getElementById("bootstrap");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleDatePreset = (offsetDays: number) => {
    if (offsetDays === 0) {
      setSelectedDate(undefined);
      return;
    }
    const d = new Date();
    d.setDate(d.getDate() - offsetDays);
    setSelectedDate(toISODate(d));
  };

  const isLoading = curveQuery.isLoading;
  const error = curveQuery.error;
  // While the animation is running, prefer the prefetched bundle snapshot to
  // avoid round-tripping per frame. Source / status metadata from the latest
  // single-date query are reused so the badge keeps showing real provenance.
  const curveEnvelope = React.useMemo(() => {
    if (isPlaying && rangeBundle && selectedDate) {
      const snapshot = rangeBundle.curves[selectedDate];
      if (snapshot && curveQuery.data) {
        return {
          ...curveQuery.data,
          data: snapshot,
        };
      }
    }
    return curveQuery.data;
  }, [isPlaying, rangeBundle, selectedDate, curveQuery.data]);

  // ── Derived curve data ─────────────────────────────────────────────────

  const parYields: ParYield[] = React.useMemo(() => {
    if (!curveEnvelope?.data?.points) return [];
    return extractParYields(curveEnvelope.data.points);
  }, [curveEnvelope]);

  const { bootstrap, bootstrapError } = React.useMemo(() => {
    if (parYields.length < 2) {
      return { bootstrap: null as BootstrapResult | null, bootstrapError: null };
    }
    try {
      return {
        bootstrap: bootstrapSpotRates(parYields, 2),
        bootstrapError: null as string | null,
      };
    } catch (err) {
      return {
        bootstrap: null,
        bootstrapError:
          err instanceof Error ? err.message : "Bootstrap failed",
      };
    }
  }, [parYields]);

  const forwards = React.useMemo(
    () => (bootstrap ? forwardRateCurve(bootstrap.spotRates) : []),
    [bootstrap],
  );

  // Chart data — par + spot + forward keyed by maturity. Every point in the
  // FRED snapshot (incl. bills) appears on the par line; spot/forward only
  // cover the coupon tenors we bootstrapped from.
  const chartData = React.useMemo(() => {
    const parPoints = curveEnvelope?.data?.points ?? [];
    const spotMap = new Map(
      bootstrap?.spotRates.map((s) => [s.maturity, s.spotRate]) ?? [],
    );
    const fwdMap = new Map(forwards.map((f) => [f.endMaturity, f.forwardRate]));
    const allMaturities = new Set<number>();
    for (const p of parPoints) allMaturities.add(p.maturityYears);
    for (const s of bootstrap?.spotRates ?? []) allMaturities.add(s.maturity);
    for (const f of forwards) allMaturities.add(f.endMaturity);

    const parMap = new Map(parPoints.map((p) => [p.maturityYears, p.yield]));
    const labelMap = new Map(
      parPoints.map((p) => [p.maturityYears, p.label]),
    );

    return Array.from(allMaturities)
      .sort((a, b) => a - b)
      .map((m) => ({
        maturity: m,
        label: labelMap.get(m) ?? `${m}Y`,
        "Par Yield": parMap.get(m),
        "Spot Rate": spotMap.get(m),
        "Forward Rate": fwdMap.get(m),
      }));
  }, [curveEnvelope, bootstrap, forwards]);

  // Key spreads — derived from the raw FRED par points so all maturities are
  // available (including 3M, which isn't in the bootstrap set).
  const spreadData = React.useMemo(() => {
    const points = curveEnvelope?.data?.points ?? [];
    const parByLabel = new Map(points.map((p) => [p.label, p.yield]));
    const par2Y = parByLabel.get("2Y") ?? 0;
    const par10Y = parByLabel.get("10Y") ?? 0;
    const par3M = parByLabel.get("3M") ?? parByLabel.get("6M") ?? 0;
    return {
      par2Y,
      par10Y,
      par3M,
      spread10Y2Y: par10Y - par2Y,
      spread10Y3M: par10Y - par3M,
    };
  }, [curveEnvelope]);
  const isInverted =
    spreadData.spread10Y2Y < 0 || spreadData.spread10Y3M < 0;

  // Rate table rows — one per point on the par curve.
  const tableRows = React.useMemo(() => {
    const points = curveEnvelope?.data?.points ?? [];
    const spotMap = new Map(
      bootstrap?.spotRates.map((s) => [s.maturity, s.spotRate]) ?? [],
    );
    const fwdMap = new Map(forwards.map((f) => [f.endMaturity, f.forwardRate]));
    return points.map((p) => ({
      label: p.label,
      maturity: p.maturityYears,
      par: p.yield,
      spot: spotMap.get(p.maturityYears),
      fwd: fwdMap.get(p.maturityYears),
    }));
  }, [curveEnvelope, bootstrap, forwards]);

  // ── Bond pricing walk-through ──────────────────────────────────────────

  const securitiesEnvelope = securitiesQuery.data;
  const pricedBonds = React.useMemo(() => {
    if (!securitiesEnvelope?.data) return [];
    const repBonds = pickRepresentativeBonds(securitiesEnvelope.data);
    const out: {
      bucket: PricingBucket;
      security: TreasurySecurity;
      result: BondPriceResult;
    }[] = [];
    for (const bucket of PRICING_BUCKETS) {
      const sec = repBonds.get(bucket);
      if (!sec || sec.ytm === null) continue;
      const periods = Math.max(1, Math.round(sec.yearsToMaturity * 2));
      try {
        const result = priceBond({
          couponRate: sec.couponRate,
          faceValue: 100,
          frequency: 2,
          periods,
          ytm: sec.ytm,
        });
        out.push({ bucket, security: sec, result });
      } catch {
        // Swallow pricing failures; render whatever succeeded.
      }
    }
    return out;
  }, [securitiesEnvelope]);

  // ── CSV export ─────────────────────────────────────────────────────────

  const handleExportCSV = () => {
    const data = tableRows.map((r) => ({
      maturity: r.label,
      par: r.par !== undefined ? (r.par * 100).toFixed(4) + "%" : "",
      spot: r.spot !== undefined ? (r.spot * 100).toFixed(4) + "%" : "",
      fwd: r.fwd !== undefined ? (r.fwd * 100).toFixed(4) + "%" : "",
    }));
    const csv = [
      "Maturity,Par Yield,Spot Rate,Forward Rate",
      ...data.map((d) => `${d.maturity},${d.par},${d.spot},${d.fwd}`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yield_curve_${curveEnvelope?.data?.date ?? "latest"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Render ─────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10 border border-brand-500/20">
            <TrendingUp size={18} className="text-brand-400" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-surface-100">
              Yield Curve
            </h1>
            <p className="text-sm text-surface-500">
              Loading Treasury curve…
            </p>
          </div>
        </div>
        <Card>
          <CardContent className="p-6 h-80 animate-pulse bg-surface-800/50" />
        </Card>
      </div>
    );
  }

  if (error || !curveEnvelope) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-bold text-surface-100">
          Yield Curve
        </h1>
        <Card>
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-3" />
            <p className="text-surface-300">
              Failed to load Treasury curve
            </p>
            <p className="text-xs text-surface-600 mt-1">
              {error instanceof Error
                ? error.message
                : "FRED is unavailable — please retry in a moment"}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BondWorkflowStrip />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10 border border-brand-500/20">
            <TrendingUp size={18} className="text-brand-400" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-surface-100">
              Yield Curve
            </h1>
            <p className="text-sm text-surface-500">
              Live Treasury par, spot, and forward rates — with full
              bootstrap walk-through
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DataSourceBadge
            source={curveEnvelope.source}
            status={curveEnvelope.status}
            variant="inline"
          />
          <Button
            variant="outline"
            onClick={handleExportCSV}
            className="border-surface-700 text-surface-400 hover:text-surface-100 gap-2"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <ConceptCard
        what="A yield curve plots interest rates against time-to-maturity. The shape — flat, steep, or inverted — is the bond market's forecast of growth, inflation, and Fed policy."
        why="An inverted U.S. Treasury curve has preceded every recession since 1955. Steep curves signal expansion; flat curves usually mean a transition. The 10-year vs. 2-year spread is the single most-watched recession bellwether."
        howToRead={
          <>
            Toggle <em>Par</em>, <em>Spot</em>, and <em>Forward</em> to compare what the market quotes today
            (par) vs. the implied building-block rates (spot) and the implied future rates (forward). Use the
            date scrubber to pull historical curves. Below the chart, the full bootstrap walk-through shows
            the math step-by-step.
          </>
        }
        learnMoreSlug="yield-curve"
        defaultOpen={false}
      />

      {/* ── Historical scrubber ───────────────────────────────────────── */}
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row md:items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-surface-400">
            <CalendarIcon className="h-4 w-4 text-surface-500" />
            <span>As of</span>
            <span className="font-mono text-surface-200">
              {curveEnvelope.data.date}
            </span>
          </div>
          <Separator
            orientation="vertical"
            className="hidden md:block h-6 bg-surface-800"
          />
          <div className="flex items-center gap-1.5 flex-wrap">
            {DATE_PRESETS.map((p) => {
              const expected =
                p.offsetDays === 0
                  ? undefined
                  : (() => {
                      const d = new Date();
                      d.setDate(d.getDate() - p.offsetDays);
                      return toISODate(d);
                    })();
              const active = selectedDate === expected;
              return (
                <Button
                  key={p.label}
                  variant="outline"
                  size="sm"
                  onClick={() => handleDatePreset(p.offsetDays)}
                  className={cn(
                    "h-7 px-2.5 text-xs border-surface-700 text-surface-400",
                    active &&
                      "border-brand-500/40 bg-brand-500/10 text-brand-300",
                  )}
                >
                  {p.label}
                </Button>
              );
            })}
          </div>
          <Separator
            orientation="vertical"
            className="hidden md:block h-6 bg-surface-800"
          />
          <div className="flex items-center gap-2 text-xs text-surface-500">
            <span>Custom:</span>
            <Input
              type="date"
              value={selectedDate ?? ""}
              onChange={(e) => {
                setIsPlaying(false);
                setSelectedDate(e.target.value || undefined);
              }}
              className="h-7 w-40 bg-surface-800 border-surface-700 text-surface-100 text-xs"
            />
          </div>
          <Separator
            orientation="vertical"
            className="hidden md:block h-6 bg-surface-800"
          />
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePlayToggle}
              disabled={isPlaying ? false : rangeQuery.isLoading}
              className={cn(
                "h-7 px-2 text-xs border-surface-700 text-surface-300",
                isPlaying &&
                  "border-brand-500/40 bg-brand-500/10 text-brand-300",
                rangeQuery.isLoading &&
                  !isPlaying &&
                  "opacity-70 cursor-progress",
              )}
              title={
                isPlaying
                  ? "Pause animation"
                  : rangeQuery.isLoading
                    ? "Pre-fetching the past year of curves…"
                    : "Play 1-year animation"
              }
            >
              {rangeQuery.isLoading && !isPlaying ? (
                <>
                  <span className="h-3 w-3 mr-1 inline-block rounded-full border border-current border-t-transparent animate-spin" />
                  Loading…
                </>
              ) : isPlaying ? (
                <>
                  <Pause className="h-3 w-3 mr-1" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 mr-1" />
                  Play 1y
                </>
              )}
            </Button>
            {/* Speed selector — only meaningful while playing. */}
            {isPlaying && (
              <select
                value={playSpeedMs}
                onChange={(e) => setPlaySpeedMs(parseInt(e.target.value, 10))}
                className="h-7 rounded-md border border-surface-700 bg-surface-800 text-surface-200 text-[11px] px-1.5"
                title="Animation speed"
              >
                <option value={400}>0.5×</option>
                <option value={180}>1×</option>
                <option value={90}>2×</option>
                <option value={45}>4×</option>
              </select>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Spread badges ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3">
        <SpreadBadge
          label="10Y–2Y Spread"
          value={spreadData.spread10Y2Y}
          inverted={spreadData.spread10Y2Y < 0}
        />
        <SpreadBadge
          label="10Y–3M Spread"
          value={spreadData.spread10Y3M}
          inverted={spreadData.spread10Y3M < 0}
        />
        {isInverted && (
          <div className="flex items-center gap-2 rounded-lg px-3 py-2 bg-red-500/10 border border-red-500/20">
            <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
            <span className="text-xs text-red-400 font-medium">
              Inverted Yield Curve
            </span>
          </div>
        )}
      </div>

      {/* ── Combined curve chart ─────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base text-surface-200">
              Par · Spot · Forward
            </CardTitle>
            <CardDescription className="text-surface-500 text-xs">
              Par yields (FRED) bootstrapped into spot rates and then forward
              rates. Toggle curves to isolate a view.
            </CardDescription>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <CurveToggle
              label="Par"
              color="#94a3b8"
              active={showPar}
              onToggle={() => setShowPar((v) => !v)}
            />
            <CurveToggle
              label="Spot"
              color="#6366f1"
              active={showSpot}
              onToggle={() => setShowSpot((v) => !v)}
            />
            <CurveToggle
              label="Forward"
              color="#f59e0b"
              active={showForward}
              onToggle={() => setShowForward((v) => !v)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={360}>
            <LineChart
              data={chartData}
              margin={{ top: 4, right: 16, bottom: 4, left: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis
                dataKey="label"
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
              <RechartsTooltip content={<YieldCurveTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                formatter={(v) => (
                  <span style={{ color: "#94a3b8" }}>{v}</span>
                )}
              />
              {showPar && (
                <Line
                  type="monotone"
                  dataKey="Par Yield"
                  stroke="#94a3b8"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                  dot={{ r: 3, fill: "#94a3b8" }}
                  connectNulls
                />
              )}
              {showSpot && (
                <Line
                  type="monotone"
                  dataKey="Spot Rate"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#6366f1" }}
                  connectNulls
                />
              )}
              {showForward && (
                <Line
                  type="monotone"
                  dataKey="Forward Rate"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={{ r: 3, fill: "#f59e0b" }}
                  connectNulls
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* ── Rate table ───────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-surface-200">
            Rate Table
          </CardTitle>
          <CardDescription className="text-surface-500 text-xs">
            Par yields, bootstrapped spot rates, and implied forward rates by
            maturity. Spot and forward are only defined for coupon tenors
            (2Y+).
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-800">
                  {[
                    "Maturity",
                    "Par Yield",
                    "Spot Rate",
                    "Forward Rate",
                    "10Y–Spread",
                  ].map((h) => (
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
                {tableRows.map((row) => {
                  const spread = spreadData.par10Y - row.par;
                  return (
                    <tr
                      key={row.label}
                      className={cn(
                        "border-b border-surface-800/60 hover:bg-surface-800/30 transition-colors",
                        row.maturity === 10 && "bg-accent-600/5",
                      )}
                    >
                      <td className="px-4 py-2.5 text-surface-300 font-medium text-xs">
                        {row.label}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-surface-400">
                        {(row.par * 100).toFixed(3)}%
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-accent-300 font-semibold">
                        {row.spot !== undefined
                          ? (row.spot * 100).toFixed(4) + "%"
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-amber-300">
                        {row.fwd !== undefined
                          ? (row.fwd * 100).toFixed(4) + "%"
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs">
                        <span
                          className={cn(
                            spread < 0
                              ? "text-red-400"
                              : spread > 0
                                ? "text-emerald-400"
                                : "text-surface-500",
                          )}
                        >
                          {spread >= 0 ? "+" : ""}
                          {(spread * 100 * 100).toFixed(0)} bps
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* ── Bootstrap walk-through (collapsible, anchored) ───────────── */}
      <section id="bootstrap" className="scroll-mt-24">
        <button
          type="button"
          onClick={() => setBootstrapOpen((v) => !v)}
          className={cn(
            "w-full flex items-center justify-between rounded-lg px-4 py-3",
            "border border-surface-800 bg-surface-900/60 hover:bg-surface-800/50",
            "transition-colors text-left",
          )}
          aria-expanded={bootstrapOpen}
        >
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-violet-400" />
            <div>
              <h2 className="text-sm font-semibold text-surface-200 uppercase tracking-wider">
                Bootstrap Walk-Through
              </h2>
              <p className="text-xs text-surface-500 mt-0.5">
                Step-by-step derivation of spot rates, discount factors, and
                live bond pricing
              </p>
            </div>
          </div>
          {bootstrapOpen ? (
            <ChevronUp className="h-5 w-5 text-surface-500" />
          ) : (
            <ChevronDown className="h-5 w-5 text-surface-500" />
          )}
        </button>

        {bootstrapOpen && (
          <div className="mt-4 space-y-6">
            {/* Bootstrap preamble */}
            <p className="text-sm text-surface-400 leading-relaxed">
              We feed the Treasury par-yield tenors (2Y–30Y) into the canonical
              recursion{" "}
              <span className="font-mono text-xs text-surface-300">
                D(tₙ) = (1 − pₙ · Σ D(tₖ)) / (1 + pₙ)
              </span>
              . Each maturity&apos;s spot rate is recovered from its discount
              factor via{" "}
              <span className="font-mono text-xs text-surface-300">
                sₙ = D(tₙ)^(−1/tₙ) − 1
              </span>
              .
            </p>

            {bootstrapError && (
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <p className="text-sm">
                      Bootstrap failed: {bootstrapError}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {bootstrap && (
              <>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">
                      Step-by-Step Derivation
                    </CardTitle>
                    <CardDescription>
                      Click any row to see the exact arithmetic for that
                      tenor
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {bootstrap.steps.map((step, i) => (
                      <BootstrapStepCard
                        key={step.maturity}
                        step={step}
                        index={i}
                      />
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">
                      Discount Factor Table
                    </CardTitle>
                    <CardDescription>
                      Each <span className="font-mono">D(t)</span> is the
                      price today of $1 delivered at time{" "}
                      <span className="font-mono">t</span>.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-surface-800">
                            <th className="text-left py-2 px-3 text-xs font-medium text-surface-500">
                              Maturity
                            </th>
                            <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">
                              Spot Rate
                            </th>
                            <th className="text-right py-2 px-3 text-xs font-medium text-surface-500">
                              Discount Factor
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {bootstrap.discountFactors.map((d) => {
                            const spot =
                              bootstrap.spotRates.find(
                                (s) => s.maturity === d.maturity,
                              )?.spotRate ?? 0;
                            return (
                              <tr
                                key={d.maturity}
                                className="border-b border-surface-800/50 hover:bg-white/[0.02]"
                              >
                                <td className="py-2 px-3 font-medium text-surface-200">
                                  {d.maturity}Y
                                </td>
                                <td className="py-2 px-3 text-right font-mono text-brand-300">
                                  {fmtPct(spot, 4)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono text-surface-200">
                                  {fmtDF(d.discountFactor)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            {/* Pricing cards */}
            <Separator className="bg-surface-800" />
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-brand-400" />
                <h3 className="text-sm font-semibold text-surface-300 uppercase tracking-wider">
                  Pricing Walk-Through — Outstanding Bonds
                </h3>
              </div>
              <p className="text-sm text-surface-400 leading-relaxed">
                For each on-the-run bucket we take the newest-issued security
                from the Fiscal Data API and run it through{" "}
                <span className="font-mono text-xs text-surface-300">
                  P = Σ C/(1+y)^t + F/(1+y)^T
                </span>
                , discounting at the bond&apos;s own auction-clearing YTM.
                Expand any row to see the full period-by-period present-value
                ledger.
              </p>
              <Card>
                <CardContent className="p-4 space-y-2">
                  {securitiesQuery.isLoading ? (
                    <div className="py-8 text-center text-sm text-surface-500">
                      Loading outstanding Treasuries…
                    </div>
                  ) : pricedBonds.length === 0 ? (
                    <p className="text-sm text-surface-500 text-center py-6">
                      No coupon-bearing Treasuries with usable pricing data
                      were returned by the Fiscal Data API. Try again later.
                    </p>
                  ) : (
                    pricedBonds.map(({ bucket, security, result }) => (
                      <RepricingCard
                        key={security.cusip}
                        bucket={bucket}
                        security={security}
                        priced={result}
                      />
                    ))
                  )}
                </CardContent>
              </Card>
              {securitiesEnvelope && (
                <DataSourceBadge
                  source={securitiesEnvelope.source}
                  status={securitiesEnvelope.status}
                  variant="full"
                />
              )}
            </div>
          </div>
        )}
      </section>

      {/* ── Cross-links ──────────────────────────────────────────────── */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between">
          <div>
            <p className="text-sm text-surface-300">
              Need more curve tools?
            </p>
            <p className="text-xs text-surface-500 mt-0.5">
              Spin up a custom bootstrap, compute forward rates, or check
              Treasury relative value.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/dashboard/bonds/bootstrap">
              <Button
                variant="outline"
                size="sm"
                className="border-surface-700 text-surface-300 hover:text-surface-100"
              >
                Custom Bootstrapper →
              </Button>
            </Link>
            <Link href="/dashboard/bonds/forward-rates">
              <Button
                variant="outline"
                size="sm"
                className="border-surface-700 text-surface-300 hover:text-surface-100"
              >
                Forward Rates →
              </Button>
            </Link>
            <Link href="/dashboard/rates/relative-value">
              <Button
                variant="outline"
                size="sm"
                className="border-surface-700 text-surface-300 hover:text-surface-100"
              >
                Relative Value →
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Related research */}
      <RelatedResearch />
    </div>
  );
}
