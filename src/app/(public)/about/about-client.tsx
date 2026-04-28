"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  BarChart2,
  TrendingUp,
  Layers,
  LineChart,
  Shield,
  Target,
  Users,
  BookOpen,
  CheckCircle2,
} from "lucide-react";
import { siteConfig } from "@/content/site";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.08 },
  }),
};

const coverageAreas = [
  {
    icon: TrendingUp,
    title: "Equity Research",
    description:
      "Individual stock analysis spanning technology, healthcare, consumer discretionary, industrials, and materials. Deep-dive fundamental reports with explicit financial models, valuation frameworks, and risk-adjusted price targets.",
    color: "brand",
  },
  {
    icon: Layers,
    title: "Fixed Income Strategy",
    description:
      "Investment-grade and high-yield corporate credit analysis, rates strategy, duration management frameworks, and bond portfolio construction guidance. Authored by a team with direct sell-side and buy-side credit desk experience.",
    color: "gold",
  },
  {
    icon: LineChart,
    title: "Macroeconomic Analysis",
    description:
      "Global macro strategy covering Fed policy, yield curve dynamics, international growth divergence, currency positioning, and multi-asset portfolio implications. Both calendar-driven and event-driven.",
    color: "brand",
  },
  {
    icon: BarChart2,
    title: "Quantitative & Factor Analysis",
    description:
      "Fama-French factor model implementation, cross-sectional return predictability research, portfolio factor exposure analytics, and quantitative methodology documentation accessible to practitioners.",
    color: "gold",
  },
];

const processSteps = [
  {
    step: "01",
    title: "Research",
    description:
      "Idea generation from systematic screening, macro catalysts, earnings inflections, and structural change identification.",
  },
  {
    step: "02",
    title: "Analysis",
    description:
      "Deep fundamental work: financial modeling, competitive analysis, channel checks, and valuation triangulation across multiple methodologies.",
  },
  {
    step: "03",
    title: "Conviction",
    description:
      "Internal debate and stress-testing. Price targets only emerge when there is documented analytical justification. Disagreements are recorded.",
  },
  {
    step: "04",
    title: "Communication",
    description:
      "Publication with complete assumption transparency. Every model input documented. Key risks given equal prominence to the bull case.",
  },
];

const keyStats = [
  { value: `${new Date().getFullYear() - siteConfig.founded}+`, label: "Years in Operation" },
  { value: "4", label: "Asset Classes Covered" },
  { value: "3", label: "Senior Analysts" },
  { value: "100%", label: "Independent — No Issuer Payments" },
];

const principles = [
  "Every assumption is documented and defensible",
  "Key risks receive equal analytical attention as the investment thesis",
  "Errors are acknowledged publicly, not quietly revised",
  "No compensation from covered companies — ever",
  "Conviction calls are rated; neutral views are labeled neutral",
  "Prior theses are revisited when the data warrants it",
];

