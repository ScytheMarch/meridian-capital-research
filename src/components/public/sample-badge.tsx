import * as React from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * SampleBadge — flags sample / illustrative content on the public site.
 *
 * The research and commentary on /research and /commentary are placeholder
 * posts demonstrating the publishing surface; the testimonials on the
 * homepage are illustrative. Rather than rewrite editorial content under
 * deadline, every place that renders sample content shows this badge so
 * the audience can never mistake it for real analysis.
 *
 * Two visual variants:
 *   - "inline"  — small amber pill, sits next to a card title
 *   - "banner"  — full-width strip, sits at the top of a detail page
 *
 * Both link to /disclaimer for the full legal text.
 */

interface SampleBadgeProps {
  variant?: "inline" | "banner";
  /** Override the default copy for one-off cases. */
  label?: string;
  className?: string;
}

const DEFAULT_INLINE_LABEL = "Sample · illustrative only";
const DEFAULT_BANNER_LABEL =
  "This is a sample report — illustrative of the publishing surface only, not investment advice.";

export function SampleBadge({
  variant = "inline",
  label,
  className,
}: SampleBadgeProps) {
  if (variant === "banner") {
    return (
      <Link
        href="/disclaimer"
        className={cn(
          "group flex items-center gap-3 rounded-xl px-4 py-3",
          "border border-amber-500/25 bg-amber-500/[0.05]",
          "text-amber-200 hover:bg-amber-500/[0.08] transition-colors",
          className,
        )}
      >
        <AlertCircle size={16} className="flex-shrink-0 text-amber-400" />
        <p className="text-xs sm:text-sm leading-snug flex-1">
          {label ?? DEFAULT_BANNER_LABEL}
        </p>
        <span className="text-[11px] text-amber-300/80 group-hover:text-amber-200 transition-colors flex-shrink-0">
          Read disclaimer →
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/disclaimer"
      title="Sample content — illustrative only. Click for full disclaimer."
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5",
        "border border-amber-500/30 bg-amber-500/[0.08]",
        "text-[10px] font-semibold uppercase tracking-widest text-amber-300",
        "hover:bg-amber-500/[0.14] hover:text-amber-200 transition-colors",
        "whitespace-nowrap",
        className,
      )}
    >
      <AlertCircle size={9} />
      {label ?? DEFAULT_INLINE_LABEL}
    </Link>
  );
}
