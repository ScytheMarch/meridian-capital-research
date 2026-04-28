"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Menu,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  User,
  Settings,
  LogOut,
  Bell,
  ArrowLeft,
} from "lucide-react";
import { cn, formatPercent } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { BetaPill } from "@/components/ui/beta-pill";

// ── Market Pulse Strip ────────────────────────────────────────────────────────

interface MarketPulseItem {
  symbol: string;
  price: string;
  change: number;
}

const MARKET_PULSE: MarketPulseItem[] = [
  { symbol: "SPX", price: "5,482.87", change: 0.63 },
  { symbol: "DJIA", price: "40,212", change: 0.41 },
  { symbol: "NDX", price: "19,344", change: 0.89 },
  { symbol: "10Y", price: "4.33%", change: 2.1 },
];

function MarketPulse() {
  return (
    <div
      className="hidden xl:flex items-center gap-4"
      aria-label="Market snapshot"
    >
      {MARKET_PULSE.map((item) => {
        const isPositive = item.change > 0;
        const isNegative = item.change < 0;
        return (
          <div key={item.symbol} className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-surface-500 font-mono">
              {item.symbol}
            </span>
            <span className="text-xs text-surface-300 font-mono tabular-nums">
              {item.price}
            </span>
            <span
              className={cn(
                "flex items-center gap-0.5 text-xs font-mono tabular-nums",
                isPositive
                  ? "text-emerald-400"
                  : isNegative
                  ? "text-red-400"
                  : "text-surface-500"
              )}
            >
              {isPositive ? (
                <TrendingUp size={10} />
              ) : isNegative ? (
                <TrendingDown size={10} />
              ) : null}
              {formatPercent(item.change)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ── Breadcrumb ────────────────────────────────────────────────────────────────

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  "market-overview": "Market Overview",
  screener: "Screener",
  earnings: "Earnings",
  portfolio: "Portfolio",
  watchlists: "Watchlists",
  bonds: "Fixed Income",
  ytm: "YTM Solver",
  bootstrap: "Bootstrapper",
  forward: "Forward Rates",
  duration: "Duration / Convexity",
  "yield-curve": "Yield Curve",
  valuation: "Valuation",
  comps: "Comps",
  risk: "Risk",
  options: "Options",
  settings: "Settings",
  stocks: "Stocks",
};

function Breadcrumb() {
  const pathname = usePathname();

  const segments = pathname
    .split("/")
    .filter(Boolean)
    .map((seg) => ({
      segment: seg,
      label: ROUTE_LABELS[seg] ?? seg.replace(/-/g, " "),
    }));

  if (segments.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1">
      {segments.map((crumb, idx) => {
        const isLast = idx === segments.length - 1;
        const href = "/" + segments.slice(0, idx + 1).map((s) => s.segment).join("/");

        return (
          <React.Fragment key={crumb.segment}>
            {idx > 0 && (
              <ChevronRight
                size={12}
                className="text-surface-700 flex-shrink-0"
                aria-hidden="true"
              />
            )}
            {isLast ? (
              <span
                className="text-sm font-medium text-surface-200 capitalize"
                aria-current="page"
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                href={href}
                className="text-sm text-surface-500 hover:text-surface-300 transition-colors duration-150 capitalize"
              >
                {crumb.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

// ── User Avatar Dropdown ──────────────────────────────────────────────────────

function UserDropdown() {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  // Close on outside click
  React.useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const menuItems = [
    { label: "Profile", icon: User, href: "/dashboard/profile" },
    { label: "Settings", icon: Settings, href: "/dashboard/settings" },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="User menu"
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-full",
          "border border-brand-500/30 bg-brand-500/10 text-brand-300",
          "hover:border-brand-500/50 hover:bg-brand-500/20",
          "transition-all duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/70"
        )}
      >
        <span className="text-xs font-bold select-none">MC</span>
      </button>

      {open && (
        <div
          className={cn(
            "absolute right-0 top-full mt-2 z-50",
            "w-48 rounded-xl py-1",
            "bg-surface-900 border border-white/10",
            "shadow-2xl shadow-black/40"
          )}
          role="menu"
          aria-label="User menu options"
        >
          {/* User info header */}
          <div className="px-3 py-2.5 border-b border-white/8">
            <p className="text-xs font-semibold text-surface-200">
              Meridian User
            </p>
            <p className="text-xs text-surface-500 truncate">
              research@meridiancapitalresearch.com
            </p>
          </div>

          {/* Menu items */}
          <div className="py-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2",
                    "text-sm text-surface-300",
                    "hover:bg-white/5 hover:text-surface-100",
                    "transition-colors duration-100"
                  )}
                >
                  <Icon size={14} className="text-surface-500" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Logout */}
          <div className="border-t border-white/8 py-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={cn(
                "flex w-full items-center gap-2.5 px-3 py-2",
                "text-sm text-red-400",
                "hover:bg-red-500/10",
                "transition-colors duration-100"
              )}
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Topbar ────────────────────────────────────────────────────────────────────

interface DashboardTopbarProps {
  onMenuClick?: () => void;
  onSearchClick?: () => void;
}

export function DashboardTopbar({
  onMenuClick,
  onSearchClick,
}: DashboardTopbarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex w-full items-center gap-3 px-4",
        "border-b border-white/8",
        "bg-surface-950/90 backdrop-blur-md",
        "shadow-sm shadow-black/20"
      )}
      style={{ height: "var(--topbar-height)" }}
    >
      {/* Mobile menu toggle */}
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation"
        className={cn(
          "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg lg:hidden",
          "border border-white/10 bg-white/5 text-surface-500",
          "hover:border-white/16 hover:bg-white/8 hover:text-surface-200",
          "transition-all duration-150"
        )}
      >
        <Menu size={15} />
      </button>

      {/* Back-to-home link — easy escape hatch from the dashboard back to
          the public marketing site. */}
      <Link
        href="/"
        className={cn(
          "hidden sm:inline-flex items-center gap-1 h-8 rounded-lg px-2.5 flex-shrink-0",
          "text-xs text-surface-500 hover:text-surface-200",
          "border border-transparent hover:border-white/10 hover:bg-white/5",
          "transition-all duration-150",
        )}
        aria-label="Back to home page"
        title="Back to home"
      >
        <ArrowLeft size={13} />
        <span className="hidden md:inline">Home</span>
      </Link>

      {/* Beta pill */}
      <BetaPill size="xs" className="hidden md:inline-flex flex-shrink-0" />

      {/* Breadcrumb */}
      <div className="flex-1 min-w-0">
        <Breadcrumb />
      </div>

      {/* Center: Market pulse */}
      <div className="flex-1 flex justify-center">
        <MarketPulse />
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Search */}
        <button
          type="button"
          onClick={onSearchClick}
          aria-label="Search (Ctrl+K)"
          className={cn(
            "flex items-center gap-2 h-8 rounded-lg px-3",
            "border border-white/10 bg-white/5 text-surface-500",
            "hover:border-white/16 hover:bg-white/8 hover:text-surface-200",
            "transition-all duration-150",
            "hidden sm:flex"
          )}
        >
          <Search size={13} />
          <span className="text-xs hidden lg:inline">Search</span>
          <kbd
            className={cn(
              "hidden lg:inline-flex items-center gap-0.5",
              "text-xs text-surface-700 font-mono",
              "bg-white/5 border border-white/8 rounded px-1 py-0.5"
            )}
          >
            ⌘K
          </kbd>
        </button>

        {/* Notifications */}
        <button
          type="button"
          aria-label="Notifications"
          className={cn(
            "relative flex h-8 w-8 items-center justify-center rounded-lg",
            "border border-white/10 bg-white/5 text-surface-500",
            "hover:border-white/16 hover:bg-white/8 hover:text-surface-200",
            "transition-all duration-150"
          )}
        >
          <Bell size={14} />
          {/* Notification dot */}
          <span
            className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-brand-400"
            aria-hidden="true"
          />
        </button>

        <ThemeToggle size="sm" />
        <UserDropdown />
      </div>
    </header>
  );
}
