"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Clock, User, Calendar, Tag, ChevronRight } from "lucide-react";
import type { CommentaryPost } from "@/content/commentary";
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

/* Render body text: split on double newlines, handle **bold** */
function renderBody(body: string) {
  const paragraphs = body.split(/\n\n+/);
  return paragraphs.map((paragraph, i) => {
    // Heading detection: **text** at start of line
    const headingMatch = paragraph.match(/^\*\*(.+)\*\*\s*$/);
    if (headingMatch) {
      return (
        <h3
          key={i}
          className="mt-8 mb-4 text-xl font-bold text-white leading-snug"
        >
          {headingMatch[1]}
        </h3>
      );
    }

    // Italic heading: *text*
    const italicHeading = paragraph.match(/^\*([^*]+)\*\s*$/);
    if (italicHeading) {
      return (
        <p key={i} className="mt-6 mb-2 text-sm font-semibold italic text-brand-300">
          {italicHeading[1]}
        </p>
      );
    }

    // Regular paragraph with inline bold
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
  post: CommentaryPost;
  related: CommentaryPost[];
}

export function CommentaryDetailClient({ post, related }: Props) {
  const catColor = categoryColors[post.category] ?? "text-surface-300 bg-surface-800 border-surface-700";
  const catLabel = categoryLabels[post.category] ?? post.category;

  return (
    <div className="min-h-screen bg-[#080d14]">
      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[700px] h-[400px] opacity-10"
            style={{
              background: "radial-gradient(ellipse at top, #4c6ef5 0%, transparent 65%)",
              filter: "blur(80px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <Link
              href="/commentary"
              className="mb-8 inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-300 transition-colors"
            >
              <ArrowLeft size={14} />
              Back to Commentary
            </Link>
          </motion.div>

          <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
            {/* Category + reading time */}
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${catColor}`}
              >
                {catLabel}
              </span>
              <span className="flex items-center gap-1 text-xs text-surface-600">
                <Clock size={11} />
                {post.readingTimeMinutes} min read
              </span>
              {post.updatedAt && post.updatedAt !== post.publishedAt && (
                <span className="text-xs text-surface-600">
                  Updated {formatShortDate(post.updatedAt)}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="mb-4 text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-[1.1]">
              {post.title}
            </h1>

            {/* Subtitle */}
            {post.subtitle && (
              <p className="mb-6 text-lg sm:text-xl text-surface-400 leading-relaxed">
                {post.subtitle}
              </p>
            )}

            {/* Author + date */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-surface-500">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
                  <User size={13} className="text-brand-400" />
                </div>
                <span>{post.author}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar size={13} />
                <span>{formatDate(post.publishedAt)}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── BODY ──────────────────────────────────────────────────────────── */}
      <section className="pb-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          {/* Sample-content disclaimer */}
          <SampleBadge variant="banner" className="mb-6" />

          {/* Summary callout */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={2}
            variants={fadeUp}
            className="mb-10 rounded-2xl border border-brand-500/20 bg-brand-500/5 p-6"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-400 mb-3">
              Summary
            </p>
            <p className="text-sm text-surface-300 leading-relaxed italic">{post.summary}</p>
          </motion.div>

          {/* Body text */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={3}
            variants={fadeUp}
            className="article-body"
          >
            {renderBody(post.body)}
          </motion.div>

          {/* Tags */}
          {post.tags.length > 0 && (
            <motion.div
              initial="hidden"
              animate="visible"
              custom={4}
              variants={fadeUp}
              className="mt-12 pt-8 border-t border-white/8"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <Tag size={13} className="text-surface-600 flex-shrink-0" />
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-xs text-surface-400"
                  >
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
            custom={5}
            variants={fadeUp}
            className="mt-10 rounded-xl border border-white/6 bg-surface-950/60 p-5"
          >
            <p className="text-xs text-surface-600 leading-relaxed">
              This commentary is provided for informational and educational purposes only and does not constitute investment advice. Past performance is not indicative of future results. All investments involve risk, including the possible loss of principal.{" "}
              <Link href="/disclaimer" className="text-brand-400 hover:text-brand-300 underline-offset-2 hover:underline">
                Full disclaimer
              </Link>
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── RELATED ───────────────────────────────────────────────────────── */}
      {related.length > 0 && (
        <section className="py-16 border-t border-white/8 bg-surface-950/30">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Related Commentary</h2>
              <Link
                href="/commentary"
                className="inline-flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 transition-colors"
              >
                All commentary <ChevronRight size={14} />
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
                  <Link href={`/commentary/${rel.slug}`} className="block">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                          categoryColors[rel.category] ?? ""
                        }`}
                      >
                        {categoryLabels[rel.category] ?? rel.category}
                      </span>
                      <span className="text-xs text-surface-600">{formatShortDate(rel.publishedAt)}</span>
                    </div>
                    <h3 className="text-sm font-medium text-white group-hover:text-brand-300 transition-colors line-clamp-2">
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
