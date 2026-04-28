"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart2,
  LayoutDashboard,
  Globe,
  Search,
  FileText,
  Briefcase,
  Star,
  DollarSign,
  Calculator,
  GitBranch,
  Forward,
  Sliders,
  Activity,
  LineChart,
  Percent,
  BarChart,
  Cpu,
  CandlestickChart,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  Landmark,
  Receipt,
  Scale,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BetaPill } from "@/components/ui/beta-pill";

// ── Nav Structure ────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Markets",
    items: [
      { label: "Market Overview", href: "/dashboard/market-overview", icon: Globe },
      { label: "Screener", href: "/dashboard/screener", icon: Search },
      { label: "Earnings", href: "/dashboard/earnings", icon: FileText },
    ],
  },
  {
    title: "Portfolio",
    items: [
      { label: "Portfolio", href: "/dashboard/portfolio", icon: Briefcase },
      { label: "Watchlists", href: "/dashboard/watchlists", icon: Star },
    ],
  },
  {
    // Merged IA per the consolidation plan: Treasury + Fixed Income are one
    // module now. Ordering mirrors GP-1 — calculators first, then curves,
    // then live Treasury paper.
    title: "Rates & Fixed Income",
    items: [
      // Calculators
      { label: "Bond Pricer", href: "/dashboard/bonds/pricer", icon: DollarSign },
      { label: "YTM Solver", href: "/dashboard/bonds/ytm", icon: Calculator },
      { label: "Duration/Convexity", href: "/dashboard/bonds/duration-convexity", icon: Sliders },
      // Curves
      { label: "Yield Curve", href: "/dashboard/rates/curve", icon: Activity },
      { label: "Bootstrapper", href: "/dashboard/bonds/bootstrap", icon: GitBranch },
      { label: "Forward Rates", href: "/dashboard/bonds/forward-rates", icon: Forward },
      // Live markets
      { label: "Treasury Monitor", href: "/dashboard/rates", icon: Landmark },
      { label: "T-Bill Analytics", href: "/dashboard/rates/bills", icon: Receipt },
      { label: "Relative Value", href: "/dashboard/rates/relative-value", icon: Scale },
    ],
  },
  {
    title: "Valuation",
    items: [
      { label: "DCF", href: "/dashboard/valuation/dcf", icon: LineChart },
      { label: "Comps", href: "/dashboard/valuation/comps", icon: BarChart },
    ],
  },
  {
    title: "Risk",
    items: [
      { label: "Monte Carlo", href: "/dashboard/risk/monte-carlo", icon: Cpu },
    ],
  },
  {
    title: "Options",
    items: [
      { label: "Options", href: "/dashboard/options", icon: CandlestickChart },
    ],
  },
];

// ── Sub-components ────────────────────────────────────────────────────────────

interface SidebarItemProps {
  item: NavItem;
  collapsed: boolean;
  pathname: string;
  onClick?: () => void;
}

// Hrefs that act as *parents* to other sidebar items (e.g. `/dashboard/rates`
// is the Treasury Monitor, but `/dashboard/rates/curve` is the Yield Curve —
// listed separately in the same section). For these, require an exact
// pathname match, otherwise the parent lights up any time a child is active.
const EXACT_MATCH_HREFS = new Set<string>([
  "/dashboard",
  "/dashboard/rates",
]);

function SidebarItem({ item, collapsed, pathname, onClick }: SidebarItemProps) {
  const isActive = EXACT_MATCH_HREFS.has(item.href)
    ? pathname === item.href
    : pathname.startsWith(item.href);

  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2",
        "text-sm transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/70",
        isActive
          ? [
              "bg-brand-500/15 text-brand-300",
              "border border-brand-500/25",
            ]
          : [
              "text-surface-400 border border-transparent",
              "hover:bg-white/5 hover:text-surface-200 hover:border-white/5",
            ],
        collapsed && "justify-center px-0 w-10 mx-auto"
      )}
    >
      <Icon
        size={15}
        className={cn(
          "flex-shrink-0 transition-colors duration-150",
          isActive ? "text-brand-400" : "text-surface-500 group-hover:text-surface-300"
        )}
      />

      {!collapsed && (
        <span className="truncate font-medium leading-none">{item.label}</span>
      )}

      {/* Active indicator bar */}
      {isActive && !collapsed && (
        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-400 flex-shrink-0" />
      )}

      {/* Tooltip when collapsed */}
      {collapsed && (
        <span
          className={cn(
            "pointer-events-none absolute left-full ml-2 z-50",
            "rounded-md px-2.5 py-1.5",
            "bg-surface-900 border border-white/10",
            "text-xs font-medium text-surface-100 whitespace-nowrap",
            "opacity-0 group-hover:opacity-100",
            "translate-x-1 group-hover:translate-x-0",
            "transition-all duration-150 shadow-xl"
          )}
        >
          {item.label}
        </span>
      )}
    </Link>
  );
}

