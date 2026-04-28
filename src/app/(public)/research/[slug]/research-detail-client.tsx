"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  User,
  Calendar,
  Tag,
  Printer,
  Download,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ChevronRight,
  Target,
  Minus,
} from "lucide-react";
import type { ResearchReport } from "@/content/research";
import { formatDate, formatShortDate } from "@/lib/utils";
import { SampleBadge } from "@/components/public/sample-badge";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.07 },
  }),
};

const categoryColors: Record<string, string> = {
  "equity-note": "text-purple-300 bg-purple-500/10 border-purple-500/20",
  "fixed-income-strategy": "text-gold-300 bg-gold-500/10 border-gold-500/20",
  "macro-strategy": "text-brand-300 bg-brand-500/10 border-brand-500/20",
  "sector-brief": "text-amber-300 bg-amber-500/10 border-amber-500/20",
  "earnings-preview": "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
};

const categoryLabels: Record<string, string> = {
  "equity-note": "Equity Note",
  "fixed-income-strategy": "Fixed Income Strategy",
  "macro-strategy": "Macro Strategy",
  "sector-brief": "Sector Brief",
  "earnings-preview": "Earnings Preview",
};

function ratingConfig(rating?: string) {
  if (!rating) return { color: "text-amber-300 bg-amber-500/10 border-amber-500/20", Icon: Minus };
  if (rating === "Buy" || rating === "Overweight")
    return { color: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20", Icon: TrendingUp };
  if (rating === "Sell" || rating === "Underweight")
    return { color: "text-red-300 bg-red-500/10 border-red-500/20", Icon: TrendingDown };
  return { color: "text-amber-300 bg-amber-500/10 border-amber-500/20", Icon: Minus };
}

/* Render body text */
function renderBody(body: string) {
  const paragraphs = body.split(/\n\n+/);
  return paragraphs.map((paragraph, i) => {
    const headingMatch = paragraph.match(/^\*\*(.+)\*\*\s*$/);
    if (headingMatch) {
      return (
        <h3 key={i} className="mt-10 mb-4 text-xl font-bold text-white leading-snug">
          {headingMatch[1]}
        </h3>
      );
    }
    const italicHeading = paragraph.match(/^\*([^*]+)\*\s*$/);
    if (italicHeading) {
      return (
        <p key={i} className="mt-6 mb-2 text-sm font-semibold italic text-gold-300">
          {italicHeading[1]}
        </p>
      );
    }
    const parts = paragraph.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((part, j) => {
      const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
      if (boldMatch) {
        return <strong key={j} className="text-white font-semibold">{boldMatch[1]}</strong>;
      }
      return part;
    });
    return (
      <p key={i} className="mb-5 text-surface-300 leading-[1.8] text-base sm:text-[1.0625rem]">
        {rendered}
      </p>
    );
  });
}

interface Props {
  report: ResearchReport;
  related: ResearchReport[];
}

export function ResearchDetailClient({ report, related }: Props) {
  const catColor = categoryColors[report.category] ?? "text-surface-300 bg-surface-800 border-surface-700";
  const catLabel = categoryLabels[report.category] ?? report.category;
  const { color: ratingColor, Icon: RatingIcon } = ratingConfig(report.rating);

  const downsideRisks = report.keyRisks.filter((r) => r.type === "downside");
  const upsideRisks = report.keyRisks.filter((r) => r.type === "upside");

  const handleDownloadPdf = () => {
    // Use the browser's native print-to-PDF; our @media print styles
    // reformat the report with firm branding and drop dark-mode chrome.
    if (typeof window !== "undefined") window.print();
  };

  return (
    <div className="min-h-screen bg-[#080d14] print-surface">
      {/* ── Print-only branded header (visible only when printing) ───── */}
      <div className="print-only pdf-report-header">
        <div className="brand">
          MERIDIAN <span className="accent">CAPITAL</span> RESEARCH
        </div>
        <div className="meta">
          <div>{catLabel}</div>
          <div>{formatDate(report.publishedAt)}</div>
          {report.ticker && <div>{report.ticker}</div>}
        </div>
      </div>

      {/* Floating actions — hidden in print */}
      <div className="print:hidden fixed bottom-6 right-6 z-40 flex flex-col gap-2">
        <button
          onClick={handleDownloadPdf}
          className="flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-3.5 py-2 text-xs font-semibold text-gold-300 shadow-xl backdrop-blur-sm hover:bg-gold-500/25 hover:text-gold-200 hover:border-gold-500/60 transition-all"
          aria-label="Download report as PDF"
        >
          <Download size={13} />
          Download PDF
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-surface-900/90 px-3 py-2 text-xs text-surface-400 shadow-xl backdrop-blur-sm hover:text-white hover:border-white/25 transition-all"
          aria-label="Print report"
        >
          <Printer size={13} />
          Print
        </button>
      </div>

      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[700px] h-[400px] opacity-10"
            style={{
              background: "radial-gradient(ellipse at top, #c8a951 0%, transparent 65%)",
              filter: "blur(80px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            animate="visible"
            custom={0}
            variants={fadeUp}
            className="mb-8 flex items-center justify-between gap-3"
          >
            <Link
              href="/research"
              className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-300 transition-colors print:hidden"
            >
              <ArrowLeft size={14} />
              Back to Research
            </Link>
            <button
              onClick={handleDownloadPdf}
              className="print:hidden inline-flex items-center gap-1.5 rounded-lg border border-gold-500/30 bg-gold-500/8 px-3 py-1.5 text-xs font-medium text-gold-300 hover:bg-gold-500/15 hover:border-gold-500/50 hover:text-gold-200 transition-all"
              aria-label="Download as PDF"
            >
              <Download size={12} />
              Download PDF
            </button>
          </motion.div>

          <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${catColor}`}>
                {catLabel}
              </span>
              {report.rating && (
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ratingColor}`}>
                  <RatingIcon size={11} />
                  {report.rating}
                </span>
              )}
              {report.ticker && (
                <span className="font-mono text-xs text-gold-400 bg-gold-500/8 border border-gold-500/20 rounded px-2 py-0.5">
                  {report.ticker}
                </span>
              )}
              <span className="flex items-center gap-1 text-xs text-surface-600 ml-auto">
                <Clock size={11} />
                {report.readingTimeMinutes} min read
              </span>
            </div>

            <h1 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.1]">
              {report.title}
            </h1>
            {report.subtitle && (
              <p className="mb-6 text-lg text-surface-400 leading-relaxed">{report.subtitle}</p>
            )}

            {/* Author, date, price target */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-surface-500">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-gold-500/20 border border-gold-500/30 flex items-center justify-center">
                  <User size={13} className="text-gold-400" />
                </div>
                <span>{report.author}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar size={13} />
                <span>{formatDate(report.publishedAt)}</span>
              </div>
              {report.priceTarget && (
                <div className="flex items-center gap-1.5 text-gold-400 font-semibold">
                  <Target size={13} />
                  <span>
                    Price Target: {report.priceTarget.currency}{report.priceTarget.value} ({report.priceTarget.horizon})
                  </span>
                </div>
              )}
              {report.currentPrice && (
                <span className="text-surface-600 text-xs">
                  Current: ${report.currentPrice} as of {report.currentPriceAsOf}
                </span>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── BODY ──────────────────────────────────────────────────────────── */}
      <section className="pb-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Sample-content disclaimer */}
          <SampleBadge variant="banner" className="mb-6" />

          {/* Executive Summary callout */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={2}
            variants={fadeUp}
            className="mb-10 rounded-2xl border border-gold-500/20 bg-gold-500/5 p-6"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-400 mb-3">
              Executive Summary
            </p>
            <p className="text-sm text-surface-300 leading-relaxed">{report.summary}</p>
            {report.priceTarget && (
              <div className="mt-4 pt-4 border-t border-gold-500/15 grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-surface-600">Methodology</p>
                  <p className="text-xs font-medium text-surface-300 mt-0.5">{report.priceTarget.methodology}</p>
                </div>
                {report.rating && (
                  <div>
                    <p className="text-xs text-surface-600">Rating</p>
                    <p className="text-xs font-semibold text-gold-300 mt-0.5">{report.rating}</p>
                  </div>
                )}
                {report.sector && (
                  <div>
                    <p className="text-xs text-surface-600">Sector</p>
                    <p className="text-xs font-medium text-surface-300 mt-0.5">{report.sector}</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>

          {/* Body */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={3}
            variants={fadeUp}
          >
            {renderBody(report.body)}
          </motion.div>

          {/* Key Risks */}
          {report.keyRisks.length > 0 && (
            <motion.div
              initial="hidden"
              animate="visible"
              custom={4}
              variants={fadeUp}
              className="mt-12 pt-8 border-t border-white/8"
            >
              <h2 className="mb-6 text-xl font-bold text-white">Key Risks</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {downsideRisks.length > 0 && (
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-400">
                      <TrendingDown size={14} />
                      Downside Risks
                    </h3>
                    <div className="space-y-3">
                      {downsideRisks.map((risk, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 rounded-xl border border-red-500/15 bg-red-500/5 p-4"
                        >
                          <AlertTriangle size={13} className="text-red-400 flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-surface-400 leading-relaxed">{risk.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {upsideRisks.length > 0 && (
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-400">
                      <TrendingUp size={14} />
                      Upside Risks
                    </h3>
                    <div className="space-y-3">
                      {upsideRisks.map((risk, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-4"
                        >
                          <TrendingUp size={13} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-surface-400 leading-relaxed">{risk.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Tags */}
          {report.tags.length > 0 && (
            <motion.div
              initial="hidden"
              animate="visible"
              custom={5}
              variants={fadeUp}
              className="mt-10 pt-8 border-t border-white/8"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <Tag size={13} className="text-surface-600 flex-shrink-0" />
                {report.tags.map((tag) => (
                  <span key={tag} className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-xs text-surface-400">
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {/* Disclaimer */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={6}
            variants={fadeUp}
            className="mt-10 rounded-xl border border-white/6 bg-surface-950/60 p-5"
          >
            <p className="text-xs text-surface-600 leading-relaxed">
              This research report is provided for informational and educational purposes only and does not constitute investment advice. Price targets represent our analytical estimates and are not guarantees of future returns. Past performance is not indicative of future results. All investments involve risk.{" "}
              <Link href="/disclaimer" className="text-gold-400 hover:text-gold-300 underline-offset-2 hover:underline">
                Full disclaimer
              </Link>
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Print-only footer: firm line, disclaimer, report identifier ── */}
      <div className="print-only pdf-report-footer">
        <div className="firm-line">
          MERIDIAN CAPITAL RESEARCH · INDEPENDENT SECURITIES ANALYSIS
        </div>
        <div style={{ marginTop: "4pt" }}>
          {report.title}
          {report.ticker ? ` · ${report.ticker}` : ""} · Published {formatDate(report.publishedAt)} by {report.author}
        </div>
        <div style={{ marginTop: "4pt" }}>
          This document is for informational and educational purposes only and
          does not constitute investment advice. Price targets are analytical
          estimates, not guarantees. Past performance is not indicative of
          future results. All investments involve risk of loss.
        </div>
      </div>

      {/* ── RELATED ───────────────────────────────────────────────────────── */}
      {related.length > 0 && (
        <section className="print:hidden py-16 border-t border-white/8 bg-surface-950/30">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Related Research</h2>
              <Link
                href="/research"
                className="inline-flex items-center gap-1 text-xs text-gold-400 hover:text-gold-300 transition-colors"
              >
                All research <ChevronRight size={14} />
              </Link>
            </div>
            <div className="flex flex-col gap-4">
              {related.map((rel, i) => (
                <motion.article
                  key={rel.id}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  custom={i}
                  variants={fadeUp}
                  className="group rounded-xl border border-white/8 bg-white/3 p-5 transition-all duration-200 hover:border-white/15 hover:bg-white/5"
                >
                  <Link href={`/research/${rel.slug}`} className="block">
                    <div className="mb-2 flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                          categoryColors[rel.category] ?? ""
                        }`}
                      >
                        {categoryLabels[rel.category] ?? rel.category}
                      </span>
                      {rel.ticker && (
                        <span className="font-mono text-xs text-gold-400">{rel.ticker}</span>
                      )}
                      <span className="ml-auto text-xs text-surface-600">{formatShortDate(rel.publishedAt)}</span>
                    </div>
                    <h3 className="text-sm font-medium text-white group-hover:text-gold-300 transition-colors line-clamp-2">
                      {rel.title}
                    </h3>
                  </Link>
                </motion.article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
