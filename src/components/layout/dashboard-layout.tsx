"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "./dashboard-sidebar";
import { DashboardTopbar } from "./dashboard-topbar";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = React.useState(false);

  // Global keyboard shortcut for command palette
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen((o) => !o);
      }
      if (e.key === "Escape") {
        setCommandPaletteOpen(false);
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg-base)]">
      {/* Sidebar */}
      <DashboardSidebar
        collapsed={sidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main area: topbar + scrollable content */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 overflow-hidden",
          "dashboard-content"
        )}
      >
        {/* Topbar */}
        <DashboardTopbar
          onMenuClick={() => setMobileSidebarOpen((o) => !o)}
          onSearchClick={() => setCommandPaletteOpen(true)}
        />

        {/* Page content */}
        <main
          id="dashboard-main"
          className="flex-1 overflow-y-auto overflow-x-hidden"
          aria-label="Dashboard content"
        >
          <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>

      {/* Command palette placeholder — activated via Ctrl/Cmd+K */}
      {commandPaletteOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setCommandPaletteOpen(false)}
            aria-hidden="true"
          />

          {/* Palette shell */}
          <div
            className={cn(
              "relative z-10 w-full max-w-lg",
              "rounded-2xl border border-white/12",
              "bg-surface-900 shadow-2xl shadow-black/60"
            )}
          >
            <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3">
              <svg
                className="h-4 w-4 text-surface-500 flex-shrink-0"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                type="text"
                placeholder="Search tools, pages, tickers..."
                autoFocus
                className={cn(
                  "flex-1 bg-transparent text-sm text-surface-200 placeholder:text-surface-600",
                  "focus:outline-none"
                )}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setCommandPaletteOpen(false);
                }}
              />
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-xs text-surface-700 bg-white/5 border border-white/8 rounded font-mono">
                Esc
              </kbd>
            </div>
            <div className="p-2">
              <p className="py-8 text-center text-sm text-surface-600">
                Start typing to search&hellip;
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