interface SidebarSectionProps {
  section: NavSection;
  collapsed: boolean;
  pathname: string;
  onClick?: () => void;
}

function SidebarSection({
  section,
  collapsed,
  pathname,
  onClick,
}: SidebarSectionProps) {
  return (
    <div className="space-y-0.5">
      {!collapsed && (
        <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-surface-700">
          {section.title}
        </p>
      )}
      {collapsed && (
        <div className="my-1 h-px bg-white/5" role="separator" />
      )}
      {section.items.map((item) => (
        <SidebarItem
          key={item.href}
          item={item}
          collapsed={collapsed}
          pathname={pathname}
          onClick={onClick}
        />
      ))}
    </div>
  );
}

// ── Main Sidebar ──────────────────────────────────────────────────────────────

interface DashboardSidebarProps {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  /** Mobile: whether the drawer is open */
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function DashboardSidebar({
  collapsed,
  onCollapsedChange,
  mobileOpen = false,
  onMobileClose,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  const sidebarContent = (
    <div
      className={cn(
        "flex h-full flex-col",
        "border-r border-white/8 bg-surface-950"
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex items-center border-b border-white/8 px-3 py-3",
          collapsed ? "justify-center" : "justify-between gap-2"
        )}
        style={{ height: "var(--topbar-height)" }}
      >
        {!collapsed && (
          <Link
            href="/dashboard"
            className="flex items-center gap-2 group select-none"
            aria-label="Meridian Capital Research Dashboard"
          >
            <div
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-lg flex-shrink-0",
                "bg-brand-500/10 border border-brand-500/20",
                "group-hover:bg-brand-500/20 transition-all duration-200"
              )}
            >
              <BarChart2 size={14} className="text-brand-400" />
            </div>
            <span className="font-display font-bold tracking-tight leading-none text-sm">
              <span className="text-brand-400">MERIDIAN</span>
              <span className="ml-1 text-gold-500">CAP</span>
            </span>
            <BetaPill size="xs" className="ml-1.5" />
          </Link>
        )}

        {collapsed && (
          <Link
            href="/dashboard"
            aria-label="Dashboard home"
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg",
              "bg-brand-500/10 border border-brand-500/20",
              "hover:bg-brand-500/20 transition-all duration-200"
            )}
          >
            <BarChart2 size={15} className="text-brand-400" />
          </Link>
        )}

        <button
          type="button"
          onClick={() => onCollapsedChange(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "hidden lg:flex h-7 w-7 items-center justify-center rounded-md flex-shrink-0",
            "border border-white/8 bg-white/4 text-surface-600",
            "hover:border-white/14 hover:bg-white/8 hover:text-surface-300",
            "transition-all duration-150"
          )}
        >
          {collapsed ? (
            <ChevronRight size={13} />
          ) : (
            <ChevronLeft size={13} />
          )}
        </button>

        {/* Mobile close */}
        {onMobileClose && (
          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Close navigation"
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md lg:hidden",
              "border border-white/8 bg-white/4 text-surface-600",
              "hover:border-white/14 hover:text-surface-300",
              "transition-all duration-150"
            )}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Nav scroll area */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-3 space-y-4" style={{ scrollbarWidth: "thin" }}>
        {NAV_SECTIONS.map((section) => (
          <SidebarSection
            key={section.title}
            section={section}
            collapsed={collapsed}
            pathname={pathname}
            onClick={onMobileClose}
          />
        ))}
      </div>

      {/* Settings footer */}
      <div className="border-t border-white/8 px-2 py-3">
        <SidebarItem
          item={{
            label: "Settings",
            href: "/dashboard/settings",
            icon: Settings,
          }}
          collapsed={collapsed}
          pathname={pathname}
          onClick={onMobileClose}
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label="Dashboard navigation"
        className={cn(
          "hidden lg:block flex-shrink-0 h-full",
          "sidebar-transition overflow-hidden"
        )}
        style={{
          width: collapsed
            ? "var(--sidebar-collapsed-width)"
            : "var(--sidebar-width)",
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={onMobileClose}
              aria-hidden="true"
            />
            <motion.aside
              key="sidebar-panel"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className={cn(
                "fixed inset-y-0 left-0 z-50 lg:hidden",
                "w-64 h-full shadow-2xl"
              )}
              aria-label="Dashboard navigation"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
