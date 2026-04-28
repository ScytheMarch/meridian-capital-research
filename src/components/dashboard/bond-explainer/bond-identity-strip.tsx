"use client";

/**
 * BondIdentityStrip — Section 1 of the relative-value drill-down.
 *
 * Compact header that names the bond up front: CUSIP, type, coupon, maturity,
 * observed price + yield. A single "Open in Pricer" link hands the security
 * off to /dashboard/bonds/pricer with the full bond carried via URL params,
 * so the user can keep exploring this same security elsewhere.
 */

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, Coins } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { bondHref, type SharedBond } from "@/lib/hooks/use-bond-state";
import type { TreasurySecurity } from "@/lib/providers/treasury/types";

interface BondIdentityStripProps {
  security: TreasurySecurity;
  observedPrice: number | null;
  /** "rich" | "fair" | "cheap" — drives the accent stripe colour. */
  richCheap?: string;
}

function fmtPct(v: number | null, digits = 3): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return `${(v * 100).toFixed(digits)}%`;
}
function fmtPrice(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return v.toFixed(4);
}

export function BondIdentityStrip({
  security,
  observedPrice,
  richCheap,
}: BondIdentityStripProps) {
  const accent =
    richCheap === "rich"
      ? "border-l-red-400/60"
      : richCheap === "cheap"
        ? "border-l-emerald-400/60"
        : "border-l-violet-500/60";

  // Build a SharedBond payload to pass via URL to the pricer.
  // Treasury notes/bonds are semi-annual ($1,000 face is the convention; the
  // coupon and YTM ride straight from the security record). For Bills we set
  // a synthetic 1-period model so the pricer at least populates with the
  // right shape.
  const sharedBond: SharedBond = {
    couponRate: security.couponRate,
    faceValue: 1000,
    maturityYears: Math.max(0.0833, security.yearsToMaturity),
    frequency: security.securityType === "Bill" ? 1 : 2,
    ytm: security.ytm ?? undefined,
    marketPrice:
      observedPrice !== null
        ? observedPrice * 10 // FedInvest quotes per $100; pricer uses $1,000 face.
        : undefined,
    source: "treasury",
    cusip: security.cusip,
  };

  return (
    <div
      className={cn(
        "rounded-lg border border-l-4 border-surface-800 bg-surface-900/50 p-4",
        accent,
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Identity */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-sm font-semibold text-surface-100">
              {security.cusip}
            </span>
            <Badge
              variant="outline"
              className="text-2xs text-surface-400 border-surface-700"
            >
              {security.securityType}
            </Badge>
            {richCheap && (
              <Badge
                variant="outline"
                className={cn(
                  "text-2xs capitalize",
                  richCheap === "rich"
                    ? "text-red-400 border-red-400/30 bg-red-400/5"
                    : richCheap === "cheap"
                      ? "text-emerald-400 border-emerald-400/30 bg-emerald-400/5"
                      : "text-surface-500 border-surface-700",
                )}
              >
                {richCheap}
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-surface-400">
            <span className="inline-flex items-center gap-1">
              <Coins className="h-3 w-3 text-surface-500" />
              {fmtPct(security.couponRate, 3)} coupon
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3 text-surface-500" />
              matures {security.maturityDate}
            </span>
            <span className="text-surface-500">
              {security.yearsToMaturity.toFixed(2)} yrs to maturity
            </span>
          </div>
        </div>

        {/* Quick stats */}
        <div className="flex items-stretch gap-3 sm:gap-4 shrink-0">
          <div className="flex flex-col items-end justify-center px-3 border-l border-surface-800">
            <span className="text-2xs uppercase tracking-widest text-surface-500">
              Observed Px
            </span>
            <span className="font-mono text-sm font-semibold text-surface-200">
              {fmtPrice(observedPrice)}
            </span>
          </div>
          <div className="flex flex-col items-end justify-center px-3 border-l border-surface-800">
            <span className="text-2xs uppercase tracking-widest text-surface-500">
              Observed YTM
            </span>
            <span className="font-mono text-sm font-semibold text-surface-200">
              {fmtPct(security.ytm, 3)}
            </span>
          </div>
          <Link
            href={bondHref("/dashboard/bonds/pricer", sharedBond)}
            className={cn(
              "inline-flex items-center gap-1 self-center rounded-md px-3 py-1.5",
              "text-xs font-medium",
              "border border-brand-500/30 bg-brand-500/10 text-brand-300",
              "hover:bg-brand-500/20 hover:text-brand-200 transition-colors",
            )}
          >
            Open in Pricer
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
