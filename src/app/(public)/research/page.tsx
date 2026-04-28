"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, User, Search, ArrowRight, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { research } from "@/content/research";
import { formatShortDate } from "@/lib/utils";
import { SampleBadge } from "@/components/public/sample-badge";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.06 },
  }),
};

type Category = "all" | "equity-note" | "fixed-income-strategy" | "macro-strategy" | "sector-brief" | "earnings-preview";

const categories: { value: Category; label: string }[] = [
  { value: "all", label: "All Reports" },
  { value: "equity-note", label: "Equity Notes" },
  { value: "fixed-income-strategy", label: "Fixed Income" },
  { value: "macro-strategy", label: "Macro Strategy" },
  { value: "sector-brief", label: "Sector Briefs" },
  { value: "earnings-preview", label: "Earnings Previews" },
];

const categoryColors: Record<string, string> = {
  "equity-note": "text-purple-300 bg-purple-500/10 border-purple-500/20",
  "fixed-income-strategy": "text-gold-300 bg-gold-500/10 border-gold-500/20",
  "macro-strategy": "text-brand-300 bg-brand-500/10 border-brand-500/20",
  "sector-brief": "text-amber-300 bg-amber-500/10 border-amber-500/20",
  "earnings-preview": "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
};

const categoryLabels: Record<string, string> = {
  "equity-note": "Equity Note",
  "fixed-income-strategy": "Fixed Income",
  "macro-strategy": "Macro Strategy",
  "sector-brief": "Sector Brief",
  "earnings-preview": "Earnings Preview",
};

function RatingBadge({ rating }: { rating?: string }) {
  if (!rating) return null;
  let color = "text-amber-300 bg-amber-500/10 border-amber-500/20";
  let Icon = Minus;
  if (rating === "Buy" || rating === "Overweight") {
    color = "text-emerald-300 bg-emerald-500/10 border-emerald-500/20";
    Icon = TrendingUp;
  } else if (rating === "Sell" || rating === "Underweight") {
    color = "text-red-300 bg-red-500/10 border-red-500/20";
    Icon = TrendingDown;
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${color}`}
    >
      <Icon size={10} />
      {rating}
    </span>
  );
}

export default function ResearchPage() {
  const [activeCategory, setActiveCategory] = React.useState<Category>("all");
  const [search, setSearch] = React.useState("");

  const filtered = React.useMemo(() => {
    return research.filter((report) => {
      const matchCategory = activeCategory === "all" || report.category === activeCategory;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        report.title.toLowerCase().includes(q) ||
        report.summary.toLowerCase().includes(q) ||
        report.author.toLowerCase().includes(q) ||
        (report.ticker ?? "").toLowerCase().includes(q) ||
        (report.companyName ?? "").toLowerCase().includes(q) ||
        report.tags.some((t) => t.toLowerCase().includes(q));
      return matchCategory && matchSearch;
    });
  }, [activeCategory, search]);

  return (
    <div className="min-h-screen bg-[#080d14]">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[700px] h-[400px] opacity-12"
            style={{
              background: "radial-gradient(ellipse at top, #c8a951 0%, transparent 65%)",
              filter: "blur(70px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gold-400">
              In-Depth Research
            </p>
            <h1 className="mb-5 text-4xl sm:text-5xl font-bold text-white tracking-tight">
              Research &amp; Reports
            </h1>
            <p className="mx-auto max-w-xl text-lg text-surface-400 leading-relaxed">
              Equity initiations, fixed income strategy, macro outlooks, and sector deep-dives — with explicit models, documented assumptions, and honest risk assessment.
            </p>
            <div className="mt-5 flex justify-center">
              <SampleBadge label="Sample reports · illustrative only" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── FILTERS ───────────────────────────────────────────────────────── */}
      <div className="sticky top-[var(--navbar-height,64px)] z-30 border-b border-white/8 bg-[#080d14]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setActiveCategory(cat.value)}
                  className={`flex-shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all duration-150 ${
                    activeCategory === cat.value
                      ? "bg-gold-500 text-surface-950 shadow-lg shadow-gold-500/20"
                      : "text-surface-400 hover:text-surface-200 hover:bg-white/5"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative flex-shrink-0 w-full sm:w-60">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-600" />
              <input
                type="search"
                placeholder="Search reports, tickers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 pl-8 pr-3 py-2 text-xs text-surface-300 placeholder:text-surface-600 focus:border-gold-500/40 focus:outline-none focus:ring-1 focus:ring-gold-500/20"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── REPORTS ───────────────────────────────────────────────────────── */}
      <section className="py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          {filtered.length === 0 ? (
            <div className="py-20 text-center text-surface-500">
              No research matches your filter criteria.
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {filtered.map((report, i) => (
                <motion.article
                  key={report.id}
                  initial="hidden"
                  animate="visible"
                  custom={i}
                  variants={fadeUp}
                  className="group rounded-2xl border border-white/8 bg-white/3 overflow-hidden transition-all duration-300 hover:border-white/15 hover:bg-white/5"
                >
                  {/* Gold top accent */}
                  <div className="h-[2px] w-full bg-gradient-to-r from-gold-500/40 via-gold-400/20 to-transparent" />

                  <div className="p-6 sm:p-7">
                    {/* Meta */}
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          categoryColors[report.category] ?? "text-surface-300 bg-surface-800 border-surface-700"
                        }`}
                      >
                        {categoryLabels[report.category] ?? report.category}
                      </span>
                      <RatingBadge rating={report.rating} />
                      {report.ticker && (
                        <span className="font-mono text-xs text-gold-400 bg-gold-500/8 border border-gold-500/20 rounded px-2 py-0.5">
                          {report.ticker}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs text-surface-600 ml-auto">
                        <Clock size={11} />
                        {report.readingTimeMinutes} min
                      </span>
                    </div>

                    {/* Title */}
                    <Link href={`/research/${report.slug}`}>
                      <h2 className="mb-2 text-lg font-semibold text-white group-hover:text-gold-300 transition-colors leading-snug">
                        {report.title}
                      </h2>
                    </Link>

                    {/* Subtitle */}
                    {report.subtitle && (
                      <p className="mb-3 text-sm text-surface-500 leading-relaxed">
                        {report.subtitle}
                      </p>
                    )}

                    {/* Summary */}
                    <p className="text-sm text-surface-500 leading-relaxed line-clamp-3 mb-5">
                      {report.summary}
                    </p>

                    {/* Footer */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/6">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <User size={12} className="text-surface-600" />
                          <span className="text-xs text-surface-500">{report.author}</span>
                        </div>
                        <span className="text-xs text-surface-600">
                          {formatShortDate(report.publishedAt)}
                        </span>
                        {report.priceTarget && (
                          <span className="text-xs font-semibold text-gold-400">
                            PT: {report.priceTarget.currency}{report.priceTarget.value} · {report.priceTarget.horizon}
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/research/${report.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/25 bg-gold-500/8 px-4 py-2 text-xs font-semibold text-gold-400 hover:bg-gold-500/15 transition-all flex-shrink-0"
                      >
                        View Full Report
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
