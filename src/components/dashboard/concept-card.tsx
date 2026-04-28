"use client";

/**
 * ConceptCard — a What/Why/How-to-read explainer that sits at the top of
 * each calculator or data-viewer page.
 *
 * Designed for an audience with little finance background. Three labelled
 * sections in plain English, no jargon, no formulas. Collapsible — default
 * open on calculators where context drives a first run, default closed on
 * data viewers where the user already knows what they're looking at.
 *
 * For deeper details (formulas, derivations) link to /methodology and
 * /glossary via `learnMoreSlug`.
 */
import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, BookOpen } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ConceptCardProps {
  /** One-line definition: "A yield curve plots interest rates by maturity." */
  what: React.ReactNode;
  /** Stakes / context: "The shape forecasts growth, inflation, and Fed policy." */
  why: React.ReactNode;
  /** Interaction guide: "Hover any point for the exact yield. Toggle Spot/Forward to compare..." */
  howToRead: React.ReactNode;
  /** Default-open on calculators, default-closed on data-dense viewers. */
  defaultOpen?: boolean;
  /** Optional glossary slug → /glossary#<slug>. */
  learnMoreSlug?: string;
  /** Card title; defaults to "About this page". */
  title?: string;
  className?: string;
}

export function ConceptCard({
  what,
  why,
  howToRead,
  defaultOpen = true,
  learnMoreSlug,
  title = "About this page",
  className,
}: ConceptCardProps) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <Card
      className={cn(
        "border-brand-500/20 bg-brand-500/[0.03]",
        "transition-colors duration-150",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={cn(
          "w-full flex items-center justify-between gap-3 px-5 py-3.5",
          "hover:bg-brand-500/[0.05] transition-colors duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-inset",
          open ? "border-b border-brand-500/15" : ""
        )}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500/15 border border-brand-500/25 flex-shrink-0">
            <BookOpen size={13} className="text-brand-300" />
          </div>
          <span className="text-sm font-semibold text-surface-100">{title}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-surface-500">
          <span>{open ? "Hide" : "Show"}</span>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      {open && (
        <CardContent className="pt-4 pb-5 px-5">
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-1.5">
                What is this?
              </dt>
              <dd className="text-sm text-surface-200 leading-relaxed">
                {what}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-1.5">
                Why does it matter?
              </dt>
              <dd className="text-sm text-surface-200 leading-relaxed">
                {why}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-1.5">
                How to read it
              </dt>
              <dd className="text-sm text-surface-200 leading-relaxed">
                {howToRead}
              </dd>
            </div>
          </dl>

          {learnMoreSlug && (
            <div className="mt-4 pt-3 border-t border-brand-500/15">
              <Link
                href={`/glossary#${learnMoreSlug}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-300 hover:text-brand-200 transition-colors"
              >
                Full definition in the glossary →
              </Link>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
