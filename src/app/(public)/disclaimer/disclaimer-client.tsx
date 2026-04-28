"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ShieldAlert, ChevronRight } from "lucide-react";
import { disclaimer } from "@/content/disclaimer";
import { formatDate } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.06 },
  }),
};

export function DisclaimerClient() {
  return (
    <div className="min-h-screen bg-[#080d14]">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[700px] h-[300px] opacity-10"
            style={{
              background: "radial-gradient(ellipse at top, #c8a951 0%, transparent 65%)",
              filter: "blur(60px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <div className="mb-6 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl border border-gold-500/25 bg-gold-500/10 flex items-center justify-center">
                <ShieldAlert size={18} className="text-gold-400" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">Legal</p>
              </div>
            </div>
            <h1 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Legal Disclaimer &amp; Terms of Use
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-surface-600">
              <span>Entity: {disclaimer.entityName}</span>
              <ChevronRight size={12} />
              <span>Effective: {formatDate(disclaimer.effectiveDate)}</span>
              <ChevronRight size={12} />
              <span>Last updated: {formatDate(disclaimer.lastUpdated)}</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── SHORT FORM ALERT ──────────────────────────────────────────────── */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pb-6">
        <motion.div
          initial="hidden"
          animate="visible"
          custom={1}
          variants={fadeUp}
          className="rounded-2xl border border-gold-500/20 bg-gold-500/5 p-5 flex items-start gap-3"
        >
          <ShieldAlert size={16} className="text-gold-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-surface-300 leading-relaxed">{disclaimer.shortForm}</p>
        </motion.div>
      </div>

      {/* ── SECTIONS NAV ─────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pb-8">
        <motion.div
          initial="hidden"
          animate="visible"
          custom={2}
          variants={fadeUp}
          className="rounded-2xl border border-white/8 bg-white/3 p-5"
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-surface-600">
            Contents
          </p>
          <ol className="grid gap-1 sm:grid-cols-2">
            {disclaimer.sections.map((section, i) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex items-center gap-1.5 text-xs text-surface-400 hover:text-brand-300 transition-colors py-1"
                >
                  <span className="font-mono text-surface-700">{String(i + 1).padStart(2, "0")}</span>
                  {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </motion.div>
      </div>

      {/* ── FULL DISCLAIMER SECTIONS ──────────────────────────────────────── */}
      <section className="pb-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-10">
            {disclaimer.sections.map((section, i) => (
              <motion.div
                key={section.id}
                id={section.id}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
                variants={fadeUp}
                className="scroll-mt-20"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className="font-mono text-xs text-surface-700 flex-shrink-0">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h2 className="text-base font-bold text-white uppercase tracking-wide">
                    {section.heading}
                  </h2>
                </div>
                <p className="text-sm text-surface-400 leading-[1.8] pl-7">
                  {section.body}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Full text block */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="mt-16 pt-10 border-t border-white/8"
          >
            <h2 className="mb-6 text-lg font-bold text-white">Complete Disclaimer Text</h2>
            <div className="rounded-2xl border border-white/6 bg-white/2 p-6 sm:p-8">
              <pre className="whitespace-pre-wrap text-xs text-surface-500 leading-[1.8] font-mono">
                {disclaimer.fullText}
              </pre>
            </div>
          </motion.div>

          {/* Footer note */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="mt-8 rounded-xl border border-white/6 bg-surface-950/40 p-5 text-center"
          >
            <p className="text-xs text-surface-600 leading-relaxed">
              Questions regarding this disclaimer should be directed to{" "}
              <a href="mailto:legal@meridiancapitalresearch.com" className="text-brand-400 hover:text-brand-300 transition-colors">
                legal@meridiancapitalresearch.com
              </a>
            </p>
            <p className="mt-2 text-xs text-surface-700">
              © {new Date().getFullYear()} {disclaimer.entityName}. All rights reserved.
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
