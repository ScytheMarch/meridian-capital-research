"use client";

import * as React from "react";
import Link from "next/link";
import { Search, BookOpen } from "lucide-react";
import {
  glossary,
  getGlossaryByCategory,
  GLOSSARY_CATEGORY_LABELS,
  type GlossaryCategory,
  type GlossaryEntry,
} from "@/content/glossary";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ORDERED_CATEGORIES: GlossaryCategory[] = [
  "fixed-income",
  "equity-valuation",
  "risk-returns",
  "options",
  "macro",
  "general",
];

export default function GlossaryPage() {
  const [query, setQuery] = React.useState("");

  // Honor incoming hash anchors so deep links from dashboard tooltips scroll
  // straight to the right entry on first load.
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.location.hash) return;
    const id = window.location.hash.slice(1);
    // Defer to allow the page to paint.
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  const filtered = React.useMemo<GlossaryEntry[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return glossary;
    return glossary.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.definition.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q)
    );
  }, [query]);

  const grouped = React.useMemo(() => {
    if (!query.trim()) return getGlossaryByCategory();
    // While searching, group the filtered results by category.
    const groups: Record<GlossaryCategory, GlossaryEntry[]> = {
      "fixed-income": [],
      "equity-valuation": [],
      "risk-returns": [],
      options: [],
      macro: [],
      general: [],
    };
    for (const e of filtered) groups[e.category].push(e);
    for (const cat of Object.keys(groups) as GlossaryCategory[]) {
      groups[cat].sort((a, b) => a.term.localeCompare(b.term));
    }
    return groups;
  }, [query, filtered]);

  const totalCount = filtered.length;

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-md mx-auto px-6 py-12 space-y-8">
        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-brand-400">
            <BookOpen className="h-5 w-5" />
            <span className="text-[10px] font-semibold uppercase tracking-widest">
              Reference
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-surface-50 tracking-tight">
            Glossary
          </h1>
          <p className="text-surface-400 leading-relaxed max-w-2xl">
            Plain-language definitions for the {glossary.length} terms used across the
            dashboard, organized by topic. Linked from the help icons on every calculator.
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-500 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search terms (e.g. duration, WACC, delta)…"
            className="pl-9 bg-surface-900 border-surface-800 text-surface-100 h-10"
          />
        </div>

        {query.trim() && (
          <p className="text-xs text-surface-500">
            {totalCount} {totalCount === 1 ? "match" : "matches"}
          </p>
        )}

        {/* Sections */}
        {ORDERED_CATEGORIES.map((cat) => {
          const entries = grouped[cat];
          if (entries.length === 0) return null;
          return (
            <section key={cat} className="space-y-4">
              <div className="flex items-center gap-3">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-surface-600">
                  {GLOSSARY_CATEGORY_LABELS[cat]}
                </h2>
                <div className="h-px flex-1 bg-surface-800" />
                <span className="text-xs text-surface-700">{entries.length}</span>
              </div>
              <dl className="space-y-3">
                {entries.map((e) => (
                  <div
                    key={e.slug}
                    id={e.slug}
                    className={cn(
                      "scroll-mt-24 rounded-xl border border-surface-800 bg-surface-900/40 p-4",
                      "transition-colors duration-150",
                      "target:border-brand-500/40 target:bg-brand-500/[0.05]"
                    )}
                  >
                    <dt className="flex items-baseline gap-2 mb-1.5 flex-wrap">
                      <span className="text-base font-semibold text-surface-100">
                        {e.term}
                      </span>
                      <a
                        href={`#${e.slug}`}
                        className="text-[10px] text-surface-700 hover:text-surface-500 font-mono transition-colors"
                      >
                        #{e.slug}
                      </a>
                    </dt>
                    <dd className="text-sm text-surface-300 leading-relaxed">
                      {e.definition}
                    </dd>
                    {e.related && e.related.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] uppercase tracking-widest text-surface-700">
                          Related:
                        </span>
                        {e.related.map((r) => {
                          const target = glossary.find((g) => g.slug === r);
                          if (!target) return null;
                          return (
                            <a
                              key={r}
                              href={`#${r}`}
                              className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
                            >
                              {target.term}
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </dl>
            </section>
          );
        })}

        {totalCount === 0 && (
          <div className="rounded-xl border border-surface-800 bg-surface-900/40 p-8 text-center">
            <p className="text-surface-400">
              No matches for <span className="font-mono">"{query}"</span>.
            </p>
            <button
              onClick={() => setQuery("")}
              className="text-sm text-brand-400 hover:text-brand-300 mt-2"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Footer cross-link */}
        <div className="pt-8 mt-8 border-t border-surface-800">
          <p className="text-xs text-surface-500">
            Looking for the <em>how</em> rather than the <em>what</em>?{" "}
            <Link
              href="/methodology"
              className="text-brand-400 hover:text-brand-300 transition-colors"
            >
              Methodology →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
