"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Search, HelpCircle } from "lucide-react";
import { faq } from "@/content/faq";
import type { FaqCategory } from "@/content/faq";
import { cn } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.05 },
  }),
};

const allCategories: { value: FaqCategory | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "general", label: "General" },
  { value: "methodology", label: "Methodology" },
  { value: "calculations", label: "Calculations" },
  { value: "educational-purpose", label: "Educational" },
  { value: "data-sources", label: "Data Sources" },
  { value: "analytics-tools", label: "Analytics Tools" },
  { value: "legal", label: "Legal" },
  { value: "subscriptions", label: "Subscriptions" },
];

const categoryGroupLabels: Partial<Record<FaqCategory, string>> = {
  general: "General",
  methodology: "Methodology",
  calculations: "Calculations",
  "educational-purpose": "Educational",
  "data-sources": "Data Sources",
  "analytics-tools": "Analytics Tools",
  legal: "Legal",
  subscriptions: "Subscriptions",
};

function AccordionItem({
  entry,
  isOpen,
  onToggle,
}: {
  entry: (typeof faq)[0];
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border transition-all duration-200",
        isOpen
          ? "border-brand-500/25 bg-brand-500/5"
          : "border-white/8 bg-white/3 hover:border-white/15 hover:bg-white/5"
      )}
    >
      <button
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
        aria-expanded={isOpen}
      >
        <span className="text-sm font-medium text-white leading-snug pr-2">{entry.question}</span>
        <ChevronDown
          size={16}
          className={cn(
            "flex-shrink-0 mt-0.5 text-surface-500 transition-transform duration-200",
            isOpen && "rotate-180 text-brand-400"
          )}
        />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] as const }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t border-white/6 pt-4">
              <p className="text-sm text-surface-400 leading-relaxed whitespace-pre-line">
                {entry.answer}
              </p>
              {entry.relatedLinks && entry.relatedLinks.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {entry.relatedLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-500/25 bg-brand-500/8 px-3 py-1 text-xs font-medium text-brand-400 hover:bg-brand-500/15 transition-all"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQPage() {
  const [activeCategory, setActiveCategory] = React.useState<FaqCategory | "all">("all");
  const [search, setSearch] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    return faq.filter((entry) => {
      const matchCategory = activeCategory === "all" || entry.category === activeCategory;
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        entry.question.toLowerCase().includes(q) ||
        entry.answer.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [activeCategory, search]);

  // Group by category for display
  const grouped = React.useMemo(() => {
    if (activeCategory !== "all") {
      return { [activeCategory]: filtered };
    }
    const groups: Partial<Record<FaqCategory, typeof filtered>> = {};
    for (const entry of filtered) {
      if (!groups[entry.category]) groups[entry.category] = [];
      groups[entry.category]!.push(entry);
    }
    return groups;
  }, [filtered, activeCategory]);

  return (
    <div className="min-h-screen bg-[#080d14]">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[700px] h-[400px] opacity-12"
            style={{
              background: "radial-gradient(ellipse at top, #4c6ef5 0%, transparent 65%)",
              filter: "blur(70px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Help Center
            </p>
            <h1 className="mb-5 text-4xl sm:text-5xl font-bold text-white tracking-tight">
              Frequently Asked Questions
            </h1>
            <p className="mx-auto max-w-xl text-lg text-surface-400 leading-relaxed">
              Methodology, calculations, data sources, and legal questions — answered with the same rigor we apply to our research.
            </p>
          </motion.div>

          {/* Search */}
          <motion.div
            initial="hidden"
            animate="visible"
            custom={1}
            variants={fadeUp}
            className="mt-8 relative mx-auto max-w-sm"
          >
            <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-surface-600" />
            <input
              type="search"
              placeholder="Search questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/6 pl-10 pr-4 py-3 text-sm text-surface-300 placeholder:text-surface-600 focus:border-brand-500/40 focus:outline-none focus:ring-1 focus:ring-brand-500/20"
            />
          </motion.div>
        </div>
      </section>

      {/* ── FILTERS ───────────────────────────────────────────────────────── */}
      <div className="sticky top-[var(--navbar-height,64px)] z-30 border-b border-white/8 bg-[#080d14]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex gap-1 overflow-x-auto scrollbar-none">
            {allCategories.map((cat) => (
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
        </div>
      </div>

      {/* ── FAQ CONTENT ───────────────────────────────────────────────────── */}
      <section className="py-12 pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {filtered.length === 0 ? (
            <div className="py-20 text-center">
              <HelpCircle size={36} className="text-surface-700 mx-auto mb-4" />
              <p className="text-surface-500">No questions match your search.</p>
            </div>
          ) : (
            <div className="space-y-10">
              {(Object.entries(grouped) as [FaqCategory, typeof filtered][]).map(
                ([category, entries], gi) => (
                  <motion.section
                    key={category}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-60px" }}
                    custom={gi}
                    variants={fadeUp}
                  >
                    {activeCategory === "all" && (
                      <h2 className="mb-5 text-xs font-bold uppercase tracking-widest text-brand-400 flex items-center gap-2">
                        <span className="h-px flex-1 bg-white/6" />
                        {categoryGroupLabels[category] ?? category}
                        <span className="h-px flex-1 bg-white/6" />
                      </h2>
                    )}
                    <div className="space-y-3">
                      {entries.map((entry) => (
                        <AccordionItem
                          key={entry.id}
                          entry={entry}
                          isOpen={openId === entry.id}
                          onToggle={() =>
                            setOpenId(openId === entry.id ? null : entry.id)
                          }
                        />
                      ))}
                    </div>
                  </motion.section>
                )
              )}
            </div>
          )}

          {/* Still have questions */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="mt-16 rounded-2xl border border-white/8 bg-white/3 p-8 text-center"
          >
            <HelpCircle size={28} className="text-brand-400 mx-auto mb-4" />
            <h3 className="mb-2 text-lg font-semibold text-white">Still have questions?</h3>
            <p className="mb-5 text-sm text-surface-500 leading-relaxed max-w-sm mx-auto">
              If you can&apos;t find what you&apos;re looking for, our team is happy to help.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 transition-all"
            >
              Contact Us
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
