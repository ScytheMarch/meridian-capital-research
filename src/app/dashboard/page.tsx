"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Globe,
  Search,
  Briefcase,
  DollarSign,
  LineChart,
  Cpu,
  TrendingUp,
  TrendingDown,
  Activity,
  Clock,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarketSummary } from "@/lib/hooks/use-market-data";
import { useAppStore } from "@/lib/stores/app-store";
import { cn, formatNumber, formatPercent, getChangeColor } from "@/lib/utils";

// ── Animation variants ────────────────────────────────────────────────────────

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
};

// ── Market Pulse Card ─────────────────────────────────────────────────────────

interface PulseCardProps {
  label: string;
  value: string;
  change: number;
  changePct: number;
  isVIX?: boolean;
}

function PulseCard({ label, value, change, changePct, isVIX }: PulseCardProps) {
  const isPositive = isVIX ? change < 0 : change > 0;
  const isNegative = isVIX ? change > 0 : change < 0;

  return (
    <div
      className={cn(
        "relative rounded-xl border px-4 py-3 transition-all duration-200",
        "bg-[var(--bg-elevated)] hover:border-white/15",
        isPositive
          ? "border-emerald-500/20 hover:border-emerald-500/35"
          : isNegative
          ? "border-red-500/20 hover:border-red-500/35"
          : "border-white/8"
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-widest text-surface-500 mb-1.5">
        {label}
      </p>
      <p className="text-xl font-bold tabular-nums text-surface-100 leading-none mb-1">
        {value}
      </p>
      <div className="flex items-center gap-1.5">
        {isPositive ? (
          <TrendingUp size={11} className="text-emerald-500 flex-shrink-0" />
        ) : isNegative ? (
          <TrendingDown size={11} className="text-red-500 flex-shrink-0" />
        ) : (
          <Activity size={11} className="text-surface-500 flex-shrink-0" />
        )}
        <span
          className={cn(
            "text-xs font-semibold tabular-nums",
            isPositive
              ? "text-emerald-500"
              : isNegative
              ? "text-red-500"
              : "text-surface-500"
          )}
        >
          {formatPercent(changePct)} ({change >= 0 ? "+" : ""}
          {formatNumber(change)})
        </span>
      </div>
    </div>
  );
}

// ── Navigation Module Card ────────────────────────────────────────────────────

interface NavModuleCardProps {
  href: string;
  icon: React.ElementType;
  title: string;
  description: string;
  accent?: "brand" | "gold" | "emerald" | "amber" | "violet" | "rose";
}

const ACCENT_MAP = {
  brand: {
    icon: "text-brand-400",
    bg: "bg-brand-500/10",
    border: "border-brand-500/20",
    hover: "hover:border-brand-500/40 hover:shadow-brand-500/8",
  },
  gold: {
    icon: "text-gold-500",
    bg: "bg-gold-500/10",
    border: "border-gold-500/20",
    hover: "hover:border-gold-500/40 hover:shadow-gold-500/8",
  },
  emerald: {
    icon: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    hover: "hover:border-emerald-500/40 hover:shadow-emerald-500/8",
  },
  amber: {
    icon: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    hover: "hover:border-amber-500/40 hover:shadow-amber-500/8",
  },
  violet: {
    icon: "text-violet-400",
    bg: "bg-violet-500/10",
    border: "border-violet-500/20",
    hover: "hover:border-violet-500/40 hover:shadow-violet-500/8",
  },
  rose: {
    icon: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/20",
    hover: "hover:border-rose-500/40 hover:shadow-rose-500/8",
  },
};

function NavModuleCard({
  href,
  icon: Icon,
  title,
  description,
  accent = "brand",
}: NavModuleCardProps) {
  const colors = ACCENT_MAP[accent];

  return (
    <Link href={href} className="group block">
      <div
        className={cn(
          "relative rounded-xl border p-5 transition-all duration-200",
          "bg-[var(--bg-elevated)]",
          colors.border,
          colors.hover,
          "hover:shadow-lg"
        )}
      >
        <div
          className={cn(
            "mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg",
            colors.bg,
            "transition-transform duration-200 group-hover:scale-110"
          )}
        >
          <Icon size={17} className={colors.icon} />
        </div>
        <h3 className="text-sm font-semibold text-surface-100 mb-1 group-hover:text-white transition-colors">
          {title}
        </h3>
        <p className="text-xs text-surface-500 leading-relaxed line-clamp-2">
          {description}
        </p>
        <ArrowRight
          size={13}
          className={cn(
            "absolute bottom-4 right-4 text-surface-700",
            "transition-all duration-200",
            "group-hover:text-surface-400 group-hover:translate-x-0.5"
          )}
        />
      </div>
    </Link>
  );
}

// ── Navigation modules config ─────────────────────────────────────────────────

const NAV_MODULES: NavModuleCardProps[] = [
  {
    href: "/dashboard/market-overview",
    icon: Globe,
    title: "Market Overview",
    description:
      "Indices, sectors, treasury yields, commodities, forex, crypto and live news.",
    accent: "brand",
  },
  {
    href: "/dashboard/screener",
    icon: Search,
    title: "Stock Screener",
    description:
      "Filter thousands of equities by fundamentals, valuation, and sector.",
    accent: "emerald",
  },
  {
    href: "/dashboard/portfolio",
    icon: Briefcase,
    title: "Portfolio",
    description:
      "Track holdings, P&L, allocation, and risk metrics across your positions.",
    accent: "gold",
  },
  {
    href: "/dashboard/bonds",
    icon: DollarSign,
    title: "Bond Analytics",
    description:
      "Price bonds, solve for YTM, bootstrap the yield curve, and compute duration.",
    accent: "amber",
  },
  {
    href: "/dashboard/valuation",
    icon: LineChart,
    title: "Valuation",
    description:
      "DCF models, comparable company analysis, and intrinsic value estimates.",
    accent: "violet",
  },
  {
    href: "/dashboard/risk",
    icon: Cpu,
    title: "Monte Carlo",
    description:
      "Simulate portfolio paths, estimate loss probabilities, and stress-test scenarios.",
    accent: "rose",
  },
];

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { data, isLoading } = useMarketSummary();
  const recentTickers = useAppStore((s) => s.recentTickers);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Pick key indices + VIX for pulse row
  const sp500 = data?.usIndices?.find((i) => i.symbol === "SPX") ?? data?.usIndices?.[0];
  const djia = data?.usIndices?.find((i) => i.symbol === "DJIA") ?? data?.usIndices?.[1];
  const nasdaq = data?.usIndices?.find((i) => i.symbol === "COMP") ?? data?.usIndices?.[2];
  const russell = data?.usIndices?.find((i) => i.symbol === "RUT") ?? data?.usIndices?.[3];
  const vix = data?.vix;

  // Yield 10Y from treasuries
  const yield10y = data?.treasuryYields?.find((y) => y.label === "10Y");

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* ── Welcome Header ────────────────────────────────────────────────── */}
      <motion.div variants={itemVariants} className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-surface-100 leading-none mb-1.5">
            Dashboard
          </h1>
          <div className="flex items-center gap-1.5 text-surface-500">
            <Clock size={12} />
            <span className="text-xs">{today}</span>
          </div>
        </div>
      </motion.div>

      {/* ── Market Pulse Row ──────────────────────────────────────────────── */}
      <motion.section variants={itemVariants}>
        <div className="flex items-center gap-2 mb-3">
          <Activity size={13} className="text-surface-500" />
          <h2 className="text-xs font-semibold uppercase tracking-widest text-surface-500">
            Market Pulse
          </h2>
          {!isLoading && (
            <span className="ml-auto flex items-center gap-1 text-[10px] text-surface-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {sp500 && (
              <PulseCard
                label="S&P 500"
                value={formatNumber(sp500.value, 0)}
                change={sp500.change}
                changePct={sp500.changePercent}
              />
            )}
            {djia && (
              <PulseCard
                label="DJIA"
                value={formatNumber(djia.value, 0)}
                change={djia.change}
                changePct={djia.changePercent}
              />
            )}
            {nasdaq && (
              <PulseCard
                label="NASDAQ"
                value={formatNumber(nasdaq.value, 0)}
                change={nasdaq.change}
                changePct={nasdaq.changePercent}
              />
            )}
            {russell && (
              <PulseCard
                label="Russell 2K"
                value={formatNumber(russell.value, 0)}
                change={russell.change}
                changePct={russell.changePercent}
              />
            )}
            {yield10y && (
              <PulseCard
                label="10Y Yield"
                value={`${yield10y.yield.toFixed(2)}%`}
                change={yield10y.change}
                changePct={(yield10y.change / yield10y.previousYield) * 100}
              />
            )}
            {vix && (
              <PulseCard
                label="VIX"
                value={formatNumber(vix.value, 2)}
                change={vix.change}
                changePct={vix.changePercent}
                isVIX
              />
            )}
          </div>
        )}
      </motion.section>

      {/* ── Navigation Grid ───────────────────────────────────────────────── */}
      <motion.section variants={itemVariants}>
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-surface-500">
            Tools & Modules
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {NAV_MODULES.map((mod) => (
            <motion.div key={mod.href} variants={itemVariants}>
              <NavModuleCard {...mod} />
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* ── Recently Viewed ───────────────────────────────────────────────── */}
      {recentTickers.length > 0 && (
        <motion.section variants={itemVariants}>
          <div className="flex items-center gap-2 mb-3">
            <Clock size={13} className="text-surface-500" />
            <h2 className="text-xs font-semibold uppercase tracking-widest text-surface-500">
              Recently Viewed
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentTickers.map((ticker) => (
              <Link
                key={ticker}
                href={`/dashboard/stocks/${ticker}`}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5",
                  "border border-white/8 bg-[var(--bg-elevated)]",
                  "text-xs font-semibold text-surface-300",
                  "transition-all duration-150",
                  "hover:border-brand-500/40 hover:text-brand-300 hover:bg-brand-500/5"
                )}
              >
                <span className="font-mono">{ticker}</span>
              </Link>
            ))}
          </div>
        </motion.section>
      )}

      {/* ── Quick Stats Footer (sector snapshot) ─────────────────────────── */}
      {!isLoading && data?.sectorPerformance && data.sectorPerformance.length > 0 && (
        <motion.section variants={itemVariants}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-surface-500">
                Sector Snapshot
              </h2>
            </div>
            <Link
              href="/dashboard/market-overview"
              className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors"
            >
              Full overview <ArrowRight size={11} />
            </Link>
          </div>
          <Card className="border-white/8 bg-[var(--bg-elevated)]">
            <CardContent className="p-4">
              <div className="flex flex-wrap gap-2">
                {data.sectorPerformance
                  .slice()
                  .sort((a, b) => b.changePercent - a.changePercent)
                  .map((sector) => (
                    <div
                      key={sector.sector}
                      className="flex items-center gap-1.5"
                    >
                      <span className="text-xs text-surface-400 truncate max-w-[110px]">
                        {sector.sector
                          .replace("Communication Services", "Comm. Svcs")
                          .replace("Consumer Discretionary", "Cons. Discr.")
                          .replace("Consumer Staples", "Cons. Staples")
                          .replace("Information Technology", "Info Tech")}
                      </span>
                      <Badge
                        variant={
                          sector.changePercent > 0 ? "positive" : "negative"
                        }
                        className="text-[10px] font-mono"
                      >
                        {formatPercent(sector.changePercent)}
                      </Badge>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </motion.section>
      )}
    </motion.div>
  );
}
