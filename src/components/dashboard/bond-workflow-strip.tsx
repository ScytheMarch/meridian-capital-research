"use client";

/**
 * BondWorkflowStrip — the narrative spine for rates / fixed income.
 *
 * Renders a horizontal six-step pipeline above each calculator/curve page:
 *
 *   Pricer → YTM → Bootstrap → Forwards → Duration → Curve
 *
 * The current step is auto-detected from the pathname (no `currentStep` prop
 * needed in normal use). On the right edge we show a "current bond" chip
 * read from `useBondState`, so the user can always see which 5%/10y/SA bond
 * is being carried through.
 *
 * Each step is a Link whose href carries the active bond's query params, so
 * clicking any step preserves what you've been working with.
 */
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calculator,
  Search,
  GitBranch,
  Forward as ForwardIcon,
  Sliders,
  Activity,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { useBondState } from "@/lib/hooks/use-bond-state";
import { cn } from "@/lib/utils";

interface Step {
  id: string;
  label: string;
  short: string;
  /** Path that owns this step (we route the link here, params appended). */
  path: string;
  /** Pathnames that should highlight this step as "current". */
  matches: string[];
  Icon: LucideIcon;
}

const STEPS: Step[] = [
  {
    id: "pricer",
    label: "Pricer",
    short: "Price",
    path: "/dashboard/bonds/pricer",
    matches: ["/dashboard/bonds/pricer", "/dashboard/bonds"],
    Icon: Calculator,
  },
  {
    id: "ytm",
    label: "YTM",
    short: "YTM",
    path: "/dashboard/bonds/ytm",
    matches: ["/dashboard/bonds/ytm"],
    Icon: Search,
  },
  {
    id: "bootstrap",
    label: "Bootstrap",
    short: "Boot.",
    path: "/dashboard/bonds/bootstrap",
    matches: ["/dashboard/bonds/bootstrap"],
    Icon: GitBranch,
  },
  {
    id: "forwards",
    label: "Forwards",
    short: "Fwd.",
    path: "/dashboard/bonds/forward-rates",
    matches: ["/dashboard/bonds/forward-rates"],
    Icon: ForwardIcon,
  },
  {
    id: "duration",
    label: "Duration",
    short: "Dur.",
    path: "/dashboard/bonds/duration-convexity",
    matches: ["/dashboard/bonds/duration-convexity"],
    Icon: Sliders,
  },
  {
    id: "curve",
    label: "Curve",
    short: "Curve",
    path: "/dashboard/rates/curve",
    matches: [
      "/dashboard/rates/curve",
      "/dashboard/rates",
      "/dashboard/rates/bills",
      "/dashboard/rates/relative-value",
    ],
    Icon: Activity,
  },
];

interface BondWorkflowStripProps {
  /** Optional override for the highlighted step. */
  currentStep?: string;
  className?: string;
}

/**
 * Public wrapper. Suspense-wraps the inner so `useSearchParams` doesn't
 * force the whole page into dynamic rendering. The fallback is a skeleton
 * strip that matches the final layout to avoid layout shift on hydration.
 */
export function BondWorkflowStrip(props: BondWorkflowStripProps) {
  return (
    <React.Suspense fallback={<WorkflowStripSkeleton className={props.className} />}>
      <BondWorkflowStripInner {...props} />
    </React.Suspense>
  );
}

function WorkflowStripSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-white/8 bg-surface-900/40 backdrop-blur-sm",
        "p-3 mb-6 h-[52px]",
        className
      )}
      aria-hidden="true"
    />
  );
}

function BondWorkflowStripInner({
  currentStep,
  className,
}: BondWorkflowStripProps) {
  const pathname = usePathname();
  const { bond, hrefFor } = useBondState();

  const activeId =
    currentStep ??
    STEPS.find((s) => s.matches.some((m) => pathname === m || pathname.startsWith(`${m}/`)))?.id ??
    "pricer";

  const activeIndex = STEPS.findIndex((s) => s.id === activeId);

  // Build the bond chip. Show the most informative summary that fits.
  const couponPct = (bond.couponRate * 100).toFixed(bond.couponRate * 100 % 1 === 0 ? 0 : 2);
  const ytmPct = bond.ytm !== undefined ? (bond.ytm * 100).toFixed(2) : null;
  const freqLabel = bond.frequency === 1 ? "Annual" : bond.frequency === 2 ? "Semi" : "Quarterly";

  return (
    <div
      className={cn(
        "rounded-xl border border-white/8 bg-surface-900/40 backdrop-blur-sm",
        "p-3 mb-6",
        className
      )}
      aria-label="Bond pipeline"
    >
      <div className="flex items-center justify-between gap-4">
        {/* Caption */}
        <div className="hidden lg:flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-surface-600 flex-shrink-0">
          Bond Pipeline
        </div>

        {/* Steps */}
        <ol className="flex items-center gap-1 flex-1 overflow-x-auto" role="list">
          {STEPS.map((step, idx) => {
            const isActive = step.id === activeId;
            const isPast = idx < activeIndex;
            const Icon = step.Icon;
            const href = hrefFor(step.path);

            return (
              <React.Fragment key={step.id}>
                <li className="flex-shrink-0">
                  <Link
                    href={href}
                    aria-current={isActive ? "step" : undefined}
                    className={cn(
                      "group flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium",
                      "transition-all duration-150",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/70",
                      isActive
                        ? "bg-brand-500/15 text-brand-300 border border-brand-500/30"
                        : isPast
                        ? "text-surface-300 hover:bg-white/5 border border-transparent"
                        : "text-surface-500 hover:text-surface-300 hover:bg-white/5 border border-transparent"
                    )}
                  >
                    <Icon
                      size={13}
                      className={cn(
                        "flex-shrink-0",
                        isActive
                          ? "text-brand-400"
                          : isPast
                          ? "text-surface-400"
                          : "text-surface-600 group-hover:text-surface-400"
                      )}
                    />
                    <span className="hidden sm:inline">{step.label}</span>
                    <span className="sm:hidden">{step.short}</span>
                  </Link>
                </li>
                {idx < STEPS.length - 1 && (
                  <ChevronRight
                    size={11}
                    className="text-surface-700 flex-shrink-0"
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            );
          })}
        </ol>

        {/* Current bond chip */}
        <div
          className={cn(
            "hidden md:flex items-center gap-1.5 rounded-md border border-white/8 bg-surface-800/60",
            "px-2.5 py-1.5 flex-shrink-0"
          )}
          title={
            ytmPct
              ? `Coupon ${couponPct}%, ${bond.maturityYears}y, ${freqLabel}, YTM ${ytmPct}%`
              : `Coupon ${couponPct}%, ${bond.maturityYears}y, ${freqLabel}`
          }
        >
          <span className="text-[10px] font-semibold uppercase tracking-widest text-surface-600">
            Bond
          </span>
          <span className="font-mono text-xs font-semibold text-surface-200 tabular-nums">
            {couponPct}%
          </span>
          <span className="text-surface-700">·</span>
          <span className="font-mono text-xs text-surface-300 tabular-nums">
            {bond.maturityYears}y
          </span>
          {ytmPct && (
            <>
              <span className="text-surface-700">·</span>
              <span className="font-mono text-xs text-brand-300 tabular-nums">
                YTM {ytmPct}%
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
