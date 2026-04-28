"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, User, Search, ArrowRight } from "lucide-react";
import { commentary } from "@/content/commentary";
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

type Category = "all" | "macro" | "earnings" | "fixed-income" | "equity" | "sector";

const categories: { value: Category; label: string }[] = [
  { value: "all", label: "All" },
  { value: "macro", label: "Macro" },
  { value: "earnings", label: "Earnings" },
  { value: "fixed-income", label: "Fixed Income" },
  { value: "equity", label: "Equity" },
  { value: "sector", label: "Sector" },
];

const categoryColors: Record<string, string> = {
  macro: "text-brand-300 bg-brand-500/10 border-brand-500/20",
  earnings: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  "fixed-income": "text-gold-300 bg-gold-500/10 border-gold-500/20",
  equity: "text-purple-300 bg-purple-500/10 border-purple-500/20",
  sector: "text-amber-300 bg-amber-500/10 border-amber-500/20",
};

const categoryLabels: Record<string, string> = {
  macro: "Macro",
  earnings: "Earnings",
  "fixed-income": "Fixed Income",
  equity: "Equity",
  sector: "Sector",
};

export default function CommentaryPage() {
  const [activeCategory, setActiveCategory] = React.useState<Category>("all");
  const [search, setSearch] = React.useState("");

  const filtered = React.useMemo(() => {
    return commentary.filter((post) => {
      const matchCategory = activeCategory === "all" || post.category === activeCategory;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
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
              background: "radial-gradient(ellipse at top center, #4c6ef5 0%, transparent 65%)",
              filter: "blur(60px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Analysis & Insight
            </p>
            <h1 className="mb-5 text-4xl sm:text-5xl font-bold text-white tracking-tight">
              Market Commentary
            </h1>
            <p className="mx-auto max-w-xl text-lg text-surface-400 leading-relaxed">
              Macro strategy, earnings analysis, fixed income positioning, and sector views — from analysts with skin in the game.
            </p>
            <div className="mt-5 flex justify-center">
              <SampleBadge label="Sample posts · illustrative only" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── FILTERS ───────────────────────────────────────────────────────── */}
      <div className="sticky top-[var(--navbar-height,64px)] z-30 border-b border-white/8 bg-[#080d14]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Category tabs */}
            <div className="flex gap-1 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setActiveCategory(cat.value)}
                  className={`flex-shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all duration-150 ${
                    activeCategory === cat.value
                      ? "bg-brand-500 text-white shadow-lg shadow-brand-500/20"
                      : "text-surface-400 hover:text-surface-200 hover:bg-white/5"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative flex-shrink-0 w-full sm:w-56">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-600"
              />
              <input
                type="search"
                placeholder="Search commentary..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 pl-8 pr-3 py-2 text-xs text-surface-300 placeholder:text-surface-600 focus:border-brand-500/50 focus:outline-none focus:ring-1 focus:ring-brand-500/30"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── ARTICLES ──────────────────────────────────────────────────────── */}
      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {filtered.length === 0 ? (
            <div className="py-20 text-center text-surface-500">
              No commentary matches your filter criteria.
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {filtered.map((post, i) => (
                <motion.article
                  key={post.id}
                  initial="hidden"
                  animate="visible"
                  custom={i}
                  variants={fadeUp}
                  className="group flex flex-col rounded-2xl border border-white/8 bg-white/3 overflow-hidden transition-all duration-300 hover:border-white/15 hover:bg-white/5"
                >
                  <div className="flex flex-col flex-1 p-6">
                    {/* Meta row */}
                    <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          categoryColors[post.category] ?? "text-surface-300 bg-surface-800 border-surface-700"
                        }`}
                      >
                        {categoryLabels[post.category] ?? post.category}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 text-xs text-surface-600">
                          <Clock size={11} />
                          {post.readingTimeMinutes} min
                        </span>
                        <span className="text-xs text-surface-600">
                          {formatShortDate(post.publishedAt)}
                        </span>
                      </div>
                    </div>

                    {/* Title */}
                    <Link href={`/commentary/${post.slug}`}>
                      <h2 className="mb-2 text-base font-semibold text-white leading-snug group-hover:text-brand-300 transition-colors line-clamp-3">
                        {post.title}
                      </h2>
                    </Link>

                    {/* Subtitle */}
                    {post.subtitle && (
                      <p className="mb-3 text-sm text-surface-500 leading-snug line-clamp-2">
                        {post.subtitle}
                      </p>
                    )}

                    {/* Summary */}
                    <p className="flex-1 text-sm text-surface-500 leading-relaxed line-clamp-3 mb-4">
                      {post.summary}
                    </p>

                    {/* Tags */}
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      {post.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-white/8 bg-white/3 px-2 py-0.5 text-xs text-surface-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-white/6">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
                          <User size={11} className="text-brand-400" />
                        </div>
                        <span className="text-xs text-surface-500">{post.author}</span>
                      </div>
                      <Link
                        href={`/commentary/${post.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors"
                      >
                        Read <ArrowRight size={12} />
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
