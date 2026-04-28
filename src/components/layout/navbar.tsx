"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, BarChart2, ExternalLink } from "lucide-react";
import { siteConfig } from "@/content/site";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { BetaPill } from "@/components/ui/beta-pill";

/** Re-map /analytics nav link to /dashboard */
function resolveHref(href: string): string {
  if (href === "/analytics") return "/dashboard";
  return href;
}

function FirmWordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "flex items-center gap-2.5 group select-none",
        className
      )}
      aria-label={siteConfig.firmName}
    >
      <div
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          "bg-brand-500/10 border border-brand-500/20",
          "group-hover:bg-brand-500/20 group-hover:border-brand-500/40",
          "transition-all duration-200"
        )}
      >
        <BarChart2 size={16} className="text-brand-400" />
      </div>
      <span className="font-display font-bold tracking-tight leading-none">
        <span className="text-brand-400 text-base">MERIDIAN</span>
        <span className="ml-1.5 text-gold-500 text-base">CAPITAL</span>
      </span>
      <BetaPill size="xs" className="ml-1.5" />
    </Link>
  );
}

interface NavLinkItemProps {
  href: string;
  label: string;
  external?: boolean;
  pathname: string;
  onClick?: () => void;
  mobile?: boolean;
}

function NavLinkItem({
  href,
  label,
  external,
  pathname,
  onClick,
  mobile = false,
}: NavLinkItemProps) {
  const resolved = resolveHref(href);
  const isActive =
    resolved === "/"
      ? pathname === "/"
      : pathname.startsWith(resolved);

  const baseClasses = mobile
    ? cn(
        "flex items-center gap-2 w-full px-4 py-3 text-sm font-medium rounded-lg",
        "transition-all duration-150",
        isActive
          ? "bg-brand-500/15 text-brand-300 border border-brand-500/25"
          : "text-surface-300 hover:bg-white/5 hover:text-white border border-transparent"
      )
    : cn(
        "relative text-sm font-medium px-1 py-1 transition-colors duration-150",
        isActive ? "text-white" : "text-surface-400 hover:text-surface-100"
      );

  const linkContent = (
    <>
      {label}
      {external && !mobile && (
        <ExternalLink size={11} className="ml-1 inline opacity-60" />
      )}
    </>
  );

  return (
    <Link
      href={resolved}
      onClick={onClick}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={baseClasses}
    >
      {linkContent}
      {!mobile && isActive && (
        <motion.span
          layoutId="navbar-active-pill"
          className={cn(
            "absolute inset-x-0 -bottom-px h-px",
            "bg-gradient-to-r from-transparent via-brand-400 to-transparent"
          )}
          transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
        />
      )}
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu on route change
  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile menu is open
  React.useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 w-full",
          "transition-all duration-300",
          scrolled
            ? [
                "border-b border-white/8",
                "bg-surface-950/80 backdrop-blur-xl backdrop-saturate-150",
                "shadow-xl shadow-black/30",
              ]
            : "bg-transparent"
        )}
        style={{ height: "var(--navbar-height)" }}
      >
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Wordmark */}
          <FirmWordmark />

          {/* Center: Desktop Nav */}
          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="Primary navigation"
          >
            {siteConfig.nav.map((link) => (
              <NavLinkItem
                key={link.href}
                href={link.href}
                label={link.label}
                external={link.external}
                pathname={pathname}
              />
            ))}
          </nav>

          {/* Right: CTA + Theme Toggle + Hamburger */}
          <div className="flex items-center gap-2">
            <ThemeToggle className="hidden sm:flex" />

            <Link
              href="/dashboard"
              className={cn(
                "hidden md:inline-flex items-center gap-1.5 px-4 py-2",
                "rounded-lg text-sm font-semibold",
                "bg-brand-500 text-white",
                "hover:bg-brand-600 active:bg-brand-700",
                "shadow-lg shadow-brand-500/20",
                "transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              )}
            >
              <BarChart2 size={14} />
              Launch Platform
            </Link>

            {/* Mobile hamburger */}
            <button
              type="button"
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg md:hidden",
                "border border-white/10 bg-white/5 text-surface-400",
                "hover:border-white/20 hover:bg-white/10 hover:text-white",
                "transition-all duration-150"
              )}
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
            >
              {mobileOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-out panel */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />

            {/* Panel */}
            <motion.nav
              id="mobile-nav"
              key="mobile-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className={cn(
                "fixed right-0 top-0 z-50 flex h-full w-72 flex-col",
                "bg-surface-950 border-l border-white/8",
                "shadow-2xl md:hidden"
              )}
              aria-label="Mobile navigation"
            >
              {/* Panel header */}
              <div className="flex items-center justify-between border-b border-white/8 px-4 py-4">
                <FirmWordmark />
                <button
                  type="button"
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg",
                    "border border-white/10 bg-white/5 text-surface-400",
                    "hover:border-white/20 hover:text-white transition-all duration-150"
                  )}
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Nav links */}
              <div className="flex-1 overflow-y-auto px-3 py-4">
                <div className="flex flex-col gap-1">
                  {siteConfig.nav.map((link) => (
                    <NavLinkItem
                      key={link.href}
                      href={link.href}
                      label={link.label}
                      external={link.external}
                      pathname={pathname}
                      onClick={() => setMobileOpen(false)}
                      mobile
                    />
                  ))}
                </div>
              </div>

              {/* Panel footer */}
              <div className="border-t border-white/8 p-4 space-y-3">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex w-full items-center justify-center gap-2 px-4 py-2.5",
                    "rounded-lg text-sm font-semibold",
                    "bg-brand-500 text-white",
                    "hover:bg-brand-600 active:bg-brand-700",
                    "shadow-lg shadow-brand-500/25",
                    "transition-all duration-150"
                  )}
                >
                  <BarChart2 size={14} />
                  Launch Platform
                </Link>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-surface-600">Theme</span>
                  <ThemeToggle size="sm" />
                </div>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
