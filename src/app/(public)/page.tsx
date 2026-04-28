"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BarChart2,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Shield,
  Layers,
  Award,
  Clock,
  User,
  ChevronRight,
} from "lucide-react";
import { TickerTape } from "@/components/layout/ticker-tape";
import { Badge } from "@/components/ui/badge";
import { commentary } from "@/content/commentary";
import { research } from "@/content/research";
import { testimonials } from "@/content/testimonials";
import { siteConfig } from "@/content/site";
import { SampleBadge } from "@/components/public/sample-badge";
import { formatDate, formatShortDate } from "@/lib/utils";

/* ── Animation variants ────────────────────────────────────────────────────── */
const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.1 },
  }),
};

const fadeIn = {
  hidden: { opacity: 0 },
  visible: (i = 0) => ({
    opacity: 1,
    transition: { duration: 0.5, delay: i * 0.08 },
  }),
};

/* ── Value Propositions ────────────────────────────────────────────────────── */
const valueProps = [
  {
    icon: BarChart2,
    title: "Rigorous Analysis",
    description:
      "Every report is built on primary source research, multi-stage financial models, and explicit assumptions — documented, stress-tested, and intellectually honest.",
    accent: "brand",
  },
  {
    icon: TrendingUp,
    title: "Real-Time Analytics",
    description:
      "Institutional-grade tools for DCF modeling, portfolio construction, factor analysis, and bond screening — available to every subscriber.",
    accent: "gold",
  },
  {
    icon: Layers,
    title: "Fixed Income Expertise",
    description:
      "Depth in investment-grade credit, high yield, rates strategy, and duration management — a capability set rarely found outside the sell side.",
    accent: "brand",
  },
  {
    icon: Shield,
    title: "Institutional Quality",
    description:
      "No conflicts. No issuer payments. No softened conclusions to protect relationships. Just rigorous, independent research published with conviction.",
    accent: "gold",
  },
];

/* ── Category color map ────────────────────────────────────────────────────── */
const categoryColors: Record<string, string> = {
  macro: "text-brand-300 bg-brand-500/10 border-brand-500/20",
  earnings: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  "fixed-income": "text-gold-300 bg-gold-500/10 border-gold-500/20",
  equity: "text-purple-300 bg-purple-500/10 border-purple-500/20",
  sector: "text-amber-300 bg-amber-500/10 border-amber-500/20",
  "equity-note": "text-purple-300 bg-purple-500/10 border-purple-500/20",
  "fixed-income-strategy": "text-gold-300 bg-gold-500/10 border-gold-500/20",
  "macro-strategy": "text-brand-300 bg-brand-500/10 border-brand-500/20",
  "sector-brief": "text-amber-300 bg-amber-500/10 border-amber-500/20",
  "earnings-preview": "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
};

const categoryLabels: Record<string, string> = {
  macro: "Macro",
  earnings: "Earnings",
  "fixed-income": "Fixed Income",
  equity: "Equity",
  sector: "Sector",
  "equity-note": "Equity Note",
  "fixed-income-strategy": "Fixed Income",
  "macro-strategy": "Macro Strategy",
  "sector-brief": "Sector Brief",
  "earnings-preview": "Earnings Preview",
};

/* ── Rating badge color ────────────────────────────────────────────────────── */
function ratingColor(rating?: string) {
  if (!rating) return "text-surface-400 bg-surface-800 border-surface-700";
  if (rating === "Buy" || rating === "Overweight")
    return "text-emerald-300 bg-emerald-500/10 border-emerald-500/20";
  if (rating === "Sell" || rating === "Underweight")
    return "text-red-300 bg-red-500/10 border-red-500/20";
  return "text-amber-300 bg-amber-500/10 border-amber-500/20";
}

/* ── Featured commentary items ─────────────────────────────────────────────── */
const featuredCommentary = commentary.filter((c) => c.featured).slice(0, 3);
const featuredResearch = research.filter((r) => r.featured).slice(0, 3);
const featuredTestimonials = testimonials.filter((t) => t.featured);