export function AboutClient() {
  return (
    <div className="min-h-screen bg-[#080d14]">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[800px] h-[500px] opacity-15"
            style={{
              background: "radial-gradient(ellipse at top center, #4c6ef5 0%, transparent 65%)",
              filter: "blur(60px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial="hidden"
            animate="visible"
            custom={0}
            variants={fadeUp}
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-400">
              The Firm
            </p>
            <h1 className="mb-6 text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.1]">
              About Meridian Capital Research
            </h1>
            <p className="mx-auto max-w-2xl text-lg text-surface-400 leading-relaxed">
              Independent financial research built on rigorous methodology, intellectual honesty, and an unwavering commitment to the standards that institutional-quality analysis demands.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── FIRM STORY ────────────────────────────────────────────────────── */}
      <section className="py-20 bg-surface-950/30">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="prose prose-invert prose-lg max-w-none"
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Our Story
            </p>
            <h2 className="mb-8 text-3xl font-bold text-white">
              Where Meridian Came From
            </h2>

            <div className="space-y-5 text-surface-300 leading-relaxed text-base sm:text-lg">
              <p>
                Meridian Capital Research is built around a single conviction: institutional-quality research — the kind that tells you what the analyst thinks, documents every assumption, and treats downside risk as seriously as upside — should be transparent end-to-end. Every model on this site shows its inputs, its math, and its sources.
              </p>
              <p>
                The dashboard covers the full analytical surface: live equity quotes and fundamentals from public APIs, fixed-income tools driven by the live FRED Treasury par curve, a complete bond pipeline (pricer → YTM solver → spot-rate bootstrap → forward rates → duration & convexity → yield curve visualizer), DCF and comparable-company analysis with sensitivity matrices, Black-Scholes options pricing with full Greeks and an implied-vol surface, and a Monte Carlo simulator that turns a single point estimate into the full distribution of outcomes.
              </p>
              <p>
                The platform&apos;s analytical philosophy: data sources are explicit on every page (each live module carries a provenance badge with source name, timestamp, and freshness state), every calculator includes a plain-English explainer card describing what the metric is, why it matters, and how to read it, and every input field has a glossary tooltip — so the platform reads as well to a finance student as it does to a portfolio manager.
              </p>
              <p>
                This build is a portfolio piece — a demonstration of how end-to-end financial-analytics infrastructure can be assembled from public data and open math. The research and commentary published on the public side of this site are illustrative samples; the dashboard itself runs against live FRED, Yahoo Finance, and SEC EDGAR data.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── WHAT WE COVER ─────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#080d14]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-12 text-center"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Coverage Universe
            </p>
            <h2 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              What We Cover
            </h2>
            <p className="mx-auto max-w-xl text-surface-400 text-lg leading-relaxed">
              Four core disciplines. One unified analytical standard.
            </p>
          </motion.div>

          <div className="grid gap-6 sm:grid-cols-2">
            {coverageAreas.map((area, i) => {
              const Icon = area.icon;
              return (
                <motion.div
                  key={area.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-60px" }}
                  custom={i}
                  variants={fadeUp}
                  className="rounded-2xl border border-white/8 bg-white/3 p-7"
                >
                  <div
                    className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl border ${
                      area.color === "gold"
                        ? "border-gold-500/25 bg-gold-500/10 text-gold-400"
                        : "border-brand-500/25 bg-brand-500/10 text-brand-400"
                    }`}
                  >
                    <Icon size={22} />
                  </div>
                  <h3 className="mb-3 text-lg font-semibold text-white">{area.title}</h3>
                  <p className="text-sm text-surface-400 leading-relaxed">{area.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── HOW WE WORK ───────────────────────────────────────────────────── */}
      <section className="py-20 bg-surface-950/30">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-14 text-center"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Process
            </p>
            <h2 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              How We Work
            </h2>
            <p className="mx-auto max-w-xl text-surface-400 text-lg leading-relaxed">
              Every published piece follows a four-stage process designed to produce honest, well-reasoned analysis — not to reach predetermined conclusions.
            </p>
          </motion.div>

          <div className="grid gap-0 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((step, i) => (
              <motion.div
                key={step.step}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
                variants={fadeUp}
                className="relative flex flex-col p-6"
              >
                {/* Connector line */}
                {i < processSteps.length - 1 && (
                  <div className="hidden lg:block absolute top-10 left-[calc(50%+24px)] right-0 h-px bg-gradient-to-r from-brand-500/40 to-transparent" />
                )}
                <div className="mb-4 flex items-center justify-center h-14 w-14 rounded-2xl border border-brand-500/25 bg-brand-500/10 mx-auto lg:mx-0">
                  <span className="text-lg font-bold font-mono text-brand-400">{step.step}</span>
                </div>
                <h3 className="mb-2 text-base font-semibold text-white text-center lg:text-left">{step.title}</h3>
                <p className="text-sm text-surface-500 leading-relaxed text-center lg:text-left">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── KEY STATS ─────────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#080d14]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 grid-cols-2 lg:grid-cols-4">
            {keyStats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-60px" }}
                custom={i}
                variants={fadeUp}
                className="rounded-2xl border border-white/8 bg-white/3 p-6 text-center"
              >
                <div className="mb-2 text-3xl sm:text-4xl font-bold text-brand-400 font-display">
                  {stat.value}
                </div>
                <div className="text-sm text-surface-500 leading-snug">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRINCIPLES ────────────────────────────────────────────────────── */}
      <section className="py-20 bg-surface-950/30">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-12"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Standards
            </p>
            <h2 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              What We Stand For
            </h2>
            <p className="max-w-xl text-surface-400 text-lg leading-relaxed">
              These principles are not aspirational — they are operational. They govern every research note published under the Meridian name.
            </p>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2">
            {principles.map((principle, i) => (
              <motion.div
                key={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-40px" }}
                custom={i}
                variants={fadeUp}
                className="flex items-start gap-3 rounded-xl border border-white/6 bg-white/2 p-4"
              >
                <CheckCircle2 size={18} className="text-brand-400 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-surface-300 leading-relaxed">{principle}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
