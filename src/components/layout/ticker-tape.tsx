"use client";

import * as React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn, formatPercent } from "@/lib/utils";
import { useTickerTape } from "@/lib/hooks/use-market-data";

// ── Types ────────────────────────────────────────────────────────────────────

interface TickerItem {
  symbol: string;
  name: string;
  price: string;
  change: number;
  type: "index" | "equity" | "fx" | "commodity" | "crypto" | "bond";
}

// ── Placeholder feed ─────────────────────────────────────────────────────────
//
// Used only before the first network response arrives and as a static fallback
// if the `/api/market/ticker-tape` route errors out. Numbers are realistic
// reference values so the tape doesn't look broken on the first paint — once
// the Yahoo-backed query resolves, these are replaced with live data.

const FALLBACK_DATA: TickerItem[] = [
  // US Indices
  { symbol: "SPX", name: "S&P 500", price: "5,482.87", change: 0.63, type: "index" },
  { symbol: "DJIA", name: "Dow Jones", price: "40,212.71", change: 0.41, type: "index" },
  { symbol: "IXIC", name: "NASDAQ", price: "17,726.94", change: 0.89, type: "index" },
  { symbol: "RUT", name: "Russell 2000", price: "2,047.23", change: -0.32, type: "index" },
  { symbol: "VIX", name: "VIX", price: "16.48", change: -4.21, type: "index" },
  // Rates
  { symbol: "US5Y", name: "5Y Treasury", price: "4.512%", change: 0.6, type: "bond" },
  { symbol: "US10Y", name: "10Y Treasury", price: "4.328%", change: 2.1, type: "bond" },
  { symbol: "US30Y", name: "30Y Treasury", price: "4.521%", change: 1.4, type: "bond" },
  // Commodities
  { symbol: "GC=F", name: "Gold", price: "$2,384.60", change: 0.22, type: "commodity" },
  { symbol: "CL=F", name: "Crude Oil", price: "$82.14", change: -0.74, type: "commodity" },
  { symbol: "SI=F", name: "Silver", price: "$29.41", change: 1.03, type: "commodity" },
  { symbol: "NG=F", name: "Nat Gas", price: "$2.187", change: -1.58, type: "commodity" },
  // FX
  { symbol: "EURUSD", name: "EUR/USD", price: "1.0847", change: -0.19, type: "fx" },
  { symbol: "GBPUSD", name: "GBP/USD", price: "1.2703", change: 0.08, type: "fx" },
  { symbol: "USDJPY", name: "USD/JPY", price: "155.34", change: 0.31, type: "fx" },
  { symbol: "DXY", name: "USD Index", price: "104.72", change: 0.14, type: "fx" },
  // Crypto
  { symbol: "BTCUSD", name: "Bitcoin", price: "$67,412.00", change: 1.87, type: "crypto" },
  { symbol: "ETHUSD", name: "Ethereum", price: "$3,542.00", change: 2.14, type: "crypto" },
];

const TYPE_COLORS: Record<TickerItem["type"], string> = {
  index: "text-brand-400",
  equity: "text-surface-300",
  bond: "text-gold-400",
  commodity: "text-amber-400",
  fx: "text-purple-400",
  crypto: "text-cyan-400",
};

interface TickerItemDisplayProps {
  item: TickerItem;
}

function TickerItemDisplay({ item }: TickerItemDisplayProps) {
  const isPositive = item.change > 0;
  const isNeutral = item.change === 0;

  const ChangeIcon = isNeutral
    ? Minus
    : isPositive
    ? TrendingUp
    : TrendingDown;

  return (
    <div
      className={cn(
        "flex items-center gap-2 px-4 py-0 whitespace-nowrap",
        "border-r border-white/6"
      )}
    >
      {/* Symbol */}
      <span
        className={cn(
          "text-xs font-semibold font-mono tracking-wide",
          TYPE_COLORS[item.type]
        )}
      >
        {item.symbol}
      </span>

      {/* Price */}
      <span className="text-xs font-mono text-surface-200 tabular-nums">
        {item.price}
      </span>

      {/* Change */}
      <span
        className={cn(
          "flex items-center gap-0.5 text-xs font-mono tabular-nums",
          isNeutral
            ? "text-surface-500"
            : isPositive
            ? "text-emerald-400"
            : "text-red-400"
        )}
      >
        <ChangeIcon size={10} className="flex-shrink-0" />
        {isNeutral ? "0.00%" : formatPercent(item.change)}
      </span>
    </div>
  );
}

interface TickerTapeProps {
  className?: string;
  /** Duration for one complete loop in seconds. Default: 60 */
  duration?: number;
  /** Pause animation on hover. Default: true */
  pauseOnHover?: boolean;
}

export function TickerTape({
  className,
  duration = 60,
  pauseOnHover = true,
}: TickerTapeProps) {
  const [paused, setPaused] = React.useState(false);

  // Live feed via the Yahoo-backed /api/market/ticker-tape route. Falls back
  // to the static reference values if the network call is still in flight or
  // returned an error — the tape should never render empty / flash blank.
  const { data: liveItems } = useTickerTape();
  const source: TickerItem[] =
    liveItems && liveItems.length > 0
      ? liveItems.map((i) => ({
          symbol: i.symbol,
          name: i.name,
          price: i.price,
          change: i.change,
          type: i.type,
        }))
      : FALLBACK_DATA;

  // Duplicate items for seamless infinite scroll
  const items = [...source, ...source];

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden",
        "border-y border-white/6",
        "bg-surface-950/60 backdrop-blur-sm",
        className
      )}
      aria-label="Market ticker tape"
      aria-live="off"
    >
      {/* Edge fade masks */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16"
        style={{
          background:
            "linear-gradient(to right, var(--bg-base, #0d1117), transparent)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16"
        style={{
          background:
            "linear-gradient(to left, var(--bg-base, #0d1117), transparent)",
        }}
        aria-hidden="true"
      />

      {/* Scrolling track */}
      <div
        className="flex items-center py-2"
        style={{
          animation: `ticker ${duration}s linear infinite`,
          animationPlayState: paused ? "paused" : "running",
          willChange: "transform",
        }}
        onMouseEnter={pauseOnHover ? () => setPaused(true) : undefined}
        onMouseLeave={pauseOnHover ? () => setPaused(false) : undefined}
      >
        {items.map((item, idx) => (
          <TickerItemDisplay
            key={`${item.symbol}-${idx}`}
            item={item}
          />
        ))}
      </div>
    </div>
  );
}
