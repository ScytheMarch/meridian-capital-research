"use client";

/**
 * Data Source Badge
 *
 * Displays data provenance and freshness status inline.
 * Institutional-grade: never show data without source attribution.
 *
 * Variants:
 * - "inline"  — compact badge for use in headers/cards
 * - "tooltip" — icon-only with full details on hover
 * - "full"    — expanded with source name + status + timestamp
 */

import { Info, Clock, AlertTriangle, CheckCircle, WifiOff, Loader2 } from "lucide-react";
import type { DataFeedState, DataFeedStatus, DataSourceInfo } from "@/lib/providers/treasury/types";

// ─────────────────────────────────────────────────────────────────────────────
// State → Visual Mapping
// ─────────────────────────────────────────────────────────────────────────────

const STATE_CONFIG: Record<
  DataFeedState,
  { label: string; icon: typeof CheckCircle; colorClass: string; bgClass: string }
> = {
  LIVE: {
    label: "Live",
    icon: CheckCircle,
    colorClass: "text-emerald-400",
    bgClass: "bg-emerald-400/10",
  },
  PRE_RELEASE: {
    label: "Pre-Release",
    icon: Clock,
    colorClass: "text-amber-400",
    bgClass: "bg-amber-400/10",
  },
  DELAYED: {
    label: "Delayed",
    icon: AlertTriangle,
    colorClass: "text-orange-400",
    bgClass: "bg-orange-400/10",
  },
  LAST_SNAPSHOT_ONLY: {
    label: "Cached",
    icon: Info,
    colorClass: "text-blue-400",
    bgClass: "bg-blue-400/10",
  },
  DEMO_FALLBACK: {
    label: "Demo",
    icon: WifiOff,
    colorClass: "text-surface-500",
    bgClass: "bg-surface-500/10",
  },
  ERROR: {
    label: "Error",
    icon: AlertTriangle,
    colorClass: "text-red-400",
    bgClass: "bg-red-400/10",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Components
// ─────────────────────────────────────────────────────────────────────────────

interface DataSourceBadgeProps {
  source: DataSourceInfo;
  status: DataFeedStatus;
  variant?: "inline" | "tooltip" | "full";
  className?: string;
}

export function DataSourceBadge({
  source,
  status,
  variant = "inline",
  className = "",
}: DataSourceBadgeProps) {
  const config = STATE_CONFIG[status.state];
  const Icon = config.icon;

  if (variant === "tooltip") {
    return (
      <div className={`relative group inline-flex ${className}`}>
        <span className={`inline-flex items-center gap-1 ${config.colorClass}`}>
          <Icon className="w-3.5 h-3.5" />
        </span>
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-50 w-64 pointer-events-none">
          <div className="rounded-lg border p-3 text-xs shadow-lg"
            style={{
              background: "var(--bg-elevated)",
              borderColor: "var(--border-default)",
              color: "var(--text-secondary)",
            }}
          >
            <div className="font-medium mb-1" style={{ color: "var(--text-primary)" }}>
              {source.name}
            </div>
            <div className="flex items-center gap-1.5 mb-1">
              <Icon className={`w-3 h-3 ${config.colorClass}`} />
              <span className={config.colorClass}>{config.label}</span>
            </div>
            <div>{status.message}</div>
            {status.minutesToNextRelease !== null && (
              <div className="mt-1 text-amber-400">
                Next update in ~{status.minutesToNextRelease} min
              </div>
            )}
            <div className="mt-1 opacity-60">As of {status.asOfDate}</div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "full") {
    return (
      <div
        className={`rounded-lg border p-3 ${className}`}
        style={{
          background: "var(--bg-panel)",
          borderColor: "var(--border-default)",
        }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
            {source.name}
          </span>
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${config.colorClass} ${config.bgClass}`}>
            <Icon className="w-3 h-3" />
            {config.label}
          </span>
        </div>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          {status.message}
        </p>
        {status.minutesToNextRelease !== null && (
          <p className="text-xs mt-1 text-amber-400">
            Expected update in ~{status.minutesToNextRelease} minutes
          </p>
        )}
        <div className="flex items-center gap-3 mt-2 text-2xs" style={{ color: "var(--text-disabled)" }}>
          <span>Data: {status.asOfDate}</span>
          <span>Fetched: {formatTimestamp(status.fetchedAt)}</span>
        </div>
        {source.attribution && (
          <p className="text-2xs mt-2 italic" style={{ color: "var(--text-disabled)" }}>
            {source.attribution}
          </p>
        )}
      </div>
    );
  }

  // Default: inline badge
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full ${config.colorClass} ${config.bgClass} ${className}`}
    >
      <Icon className="w-3 h-3" />
      <span>{config.label}</span>
      <span className="opacity-50">·</span>
      <span className="opacity-70 font-normal">{source.name}</span>
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Feed Status Countdown
// ─────────────────────────────────────────────────────────────────────────────

interface FeedStatusCountdownProps {
  status: DataFeedStatus;
  className?: string;
}

export function FeedStatusCountdown({ status, className = "" }: FeedStatusCountdownProps) {
  if (status.state !== "PRE_RELEASE" || status.minutesToNextRelease === null) {
    return null;
  }

  const hours = Math.floor(status.minutesToNextRelease / 60);
  const mins = status.minutesToNextRelease % 60;

  return (
    <div
      className={`inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-md ${className}`}
      style={{
        background: "var(--color-warning-subtle)",
        color: "var(--color-warning)",
      }}
    >
      <Loader2 className="w-3 h-3 animate-spin" />
      <span>
        Today&apos;s data expected in{" "}
        {hours > 0 ? `${hours}h ${mins}m` : `${mins}m`}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZoneName: "short",
    });
  } catch {
    return iso;
  }
}
