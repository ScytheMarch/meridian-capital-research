"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import {
  Settings,
  Palette,
  LayoutDashboard,
  Database,
  Star,
  BriefcaseBusiness,
  Info,
  AlertTriangle,
  Plus,
  Trash2,
  ExternalLink,
  Globe,
  CheckCircle2,
  Monitor,
  Sun,
  Moon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useAppStore } from "@/lib/stores/app-store";
import { useWatchlistStore } from "@/lib/stores/watchlist-store";
import { usePortfolioStore } from "@/lib/stores/portfolio-store";
import { cn } from "@/lib/utils";
import type { ChartType } from "@/lib/stores/app-store";

// ─── Section Wrapper ──────────────────────────────────────────────────────────

interface SectionProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
}

function Section({ icon, title, description, children }: SectionProps) {
  return (
    <Card className="bg-surface-900 border-surface-800">
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold text-surface-100 flex items-center gap-2.5">
          <span className="text-surface-500">{icon}</span>
          {title}
        </CardTitle>
        {description && (
          <CardDescription className="text-surface-500 text-xs mt-0.5">
            {description}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

// ─── Setting Row ──────────────────────────────────────────────────────────────

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-surface-200">{label}</p>
        {description && (
          <p className="text-xs text-surface-500 mt-0.5">{description}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

// ─── Appearance Section ───────────────────────────────────────────────────────

function AppearanceSection() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const themes = [
    { value: "dark", label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
    { value: "light", label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
    { value: "system", label: "System", icon: <Monitor className="h-3.5 w-3.5" /> },
  ];

  return (
    <Section
      icon={<Palette className="h-4.5 w-4.5" />}
      title="Appearance"
      description="Customize how Meridian Capital looks on your device"
    >
      <div className="space-y-1 divide-y divide-surface-800/60">
        <SettingRow
          label="Color Theme"
          description="Choose between dark, light, or follow your system preference"
        >
          {mounted ? (
            <div className="flex items-center gap-1 bg-surface-800 border border-surface-700 rounded-lg p-0.5">
              {themes.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTheme(t.value)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                    (theme === t.value || (!theme && t.value === "system"))
                      ? "bg-surface-700 text-surface-100"
                      : "text-surface-400 hover:text-surface-200"
                  )}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="h-9 w-48 bg-surface-800 rounded-lg animate-pulse" />
          )}
        </SettingRow>
        <SettingRow
          label="Quick Toggle"
          description="Click to switch between dark and light mode"
        >
          <ThemeToggle />
        </SettingRow>
      </div>
    </Section>
  );
}

// ─── Dashboard Preferences Section ───────────────────────────────────────────

function DashboardPreferencesSection() {
  const {
    preferredChartType,
    setPreferredChartType,
    defaultBenchmark,
    setDefaultBenchmark,
    sidebarCollapsed,
    toggleSidebar,
  } = useAppStore();

  const [benchmarkInput, setBenchmarkInput] = React.useState(defaultBenchmark);

  const handleBenchmarkSave = () => {
    const val = benchmarkInput.trim().toUpperCase();
    if (val) setDefaultBenchmark(val);
  };

  const chartTypes: { value: ChartType; label: string }[] = [
    { value: "line", label: "Line" },
    { value: "candlestick", label: "Candlestick" },
    { value: "area", label: "Area" },
  ];

  return (
    <Section
      icon={<LayoutDashboard className="h-4.5 w-4.5" />}
      title="Dashboard Preferences"
      description="Configure your default views and analysis settings"
    >
      <div className="space-y-1 divide-y divide-surface-800/60">
        <SettingRow
          label="Default Chart Type"
          description="Chart style used when viewing stock price history"
        >
          <Select
            value={preferredChartType}
            onValueChange={(v) => setPreferredChartType(v as ChartType)}
          >
            <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-9 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-surface-800 border-surface-700">
              {chartTypes.map((ct) => (
                <SelectItem
                  key={ct.value}
                  value={ct.value}
                  className="text-surface-200 focus:bg-surface-700"
                >
                  {ct.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>

        <SettingRow
          label="Default Benchmark"
          description="Index or ETF used for performance comparisons"
        >
          <div className="flex items-center gap-2">
            <Input
              value={benchmarkInput}
              onChange={(e) => setBenchmarkInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && handleBenchmarkSave()}
              className="bg-surface-800 border-surface-700 text-surface-100 h-9 w-24 font-mono uppercase text-sm"
            />
            <Button
              onClick={handleBenchmarkSave}
              size="sm"
              variant="outline"
              className="border-surface-700 text-surface-400 hover:text-surface-100 h-9"
            >
              Save
            </Button>
          </div>
        </SettingRow>

        <SettingRow
          label="Sidebar Default"
          description="Start with the sidebar expanded or collapsed"
        >
          <div className="flex items-center gap-2">
            <span className="text-xs text-surface-500">
              {sidebarCollapsed ? "Collapsed" : "Expanded"}
            </span>
            <Switch
              checked={!sidebarCollapsed}
              onCheckedChange={() => toggleSidebar()}
              className="data-[state=checked]:bg-accent-600"
            />
          </div>
        </SettingRow>
      </div>
    </Section>
  );
}

// ─── Data & Display Section ───────────────────────────────────────────────────

function DataDisplaySection() {
  const [numberFormat, setNumberFormat] = React.useState("standard");
  const [currency, setCurrency] = React.useState("USD");
  const [dateFormat, setDateFormat] = React.useState("MM/DD/YYYY");

  return (
    <Section
      icon={<Database className="h-4.5 w-4.5" />}
      title="Data & Display"
      description="Formatting preferences for numbers, currency, and dates"
    >
      <div className="space-y-1 divide-y divide-surface-800/60">
        <SettingRow
          label="Number Format"
          description="How large numbers are displayed throughout the app"
        >
          <Select value={numberFormat} onValueChange={setNumberFormat}>
            <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-9 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-surface-800 border-surface-700">
              <SelectItem value="standard" className="text-surface-200 focus:bg-surface-700">
                Standard
              </SelectItem>
              <SelectItem value="compact" className="text-surface-200 focus:bg-surface-700">
                Compact
              </SelectItem>
            </SelectContent>
          </Select>
        </SettingRow>

        <SettingRow
          label="Currency"
          description="Display currency symbol (does not convert values)"
        >
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-9 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-surface-800 border-surface-700">
              {["USD", "EUR", "GBP"].map((c) => (
                <SelectItem
                  key={c}
                  value={c}
                  className="text-surface-200 focus:bg-surface-700"
                >
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>

        <SettingRow
          label="Date Format"
          description="Date display format used throughout the application"
        >
          <Select value={dateFormat} onValueChange={setDateFormat}>
            <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-9 w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-surface-800 border-surface-700">
              {["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"].map((fmt) => (
                <SelectItem
                  key={fmt}
                  value={fmt}
                  className="text-surface-200 focus:bg-surface-700 font-mono"
                >
                  {fmt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
      </div>
    </Section>
  );
}

// ─── Watchlists Management ────────────────────────────────────────────────────

function WatchlistsManagementSection() {
  const { watchlists, createWatchlist, deleteWatchlist } = useWatchlistStore();
  const [newName, setNewName] = React.useState("");
  const [showCreate, setShowCreate] = React.useState(false);
  const [deletePending, setDeletePending] = React.useState<string | null>(null);

  const handleCreate = () => {
    const name = newName.trim();
    if (!name) return;
    createWatchlist(name);
    setNewName("");
    setShowCreate(false);
  };

  return (
    <Section
      icon={<Star className="h-4.5 w-4.5" />}
      title="Watchlists"
      description="Manage your saved watchlists"
    >
      <div className="space-y-2">
        {watchlists.length === 0 && (
          <p className="text-sm text-surface-500 py-4 text-center">
            No watchlists created yet.
          </p>
        )}
        {watchlists.map((wl) => (
          <div
            key={wl.id}
            className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-surface-800/40 border border-surface-800"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400 shrink-0" />
              <span className="text-sm font-medium text-surface-200 truncate">
                {wl.name}
              </span>
              <Badge
                variant="outline"
                className="text-[10px] text-surface-500 border-surface-700 shrink-0"
              >
                {wl.tickers.length} ticker{wl.tickers.length !== 1 ? "s" : ""}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeletePending(wl.id)}
              className="h-7 w-7 p-0 text-surface-500 hover:text-red-400 hover:bg-red-500/10 shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}

        {showCreate ? (
          <div className="flex items-center gap-2 pt-1">
            <Input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
                if (e.key === "Escape") setShowCreate(false);
              }}
              placeholder="Watchlist name..."
              className="bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600 h-8 flex-1 text-sm"
            />
            <Button
              onClick={handleCreate}
              size="sm"
              disabled={!newName.trim()}
              className="bg-accent-600 hover:bg-accent-700 text-white h-8"
            >
              Create
            </Button>
            <Button
              onClick={() => setShowCreate(false)}
              size="sm"
              variant="outline"
              className="border-surface-700 text-surface-400 h-8"
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => setShowCreate(true)}
            variant="outline"
            size="sm"
            className="border-surface-700 text-surface-400 hover:text-surface-100 gap-1.5 mt-1"
          >
            <Plus className="h-3.5 w-3.5" />
            New Watchlist
          </Button>
        )}
      </div>

      {/* Delete confirm dialog */}
      <Dialog open={!!deletePending} onOpenChange={(o) => !o && setDeletePending(null)}>
        <DialogContent className="bg-surface-900 border-surface-700 text-surface-100 max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Watchlist</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-surface-300 mt-1">
            Are you sure you want to delete{" "}
            <strong className="text-surface-100">
              {watchlists.find((w) => w.id === deletePending)?.name}
            </strong>
            ? This cannot be undone.
          </p>
          <div className="flex gap-2 justify-end mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletePending(null)}
              className="border-surface-700 text-surface-400"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (deletePending) deleteWatchlist(deletePending);
                setDeletePending(null);
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Section>
  );
}

// ─── Portfolio Management Section ─────────────────────────────────────────────

function PortfolioManagementSection() {
  const { portfolios, createPortfolio, deletePortfolio } = usePortfolioStore();
  const [newName, setNewName] = React.useState("");
  const [showCreate, setShowCreate] = React.useState(false);
  const [deletePending, setDeletePending] = React.useState<string | null>(null);

  const handleCreate = () => {
    const name = newName.trim();
    if (!name) return;
    createPortfolio(name);
    setNewName("");
    setShowCreate(false);
  };

  return (
    <Section
      icon={<BriefcaseBusiness className="h-4.5 w-4.5" />}
      title="Portfolios"
      description="Manage your saved portfolios"
    >
      <div className="space-y-2">
        {portfolios.length === 0 && (
          <p className="text-sm text-surface-500 py-4 text-center">
            No portfolios created yet.
          </p>
        )}
        {portfolios.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-surface-800/40 border border-surface-800"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BriefcaseBusiness className="h-3.5 w-3.5 text-accent-400 shrink-0" />
              <span className="text-sm font-medium text-surface-200 truncate">
                {p.name}
              </span>
              <Badge
                variant="outline"
                className="text-[10px] text-surface-500 border-surface-700 shrink-0"
              >
                {p.holdings.length} holding{p.holdings.length !== 1 ? "s" : ""}
              </Badge>
              <span className="text-[10px] text-surface-600 hidden sm:inline">
                vs {p.benchmark}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeletePending(p.id)}
              className="h-7 w-7 p-0 text-surface-500 hover:text-red-400 hover:bg-red-500/10 shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}

        {showCreate ? (
          <div className="flex items-center gap-2 pt-1">
            <Input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
                if (e.key === "Escape") setShowCreate(false);
              }}
              placeholder="Portfolio name..."
              className="bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600 h-8 flex-1 text-sm"
            />
            <Button
              onClick={handleCreate}
              size="sm"
              disabled={!newName.trim()}
              className="bg-accent-600 hover:bg-accent-700 text-white h-8"
            >
              Create
            </Button>
            <Button
              onClick={() => setShowCreate(false)}
              size="sm"
              variant="outline"
              className="border-surface-700 text-surface-400 h-8"
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => setShowCreate(true)}
            variant="outline"
            size="sm"
            className="border-surface-700 text-surface-400 hover:text-surface-100 gap-1.5 mt-1"
          >
            <Plus className="h-3.5 w-3.5" />
            New Portfolio
          </Button>
        )}
      </div>

      {/* Delete confirm dialog */}
      <Dialog open={!!deletePending} onOpenChange={(o) => !o && setDeletePending(null)}>
        <DialogContent className="bg-surface-900 border-surface-700 text-surface-100 max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Portfolio</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-surface-300 mt-1">
            Are you sure you want to delete{" "}
            <strong className="text-surface-100">
              {portfolios.find((p) => p.id === deletePending)?.name}
            </strong>
            ? All holdings in this portfolio will be permanently removed.
          </p>
          <div className="flex gap-2 justify-end mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletePending(null)}
              className="border-surface-700 text-surface-400"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (deletePending) deletePortfolio(deletePending);
                setDeletePending(null);
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Section>
  );
}

// ─── About Section ────────────────────────────────────────────────────────────

function AboutSection() {
  return (
    <Section
      icon={<Info className="h-4.5 w-4.5" />}
      title="About"
    >
      <div className="space-y-1 divide-y divide-surface-800/60">
        <SettingRow label="Application" description="Meridian Capital Research">
          <Badge
            variant="outline"
            className="text-xs text-surface-400 border-surface-700 font-mono"
          >
            v1.0.0
          </Badge>
        </SettingRow>

        <SettingRow
          label="Data Sources"
          description="Sample data with provider abstraction for live API integration"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
        </SettingRow>

        <SettingRow label="Technology">
          <div className="flex flex-wrap gap-1.5 justify-end">
            {["Next.js 15", "TypeScript", "Tailwind CSS"].map((t) => (
              <Badge
                key={t}
                variant="outline"
                className="text-[10px] text-surface-500 border-surface-700"
              >
                {t}
              </Badge>
            ))}
          </div>
        </SettingRow>

        <SettingRow label="Links">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="border-surface-700 text-surface-400 hover:text-surface-100 h-8 gap-1.5 text-xs"
              asChild
            >
              <a href="#" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
                Disclaimer
              </a>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-surface-700 text-surface-400 hover:text-surface-100 h-8 gap-1.5 text-xs"
              asChild
            >
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                <Globe className="h-3.5 w-3.5" />
                GitHub
              </a>
            </Button>
          </div>
        </SettingRow>
      </div>
    </Section>
  );
}

// ─── Danger Zone Section ──────────────────────────────────────────────────────

function DangerZoneSection() {
  const [resetConfirm, setResetConfirm] = React.useState(false);
  const [deleteAllConfirm, setDeleteAllConfirm] = React.useState(false);
  const [resetDone, setResetDone] = React.useState(false);
  const [deleteDone, setDeleteDone] = React.useState(false);

  const handleResetPreferences = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("meridian-app-store");
    }
    setResetConfirm(false);
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  const handleDeleteAll = () => {
    if (typeof window !== "undefined") {
      [
        "meridian-app-store",
        "meridian-watchlist-store",
        "meridian-portfolio-store",
      ].forEach((key) => localStorage.removeItem(key));
    }
    setDeleteAllConfirm(false);
    setDeleteDone(true);
    setTimeout(() => setDeleteDone(false), 3000);
  };

  return (
    <Card className="bg-surface-900 border-red-500/20">
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold text-red-400 flex items-center gap-2.5">
          <AlertTriangle className="h-4.5 w-4.5" />
          Danger Zone
        </CardTitle>
        <CardDescription className="text-surface-500 text-xs mt-0.5">
          These actions are irreversible. Proceed with caution.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* Reset Preferences */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg border border-surface-700/50 bg-surface-800/30">
            <div>
              <p className="text-sm font-medium text-surface-200">
                Reset All Preferences
              </p>
              <p className="text-xs text-surface-500 mt-0.5">
                Clears chart type, benchmark, sidebar state, and recent tickers
              </p>
            </div>
            {resetDone ? (
              <span className="flex items-center gap-1 text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Reset
              </span>
            ) : resetConfirm ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-surface-400">Confirm?</span>
                <Button
                  size="sm"
                  onClick={handleResetPreferences}
                  className="bg-red-600 hover:bg-red-700 text-white h-7 text-xs px-2"
                >
                  Yes, Reset
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setResetConfirm(false)}
                  className="border-surface-700 text-surface-400 h-7 text-xs px-2"
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setResetConfirm(true)}
                className="border-surface-700/80 text-surface-400 hover:border-red-500/50 hover:text-red-400 h-8 text-xs"
              >
                Reset Preferences
              </Button>
            )}
          </div>

          {/* Delete All Data */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg border border-red-500/20 bg-red-500/5">
            <div>
              <p className="text-sm font-medium text-red-300">
                Delete All Data
              </p>
              <p className="text-xs text-surface-500 mt-0.5">
                Permanently removes all watchlists, portfolios, and preferences from local storage
              </p>
            </div>
            {deleteDone ? (
              <span className="flex items-center gap-1 text-emerald-400 text-xs font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Cleared
              </span>
            ) : deleteAllConfirm ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-400 font-medium">
                  This cannot be undone
                </span>
                <Button
                  size="sm"
                  onClick={handleDeleteAll}
                  className="bg-red-600 hover:bg-red-700 text-white h-7 text-xs px-2"
                >
                  Delete Everything
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDeleteAllConfirm(false)}
                  className="border-surface-700 text-surface-400 h-7 text-xs px-2"
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={() => setDeleteAllConfirm(true)}
                className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/40 h-8 text-xs transition-all"
              >
                <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                Delete All Data
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-md mx-auto px-6 py-8 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-800 border border-surface-700 flex items-center justify-center">
            <Settings className="h-5 w-5 text-surface-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-surface-50">Settings</h1>
            <p className="text-surface-500 text-sm mt-0.5">
              Manage your preferences, data, and application settings
            </p>
          </div>
        </div>

        <Separator className="bg-surface-800" />

        {/* Sections */}
        <AppearanceSection />
        <DashboardPreferencesSection />
        <DataDisplaySection />
        <WatchlistsManagementSection />
        <PortfolioManagementSection />
        <AboutSection />
        <DangerZoneSection />
      </div>
    </div>
  );
}
