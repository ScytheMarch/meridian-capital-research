"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ExternalLink, ChevronDown, ChevronUp, GraduationCap, Briefcase, X } from "lucide-react";
import { team } from "@/content/team";
import { cn } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.1 },
  }),
};

const credentialColors: Record<string, string> = {
  CFA: "text-brand-300 bg-brand-500/10 border-brand-500/25",
  FRM: "text-gold-300 bg-gold-500/10 border-gold-500/25",
  MBA: "text-purple-300 bg-purple-500/10 border-purple-500/25",
  "Ph.D.": "text-emerald-300 bg-emerald-500/10 border-emerald-500/25",
};

function getCredentialClass(cred: string): string {
  for (const key of Object.keys(credentialColors)) {
    if (cred.includes(key)) return credentialColors[key];
  }
  return "text-surface-300 bg-surface-800 border-surface-700";
}

/**
 * TeamAvatar — renders an `<Image>` when `imagePath` is set, otherwise
 * falls back to a coloured initials chip. The fallback also engages on
 * `<Image onError>` so a missing file at runtime degrades gracefully
 * (Next /image reports 404 in the Network tab; the page still renders).
 */
function TeamAvatar({
  initials,
  imagePath,
  name,
  size = "lg",
}: {
  initials: string;
  imagePath?: string;
  name?: string;
  size?: "md" | "lg" | "xl";
}) {
  const sizeClasses = {
    md: "h-12 w-12 text-sm",
    lg: "h-16 w-16 text-lg",
    xl: "h-24 w-24 text-2xl",
  };
  const pixelSize = { md: 48, lg: 64, xl: 96 }[size];
  const [imageBroken, setImageBroken] = React.useState(false);

  if (imagePath && !imageBroken) {
    return (
      <div
        className={cn(
          sizeClasses[size],
          "rounded-full overflow-hidden flex-shrink-0",
          "border-2 border-brand-500/30 bg-surface-900",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imagePath}
          alt={name ? `${name} headshot` : "Team member headshot"}
          width={pixelSize}
          height={pixelSize}
          className="h-full w-full object-cover"
          onError={() => setImageBroken(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        sizeClasses[size],
        "rounded-full flex items-center justify-center font-bold flex-shrink-0",
        "bg-gradient-to-br from-brand-500/25 to-brand-700/20 border-2 border-brand-500/30 text-brand-300 font-display"
      )}
    >
      {initials}
    </div>
  );
}

/* Expanded profile modal */
function ProfileModal({
  member,
  onClose,
}: {
  member: (typeof team)[0];
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] as const }}
        className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/12 bg-[#111827] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/8 bg-[#111827] p-6">
          <div className="flex items-start gap-4">
            <TeamAvatar
              initials={member.initials}
              imagePath={member.imagePath}
              name={member.name}
              size="xl"
            />
            <div>
              <h3 className="text-xl font-bold text-white">{member.name}</h3>
              <p className="text-sm text-brand-400 mt-0.5">{member.title}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {member.credentials.map((c) => (
                  <span
                    key={c}
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold",
                      getCredentialClass(c)
                    )}
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-surface-400 hover:text-white transition-colors"
            aria-label="Close profile"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-7">
          {/* Bio */}
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-surface-500">
              Biography
            </h4>
            <p className="text-sm text-surface-300 leading-relaxed">{member.bio}</p>
          </div>

          {/* Expertise */}
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-surface-500">
              Areas of Expertise
            </h4>
            <div className="flex flex-wrap gap-2">
              {member.expertise.map((e) => (
                <span
                  key={e}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-surface-300"
                >
                  {e}
                </span>
              ))}
            </div>
          </div>

          {/* Education */}
          <div>
            <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-surface-500">
              <GraduationCap size={13} /> Education
            </h4>
            <div className="space-y-3">
              {member.education.map((edu, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-400 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-white">{edu.degree}</p>
                    <p className="text-xs text-surface-500">
                      {edu.institution}
                      {edu.year ? `, ${edu.year}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Prior Experience */}
          <div>
            <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-surface-500">
              <Briefcase size={13} /> Prior Experience
            </h4>
            <div className="space-y-3">
              {member.priorExperience.map((exp, i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl border border-white/6 bg-white/2 p-3">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{exp.role}</p>
                    <p className="text-xs text-surface-500">
                      {exp.firm} · {exp.years}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Focus areas */}
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-surface-500">
              At Meridian — Focus Areas
            </h4>
            <div className="flex flex-wrap gap-2">
              {member.focusAreas.map((f) => (
                <span
                  key={f}
                  className="rounded-full border border-brand-500/20 bg-brand-500/8 px-3 py-1 text-xs text-brand-300"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* Team member card */
function TeamCard({
  member,
  index,
  onExpand,
}: {
  member: (typeof team)[0];
  index: number;
  onExpand: () => void;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
      custom={index}
      variants={fadeUp}
      className="group relative flex flex-col rounded-2xl border border-white/8 bg-white/3 overflow-hidden transition-all duration-300 hover:border-white/15 hover:bg-white/5"
    >
      {/* Top accent */}
      <div className="h-1 w-full bg-gradient-to-r from-brand-500/50 via-brand-400/30 to-gold-500/20" />

      <div className="flex flex-col flex-1 p-6">
        {/* Avatar + credentials row */}
        <div className="mb-5 flex items-start gap-4">
          <TeamAvatar
            initials={member.initials}
            imagePath={member.imagePath}
            name={member.name}
            size="lg"
          />
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-white leading-snug">{member.name}</h3>
            <p className="mt-0.5 text-xs text-brand-400 leading-snug">{member.title}</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {member.credentials.map((c) => (
                <span
                  key={c}
                  className={cn(
                    "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold",
                    getCredentialClass(c)
                  )}
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bio excerpt */}
        <p className="mb-4 flex-1 text-sm text-surface-500 leading-relaxed line-clamp-4">
          {member.bio}
        </p>

        {/* Specialties */}
        <div className="mb-5 flex flex-wrap gap-1.5">
          {member.expertise.slice(0, 4).map((e) => (
            <span
              key={e}
              className="rounded-full border border-white/8 bg-white/4 px-2.5 py-0.5 text-xs text-surface-400"
            >
              {e}
            </span>
          ))}
          {member.expertise.length > 4 && (
            <span className="rounded-full border border-white/8 bg-white/4 px-2.5 py-0.5 text-xs text-surface-600">
              +{member.expertise.length - 4} more
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-4 border-t border-white/6">
          <button
            onClick={onExpand}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-500/25 bg-brand-500/8 px-3 py-2 text-xs font-medium text-brand-400 hover:bg-brand-500/15 transition-all"
          >
            Full Profile
            <ChevronDown size={13} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function TeamPage() {
  const [selected, setSelected] = React.useState<(typeof team)[0] | null>(null);

  return (
    <div className="min-h-screen bg-[#080d14]">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[800px] h-[400px] opacity-15"
            style={{
              background: "radial-gradient(ellipse at top center, #4c6ef5 0%, transparent 65%)",
              filter: "blur(60px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Our People
            </p>
            <h1 className="mb-6 text-4xl sm:text-5xl font-bold text-white tracking-tight">
              The Meridian Team
            </h1>
            <p className="mx-auto max-w-xl text-lg text-surface-400 leading-relaxed">
              Each member of the team brings deep practitioner experience — from sell-side research desks and buy-side portfolio management to systematic hedge funds and credit analysis.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── TEAM GRID ─────────────────────────────────────────────────────── */}
      <section className="py-16 bg-surface-950/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 max-w-4xl mx-auto">
            {team.slice(0, 2).map((member, i) => (
              <TeamCard
                key={member.id}
                member={member}
                index={i}
                onExpand={() => setSelected(member)}
              />
            ))}
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 max-w-4xl mx-auto">
            {team.slice(2).map((member, i) => (
              <TeamCard
                key={member.id}
                member={member}
                index={i + 2}
                onExpand={() => setSelected(member)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── COVERAGE ──────────────────────────────────────────────────────────
          Was a hard-coded "Who Leads What" section that referenced fictional
          analysts. Replaced with a coverage-areas grid driven by the platform
          itself — what the dashboard covers — instead of who leads it. */}
      <section className="py-20 bg-[#080d14]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-10"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Coverage
            </p>
            <h2 className="mb-4 text-3xl font-bold text-white tracking-tight">
              What the desk covers
            </h2>
          </motion.div>

          <div className="grid gap-5 sm:grid-cols-3">
            {[
              {
                heading: "Macro & Equity Strategy",
                body: "Live equity quotes, full company fundamentals, sector indices, news flow, and a screener with watchlist integration. DCF and comparable-company analysis with sensitivity matrices and football-field charts.",
              },
              {
                heading: "Fixed Income & Credit",
                body: "Live Treasury par yields from FRED, spot-rate bootstrapping, forward-rate curve, duration & convexity, T-Bill BEY analytics, and a relative-value engine with rich/cheap signals against a fitted curve.",
              },
              {
                heading: "Quantitative & Risk",
                body: "Black-Scholes options pricing with all Greeks and an IV surface, GBM Monte Carlo simulation with VaR/CVaR and probability-of-target, plus tax-lot accounting and dividend tracking on multi-portfolio holdings.",
              },
            ].map((c, i) => (
              <motion.div
                key={c.heading}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={i}
                variants={fadeUp}
                className="rounded-xl border border-white/8 bg-white/3 p-5"
              >
                <h3 className="mb-2 text-sm font-bold text-white">{c.heading}</h3>
                <p className="text-xs text-surface-500 leading-relaxed">{c.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── OUR PROCESS ───────────────────────────────────────────────────── */}
      <section className="py-20 bg-surface-950/30">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={fadeUp}
            className="mb-8"
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Debate & Conviction
            </p>
            <h2 className="mb-4 text-3xl font-bold text-white tracking-tight">
              How Recommendations Are Made
            </h2>
            <div className="space-y-4 text-surface-400 text-sm sm:text-base leading-relaxed">
              <p>
                No research at Meridian is published without passing through structured internal debate. The analyst presenting a thesis must defend it against genuine counterarguments, document the key bear case as thoroughly as the bull case, and identify the specific data points or conditions that would cause them to change their view.
              </p>
              <p>
                Rating changes — upgrades, downgrades, and coverage initiations — are reviewed at the leadership level before publication. Disagreements within the team on ratings and price targets are recorded, and where significant disagreement exists, it is disclosed in the published report rather than papered over with hedged language.
              </p>
              <p>
                Meridian&apos;s research is never issued under pressure from client relationships or issuer considerations. The only pressure is analytical: is the thesis rigorous? Are the risks fully disclosed? Would we be comfortable defending this view in a public forum a year from now, regardless of how it resolves?
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Profile modal */}
      <AnimatePresence>
        {selected && (
          <ProfileModal member={selected} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