/* ════════════════════════════════════════════════════════════════════════════
   HOMEPAGE
════════════════════════════════════════════════════════════════════════════ */
export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative isolate min-h-[88vh] flex flex-col items-center justify-center overflow-hidden">
        {/* Animated gradient background */}
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          aria-hidden="true"
        >
          {/* Deep base */}
          <div className="absolute inset-0 bg-[#080d14]" />
          {/* Radial glow — brand blue */}
          <div
            className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[600px] rounded-full opacity-25"
            style={{
              background:
                "radial-gradient(ellipse at center, #4c6ef5 0%, transparent 70%)",
              filter: "blur(80px)",
            }}
          />
          {/* Secondary glow — gold */}
          <div
            className="absolute right-1/4 bottom-1/4 w-[500px] h-[400px] rounded-full opacity-15"
            style={{
              background:
                "radial-gradient(ellipse at center, #c8a951 0%, transparent 70%)",
              filter: "blur(100px)",
            }}
          />
          {/* Grid overlay */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
              backgroundSize: "80px 80px",
            }}
          />
          {/* Bottom fade */}
          <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-[#080d14] to-transparent" />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center pt-20 pb-16">
          {/* Eyebrow */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={0}
            variants={fadeUp}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-500/25 bg-brand-500/8 px-4 py-1.5 text-xs font-medium text-brand-300"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400 animate-pulse" />
            Independent Financial Research &amp; Analytics
          </motion.div>

          {/* Wordmark / headline */}
          <motion.h1
            initial="hidden"
            animate="visible"
            custom={1}
            variants={fadeUp}
            className="mb-6 font-display font-bold tracking-tight leading-[1.05]"
          >
            <span
              className="block text-5xl sm:text-6xl lg:text-7xl xl:text-8xl text-brand-400"
              style={{ letterSpacing: "-0.02em" }}
            >
              MERIDIAN
            </span>
            <span
              className="block text-4xl sm:text-5xl lg:text-6xl xl:text-7xl text-gold-500"
              style={{ letterSpacing: "0.04em" }}
            >
              CAPITAL RESEARCH
            </span>
          </motion.h1>

          {/* Tagline */}
          <motion.p
            initial="hidden"
            animate="visible"
            custom={2}
            variants={fadeUp}
            className="mb-4 text-xl sm:text-2xl font-light tracking-wide text-surface-300"
          >
            {siteConfig.tagline}
          </motion.p>

          {/* Description */}
          <motion.p
            initial="hidden"
            animate="visible"
            custom={3}
            variants={fadeUp}
            className="mx-auto mb-10 max-w-2xl text-base sm:text-lg text-surface-500 leading-relaxed"
          >
            {siteConfig.description}
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={4}
            variants={fadeUp}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2.5 rounded-xl bg-brand-500 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-brand-500/30 transition-all duration-200 hover:bg-brand-600 hover:shadow-brand-500/40 hover:-translate-y-0.5 active:translate-y-0"
            >
              <BarChart2 size={18} />
              Launch Platform
              <ArrowRight size={16} className="opacity-70 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/research"
              className="group inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-7 py-3.5 text-base font-semibold text-surface-200 backdrop-blur-sm transition-all duration-200 hover:border-white/25 hover:bg-white/10 hover:-translate-y-0.5"
            >
              <BookOpen size={18} />
              Read Research
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── TICKER TAPE ───────────────────────────────────────────────────── */}
      <TickerTape />

      {/* ── WHY MERIDIAN ──────────────────────────────────────────────────── */}
      <section className="relative py-24 bg-[#080d14]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-14 text-center"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Why Meridian
            </p>
            <h2 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              The Standard You Deserve
            </h2>
            <p className="mx-auto max-w-xl text-surface-400 text-lg leading-relaxed">
              Research without conflicts. Analysis without compromise. Tools without limits.
            </p>
          </motion.div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {valueProps.map((vp, i) => {
              const Icon = vp.icon;
              return (
                <motion.div
                  key={vp.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-60px" }}
                  custom={i}
                  variants={fadeUp}
                  className="group relative rounded-2xl border border-white/8 bg-white/3 p-6 transition-all duration-300 hover:border-white/15 hover:bg-white/5"
                >
                  <div
                    className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border ${
                      vp.accent === "gold"
                        ? "border-gold-500/25 bg-gold-500/10 text-gold-400"
                        : "border-brand-500/25 bg-brand-500/10 text-brand-400"
                    }`}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className="mb-2 text-base font-semibold text-white">
                    {vp.title}
                  </h3>
                  <p className="text-sm text-surface-500 leading-relaxed">
                    {vp.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FEATURED COMMENTARY ───────────────────────────────────────────── */}
      <section className="py-24 bg-surface-950/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-12 flex items-end justify-between"
          >
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-brand-400">
                Latest
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Market Commentary
              </h2>
            </div>
            <Link
              href="/commentary"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-brand-400 hover:text-brand-300 transition-colors"
            >
              View all commentary
              <ChevronRight size={16} />
            </Link>
          </motion.div>

          <div className="grid gap-6 lg:grid-cols-3">
            {featuredCommentary.map((post, i) => (
              <motion.article
                key={post.id}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
                variants={fadeUp}
                className="group flex flex-col rounded-2xl border border-white/8 bg-white/3 overflow-hidden transition-all duration-300 hover:border-white/15 hover:bg-white/5 hover:-translate-y-1"
              >
                {/* Top color band */}
                <div className="h-1 w-full bg-gradient-to-r from-brand-500/60 via-brand-400/40 to-transparent" />

                <div className="flex flex-col flex-1 p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        categoryColors[post.category] ?? "text-surface-300 bg-surface-800 border-surface-700"
                      }`}
                    >
                      {categoryLabels[post.category] ?? post.category}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-surface-600">
                      <Clock size={11} />
                      {post.readingTimeMinutes} min read
                    </span>
                  </div>

                  <h3 className="mb-2 text-base font-semibold text-white leading-snug group-hover:text-brand-300 transition-colors line-clamp-3">
                    {post.title}
                  </h3>
                  <p className="mb-4 text-sm text-surface-500 leading-relaxed line-clamp-3 flex-1">
                    {post.summary}
                  </p>

                  <div className="flex items-center justify-between pt-4 border-t border-white/6">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-6 w-6 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
                        <User size={11} className="text-brand-400" />
                      </div>
                      <span className="text-xs text-surface-500 truncate">{post.author}</span>
                    </div>
                    <span className="text-xs text-surface-600 flex-shrink-0 ml-2">
                      {formatShortDate(post.publishedAt)}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/commentary/${post.slug}`}
                  className="flex items-center justify-center gap-1.5 border-t border-white/6 px-6 py-3 text-xs font-medium text-brand-400 hover:text-brand-300 hover:bg-brand-500/5 transition-all"
                  aria-label={`Read ${post.title}`}
                >
                  Read article
                  <ArrowRight size={13} />
                </Link>
              </motion.article>
            ))}
          </div>

          <div className="mt-6 text-center sm:hidden">
            <Link
              href="/commentary"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-400 hover:text-brand-300 transition-colors"
            >
              View all commentary <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── RESEARCH REPORTS TEASER ──────────────────────────────────────── */}
      <section className="py-24 bg-[#080d14]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-12 flex items-end justify-between"
          >
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gold-400">
                Research
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Latest Reports
              </h2>
            </div>
            <Link
              href="/research"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-gold-400 hover:text-gold-300 transition-colors"
            >
              All reports
              <ChevronRight size={16} />
            </Link>
          </motion.div>

          <div className="flex flex-col gap-4">
            {featuredResearch.map((report, i) => (
              <motion.article
                key={report.id}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-40px" }}
                custom={i}
                variants={fadeUp}
                className="group rounded-2xl border border-white/8 bg-white/3 p-6 transition-all duration-300 hover:border-white/15 hover:bg-white/5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          categoryColors[report.category] ?? "text-surface-300 bg-surface-800 border-surface-700"
                        }`}
                      >
                        {categoryLabels[report.category] ?? report.category}
                      </span>
                      {report.rating && (
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ratingColor(report.rating)}`}
                        >
                          {report.rating}
                        </span>
                      )}
                      {report.ticker && (
                        <span className="font-mono text-xs text-surface-400 bg-surface-800 border border-surface-700 rounded px-1.5 py-0.5">
                          {report.ticker}
                        </span>
                      )}
                    </div>
                    <h3 className="mb-2 text-base font-semibold text-white group-hover:text-gold-300 transition-colors leading-snug line-clamp-2">
                      {report.title}
                    </h3>
                    <p className="text-sm text-surface-500 leading-relaxed line-clamp-2">
                      {report.summary}
                    </p>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-2 flex-shrink-0">
                    <span className="text-xs text-surface-600 whitespace-nowrap">
                      {formatShortDate(report.publishedAt)}
                    </span>
                    {report.priceTarget && (
                      <span className="text-sm font-semibold text-gold-400 whitespace-nowrap">
                        PT: ${report.priceTarget.value}
                      </span>
                    )}
                    <Link
                      href={`/research/${report.slug}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-gold-500/25 bg-gold-500/8 px-3 py-1.5 text-xs font-medium text-gold-400 hover:bg-gold-500/15 transition-all whitespace-nowrap"
                    >
                      View report <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────────────────── */}
      <section className="py-24 bg-surface-950/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-14 text-center"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Trusted By
            </p>
            <h2 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              What Our Subscribers Say
            </h2>
            <div className="flex justify-center">
              <SampleBadge label="Sample testimonials · illustrative only" />
            </div>
          </motion.div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredTestimonials.map((t, i) => (
              <motion.figure
                key={t.id}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
                variants={fadeUp}
                className="flex flex-col rounded-2xl border border-white/8 bg-white/3 p-6"
              >
                {/* Quote marks */}
                <div className="mb-4 text-5xl leading-none font-serif text-brand-400/30 select-none">
                  &ldquo;
                </div>
                <blockquote className="flex-1 text-sm text-surface-300 leading-relaxed mb-6">
                  {t.quote}
                </blockquote>
                <figcaption className="flex items-center gap-3 pt-4 border-t border-white/6">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-brand-500/30 to-brand-700/20 border border-brand-500/25 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-brand-300">
                      {t.attribution.charAt(0)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{t.attribution}</p>
                    <p className="text-xs text-surface-500 truncate">{t.organization}</p>
                  </div>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ─────────────────────────────────────────────────────── */}
      <section className="relative py-32 overflow-hidden bg-[#080d14]">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] rounded-full opacity-20"
            style={{
              background:
                "radial-gradient(ellipse at center, #4c6ef5 0%, transparent 70%)",
              filter: "blur(80px)",
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Get Started
            </p>
            <h2 className="mb-6 text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight">
              Precision analytics.<br />
              <span className="text-brand-400">Informed conviction.</span>
            </h2>
            <p className="mx-auto mb-10 max-w-lg text-lg text-surface-400 leading-relaxed">
              Join institutional investors, family offices, and serious individual investors who rely on Meridian for independent, data-driven research.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2.5 rounded-xl bg-brand-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-brand-500/30 transition-all duration-200 hover:bg-brand-600 hover:-translate-y-0.5"
              >
                <BarChart2 size={18} />
                Launch Platform
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-8 py-4 text-base font-semibold text-surface-200 transition-all duration-200 hover:border-white/25 hover:bg-white/10 hover:-translate-y-0.5"
              >
                About the Firm
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
