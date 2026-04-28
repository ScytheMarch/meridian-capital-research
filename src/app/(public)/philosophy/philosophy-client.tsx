"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Search,
  Filter,
  Microscope,
  Target,
  Shield,
  Scale,
  TrendingUp,
  BarChart2,
  CheckCircle2,
  AlertTriangle,
  Layers,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.08 },
  }),
};

const processSteps = [
  {
    icon: Search,
    step: "01",
    title: "Idea Generation",
    description:
      "Ideas enter the research pipeline through multiple channels: systematic factor screening that identifies securities trading at anomalous valuations relative to their fundamental quality profile; earnings cycle catalysts where our financial models diverge materially from consensus; macro regime changes that create asymmetric risk-reward in specific sectors or asset classes; and structural change identification — industries undergoing technology disruption, regulatory overhaul, or demographic shift that creates mis-priced long-term winners and losers.",
  },
  {
    icon: Filter,
    step: "02",
    title: "Screening & Prioritization",
    description:
      "Not every idea warrants the resource commitment of a full deep-dive. Ideas are screened against a set of analytical pre-conditions: Is there a clear variant perception — a specific way our view differs from consensus in a manner that can be tested? Is the security liquid enough to be actionable? Does the potential return justify the research investment? Ideas that pass this filter are assigned to a primary analyst and elevated to the active research queue.",
  },
  {
    icon: Microscope,
    step: "03",
    title: "Deep Dive & Modeling",
    description:
      "Full research engagements involve detailed financial modeling, primary source due diligence, competitive landscape analysis, and valuation triangulation across multiple methodologies. For equity research, we typically build three-stage DCF models, run comparable company and precedent transaction analyses, and pressure-test valuation under multiple scenarios. For fixed income, we analyze credit metrics across the business cycle, stress-test debt service coverage under adverse scenarios, and assess refinancing risk at maturity.",
  },
  {
    icon: Target,
    step: "04",
    title: "Conviction & Recommendation",
    description:
      "Research only becomes a published recommendation when it achieves a defensible conviction threshold — when the analyst can clearly articulate the thesis, the variant perception, the price target methodology, and the conditions under which the thesis would be wrong. Rating and price targets emerge from the analysis, not from a desire to issue a call. Neutral is a valid and frequently appropriate conclusion.",
  },
];

const principles = [
  {
    icon: Layers,
    title: "Fundamental-Quantitative Integration",
    description:
      "We do not choose between fundamental research and quantitative analysis — we insist on both. Quantitative screens identify opportunity sets efficiently; fundamental analysis confirms or rejects the investment case at the company or issuer level. Neither approach is sufficient alone.",
    color: "brand",
  },
  {
    icon: Scale,
    title: "Value, Growth, and Quality — in Balance",
    description:
      "We do not have a static factor bias. The valuation environment, interest rate regime, and business cycle stage all influence which factors earn premium returns. We aim to identify securities that combine reasonable valuation with durable quality characteristics — returns on capital, free cash flow conversion, and competitive positioning that can compound.",
    color: "gold",
  },
  {
    icon: Shield,
    title: "Risk Management as a Primary Discipline",
    description:
      "In our framework, risk analysis is not a compliance afterthought appended to the conclusion of a bullish narrative. It is built into the process from the beginning. Every thesis is stress-tested: what are the conditions under which this investment produces a permanent loss of capital? How do we size that probability, and does the expected return compensate?",
    color: "brand",
  },
  {
    icon: CheckCircle2,
    title: "Benchmarking with Honesty",
    description:
      "Price targets exist to create accountability. By committing to specific valuation estimates and publishing them with explicit assumptions, we create a record that can be revisited, evaluated, and — when warranted — publicly revised. The discomfort of being wrong on record is a feature, not a bug: it forces analytical rigor that informal or undocumented views do not.",
    color: "gold",
  },
];

const riskPrinciples = [
  "Position sizing should be proportional to analytical conviction and inverse to uncertainty",
  "Liquidity risk must be assessed independently of return expectations",
  "Correlation assumptions often fail precisely when they are most relied upon",
  "Leverage amplifies both returns and permanent loss probability — treat it accordingly",
  "Downside scenarios deserve as much analytical work as base and upside cases",
  "The Kelly criterion is a ceiling, not a target — under-sizing is almost always correct",
];

