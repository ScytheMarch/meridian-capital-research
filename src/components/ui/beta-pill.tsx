import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * BetaPill — small amber pill that flags work-in-progress surfaces.
 *
 * Mounted next to the firm wordmark in the public navbar, the dashboard
 * sidebar header, and (where there's room) the dashboard topbar so a
 * visitor immediately understands this is a build, not a finished product.
 */

interface BetaPillProps {
  /** Pixel size profile. Default "sm". */
  size?: "xs" | "sm";
  className?: string;
}

export function BetaPill({ size = "sm", className }: BetaPillProps) {
  const sizing =
    size === "xs"
      ? "px-1.5 py-px text-[8.5px] tracking-widest"
      : "px-2 py-0.5 text-[10px] tracking-[0.2em]";

  return (
    <span
      role="img"
      aria-label="Beta build"
      className={cn(
        "inline-flex items-center font-bold uppercase",
        "rounded-md border",
        "border-amber-500/35 bg-amber-500/[0.08] text-amber-300",
        "select-none",
        sizing,
        className,
      )}
    >
      Beta
    </span>
  );
}
