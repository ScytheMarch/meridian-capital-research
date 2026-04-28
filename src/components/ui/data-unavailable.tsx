/**
 * <DataUnavailable />
 *
 * Small, honest "the feed is flaky" card. Rendered anywhere a TanStack Query
 * result flips to `isError` so the user never sees stale or fake numbers in
 * place of a broken live-data call.
 *
 * The YahooMarketDataProvider throws `MarketDataUnavailableError` on any
 * failure; consumers switch on `isError` and render this card.
 *
 * Keep it purely presentational — no data-fetch logic here.
 */

"use client";

import * as React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface DataUnavailableProps {
  /** Short explanation shown in the card. */
  message?: string;
  /** Optional sub-copy with more detail (the error message, typically). */
  detail?: string;
  /** Called when the user clicks Retry. Hooks this up to `query.refetch`. */
  onRetry?: () => void;
  /** `true` while a retry is in flight — disables the button + spins the icon. */
  isRetrying?: boolean;
  /**
   * Density of the card:
   *  - "card"   (default) — full padded card, good for page sections
   *  - "inline" — compact banner, good for table rows / narrow columns
   */
  variant?: "card" | "inline";
  /** Extra classes passed through to the root element. */
  className?: string;
}

export function DataUnavailable({
  message = "Live data is temporarily unavailable",
  detail,
  onRetry,
  isRetrying = false,
  variant = "card",
  className,
}: DataUnavailableProps) {
  if (variant === "inline") {
    return (
      <div
        role="status"
        className={cn(
          "flex items-center gap-2 rounded-md border px-3 py-2 text-xs",
          "border-amber-200 bg-amber-50 text-amber-900",
          "dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200",
          className,
        )}
      >
        <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
        <span className="truncate">{message}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            className={cn(
              "ml-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium",
              "text-amber-900 hover:bg-amber-100 disabled:opacity-50",
              "dark:text-amber-200 dark:hover:bg-amber-900/40",
            )}
          >
            <RefreshCw
              className={cn("h-3 w-3", isRetrying && "animate-spin")}
              aria-hidden
            />
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border p-6 text-center",
        "border-amber-200 bg-amber-50/60 text-amber-900",
        "dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200",
        className,
      )}
    >
      <div
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-full",
          "bg-amber-100 text-amber-700",
          "dark:bg-amber-900/40 dark:text-amber-300",
        )}
      >
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </div>

      <div className="space-y-1">
        <p className="text-sm font-medium">{message}</p>
        {detail && (
          <p className="text-xs text-amber-700/80 dark:text-amber-300/70">
            {detail}
          </p>
        )}
      </div>

      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
          className={cn(
            "mt-1 border-amber-300 text-amber-900 hover:bg-amber-100",
            "dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-900/40",
          )}
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", isRetrying && "animate-spin")}
            aria-hidden
          />
          {isRetrying ? "Retrying…" : "Retry"}
        </Button>
      )}
    </div>
  );
}