export function PhilosophyClient() {
  return (
    <div className="min-h-screen bg-[#080d14]">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[900px] h-[500px] opacity-15"
            style={{
              background: "radial-gradient(ellipse at top center, #4c6ef5 0%, transparent 65%)",
              filter: "blur(70px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-400">
              How We Think
            </p>
            <h1 className="mb-6 text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.1]">
              Investment Philosophy
            </h1>
            <p className="mx-auto max-w-2xl text-lg text-surface-400 leading-relaxed">
              A rigorous, transparent framework for evaluating securities and forming conviction — built for practitioners who believe that honest analysis is both an intellectual obligation and a competitive advantage.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── OVERALL APPROACH ──────────────────────────────────────────────── */}
      <section className="py-20 bg-surface-950/30">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Core Approach
            </p>
            <h2 className="mb-8 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Fundamental Rigor, Quantitative Discipline
            </h2>

            <div className="space-y-5 text-surface-300 leading-relaxed text-base sm:text-lg">
              <p>
                Meridian Capital Research approaches investment analysis as a structured problem-solving exercise, not as opinion-formation or narrative construction. Our starting premise is that markets are broadly efficient — efficient enough that casual, undocumented views add no information value and almost certainly underperform passive alternatives. The only analytical work worth publishing is work that has identified a specific, defensible reason why the current price of a security or the current level of a risk factor does not fully reflect the information available.
              </p>
              <p>
                This orientation toward variant perception distinguishes our research from commentary that merely describes what has already happened. We are not in the business of summarizing market moves, elaborating on consensus narratives, or providing color on events that prices already reflect. We are in the business of identifying gaps between current prices and well-reasoned estimates of fundamental value — and communicating those gaps, and the analysis underlying them, with enough precision and transparency that readers can evaluate and challenge our reasoning.
              </p>
              <p>
                Our coverage universe spans U.S. equities (with selective international coverage), U.S. investment-grade and high-yield corporate bonds, U.S. Treasury and agency markets, and global macroeconomic strategy. Within equities, we focus on sectors where our team has direct practitioner experience: technology and technology infrastructure, healthcare, consumer discretionary, industrials, and materials. We do not cover sectors where we lack the domain depth to form genuine conviction, and we would rather publish less than publish content that falls below our analytical standard.
              </p>
              <p>
                The integration of fundamental and quantitative analysis is central to how we work. Factor models — Fama-French and extensions thereof — serve as the quantitative frame that identifies where the cross-sectional data suggests return potential is concentrated. Fundamental analysis then operates within that frame: building company-level financial models, assessing competitive positioning, and evaluating management quality and capital allocation track records. The quantitative layer is honest about what it can and cannot tell us; it identifies candidates, it does not make investment decisions.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── RESEARCH PROCESS ─────────────────────────────────────────────── */}
      <section className="py-20 bg-[#080d14]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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
              From Idea to Conviction
            </h2>
            <p className="mx-auto max-w-xl text-surface-400 text-lg leading-relaxed">
              Every research recommendation follows a four-stage pipeline designed to maximize analytical quality and minimize the biases that distort judgment.
            </p>
          </motion.div>

          <div className="grid gap-6 sm:grid-cols-2">
            {processSteps.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.step}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-60px" }}
                  custom={i}
                  variants={fadeUp}
                  className="rounded-2xl border border-white/8 bg-white/3 p-7"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-500/25 bg-brand-500/10">
                      <Icon size={20} className="text-brand-400" />
                    </div>
                    <span className="font-mono text-xs font-bold text-surface-600">
                      {step.step}
                    </span>
                  </div>
                  <h3 className="mb-3 text-lg font-semibold text-white">{step.title}</h3>
                  <p className="text-sm text-surface-400 leading-relaxed">{step.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── KEY PRINCIPLES ────────────────────────────────────────────────── */}
      <section className="py-20 bg-surface-950/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-14 text-center"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Principles
            </p>
            <h2 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Core Analytical Principles
            </h2>
          </motion.div>

          <div className="grid gap-6 sm:grid-cols-2">
            {principles.map((principle, i) => {
              const Icon = principle.icon;
              return (
                <motion.div
                  key={principle.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-60px" }}
                  custom={i}
                  variants={fadeUp}
                  className="rounded-2xl border border-white/8 bg-white/3 p-7"
                >
                  <div
                    className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl border ${
                      principle.color === "gold"
                        ? "border-gold-500/25 bg-gold-500/10 text-gold-400"
                        : "border-brand-500/25 bg-brand-500/10 text-brand-400"
                    }`}
                  >
                    <Icon size={22} />
                  </div>
                  <h3 className="mb-3 text-lg font-semibold text-white">{principle.title}</h3>
                  <p className="text-sm text-surface-400 leading-relaxed">{principle.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── RISK MANAGEMENT ───────────────────────────────────────────────── */}
      <section className="py-20 bg-[#080d14]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-12"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Risk
            </p>
            <h2 className="mb-4 text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Risk Management Framework
            </h2>
            <div className="space-y-4 text-surface-400 text-base leading-relaxed mb-8">
              <p>
                Risk management at Meridian is not a box-checking exercise — it is the analytical work that determines whether a potential return opportunity is genuinely attractive or merely appears attractive because the risks have not been rigorously examined. Our risk framework is built on a simple principle: every investment decision is simultaneously a decision about what you could lose, not merely what you could gain. The expected value of an investment is determined by both the magnitude and the probability of outcomes across the full distribution — not just the modal case.
              </p>
              <p>
                In published research, key risks are presented alongside the investment thesis with equal analytical depth. Where we identify a downside scenario that would produce material losses, we estimate its probability and describe the conditions under which it would materialize. We do not use risk disclosures as performative compliance language; we use them as a genuine part of the analytical case.
              </p>
            </div>

            <h3 className="mb-5 text-lg font-semibold text-white">
              Operating Principles
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {riskPrinciples.map((p, i) => (
                <motion.div
                  key={i}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-40px" }}
                  custom={i}
                  variants={fadeUp}
                  className="flex items-start gap-3 rounded-xl border border-white/6 bg-white/2 p-4"
                >
                  <AlertTriangle size={14} className="text-gold-400 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-surface-300 leading-relaxed">{p}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── VALUE VS GROWTH VS QUALITY ────────────────────────────────────── */}
      <section className="py-20 bg-surface-950/30">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Factor Positioning
            </p>
            <h2 className="mb-8 text-3xl font-bold text-white tracking-tight">
              Value, Growth, and Quality — The Balance We Seek
            </h2>

            <div className="space-y-5 text-surface-300 leading-relaxed text-base">
              <p>
                The debate between value investing and growth investing is, in our view, a largely false dichotomy that obscures the more fundamental question of quality. The best investments are those where genuine business quality — high returns on invested capital, durable competitive advantages, strong free cash flow conversion — is available at a price that does not fully price in that quality. In practice, this often means we look for businesses with growth characteristics priced as value stocks, or value characteristics with more durable earnings than the market is crediting.
              </p>
              <p>
                We are factor-agnostic in a tactical sense but factor-aware in a strategic sense. The academic evidence on value, quality, and momentum premium persistence is real but time-varying. Value premiums compress and expand over multi-year cycles; momentum works until it doesn&apos;t; quality tends to be the most durable factor premium across regimes, particularly in high-rate environments where the cost of capital rewards businesses that can earn their way rather than grow their way. We incorporate this cyclicality explicitly into how we weight factor signals.
              </p>
              <p>
                In the fixed income context, the analogous debate is between credit risk and duration risk — when to own spread and when to own duration. Our answer is similarly context-dependent: the relevant question is always whether the compensation on offer adequately compensates for the specific risk being taken, within the context of the broader portfolio and the macro environment. We do not have a standing preference for short or long duration, for IG or HY, for domestic or international. We have a preference for situations where risk is well-priced and our analytical work gives us reason to believe the consensus expectation embedded in current prices is wrong.
              </p>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
