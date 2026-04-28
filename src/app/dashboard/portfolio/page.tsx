"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  BarChart3,
  Briefcase,
  Calendar,
  ChevronRight,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { usePortfolioStore, selectPortfolioCost } from "@/lib/stores/portfolio-store";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

// ── Constants ─────────────────────────────────────────────────────────────────

const BENCHMARKS = ["SPY", "QQQ", "IWM", "DIA", "VTI", "AGG", "GLD"];

// ── Empty State ───────────────────────────────────────────────────────────────

function EmptyPortfolios({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center col-span-full">
      <div className="w-20 h-20 rounded-full bg-surface-800 flex items-center justify-center mb-5">
        <Briefcase className="h-10 w-10 text-surface-600" />
      </div>
      <h3 className="text-xl font-semibold text-surface-200 mb-2">No portfolios yet</h3>
      <p className="text-surface-500 text-sm mb-8 max-w-sm">
        Create a portfolio to track your holdings, compute returns, and analyze sector allocations.
      </p>
      <Button
        onClick={onCreate}
        className="bg-accent-600 hover:bg-accent-700 text-white gap-2"
      >
        <Plus className="h-4 w-4" />
        Create Your First Portfolio
      </Button>
    </div>
  );
}

// ── Portfolio Card ─────────────────────────────────────────────────────────────

interface PortfolioCardProps {
  id: string;
  name: string;
  benchmark: string;
  holdingsCount: number;
  totalCost: number;
  createdAt: string;
  onDelete: (id: string) => void;
}

function PortfolioCard({
  id,
  name,
  benchmark,
  holdingsCount,
  totalCost,
  createdAt,
  onDelete,
}: PortfolioCardProps) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirmDelete) {
      onDelete(id);
    } else {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
    }
  };

  return (
    <Card
      className="bg-surface-900 border-surface-800 hover:border-surface-700 transition-all cursor-pointer group relative"
      onClick={() => router.push(`/dashboard/portfolio/${id}`)}
    >
      <CardContent className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-accent-600/15 flex items-center justify-center">
              <Briefcase className="h-5 w-5 text-accent-400" />
            </div>
            <div>
              <h3 className="font-semibold text-surface-100 text-base leading-tight group-hover:text-white transition-colors">
                {name}
              </h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xs text-surface-500">vs</span>
                <Badge variant="outline" className="text-xs border-surface-700 text-surface-400 py-0 h-4">
                  {benchmark}
                </Badge>
              </div>
            </div>
          </div>
          <button
            onClick={handleDeleteClick}
            className={cn(
              "opacity-0 group-hover:opacity-100 transition-all p-1.5 rounded",
              confirmDelete
                ? "text-red-400 bg-red-500/10 opacity-100"
                : "text-surface-600 hover:text-red-400 hover:bg-red-500/10"
            )}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <Separator className="bg-surface-800 mb-4" />

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-xs text-surface-500 mb-1">Holdings</p>
            <p className="text-lg font-bold text-surface-100">{holdingsCount}</p>
          </div>
          <div>
            <p className="text-xs text-surface-500 mb-1">Total Cost Basis</p>
            <p className="text-lg font-bold text-surface-100 font-mono">
              {totalCost > 0 ? formatCurrency(totalCost) : "—"}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-surface-500">
            <Calendar className="h-3 w-3" />
            Created {new Date(createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </div>
          <div className="flex items-center gap-1 text-xs text-accent-400 opacity-0 group-hover:opacity-100 transition-opacity">
            View Details
            <ChevronRight className="h-3 w-3" />
          </div>
        </div>

        {confirmDelete && (
          <div className="absolute inset-0 bg-surface-900/90 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <div className="text-center">
              <p className="text-sm text-surface-200 mb-3">Delete this portfolio?</p>
              <div className="flex gap-2 justify-center">
                <button
                  onClick={(e) => { e.stopPropagation(); setConfirmDelete(false); }}
                  className="px-3 py-1.5 text-xs rounded border border-surface-700 text-surface-400 hover:text-surface-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteClick}
                  className="px-3 py-1.5 text-xs rounded bg-red-600 hover:bg-red-700 text-white"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function PortfolioPage() {
  const { portfolios, createPortfolio, deletePortfolio } = usePortfolioStore();
  const router = useRouter();

  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newBenchmark, setNewBenchmark] = React.useState("SPY");

  const handleCreate = () => {
    if (!newName.trim()) return;
    const portfolio = createPortfolio(newName.trim(), newBenchmark);
    setNewName("");
    setNewBenchmark("SPY");
    setCreateDialogOpen(false);
    router.push(`/dashboard/portfolio/${portfolio.id}`);
  };

  const openCreateDialog = () => {
    setNewName("");
    setNewBenchmark("SPY");
    setCreateDialogOpen(true);
  };

  // Summary stats
  const totalPortfolios = portfolios.length;
  const totalHoldings = portfolios.reduce((s, p) => s + p.holdings.length, 0);
  const totalCost = portfolios.reduce((s, p) => s + selectPortfolioCost(p), 0);

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-2xl mx-auto px-6 py-8 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-surface-50">Portfolio Tracker</h1>
            <p className="text-surface-500 text-sm mt-1">
              Manage holdings, track returns, and analyze allocations
            </p>
          </div>

          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={openCreateDialog}
                className="bg-accent-600 hover:bg-accent-700 text-white gap-2 shrink-0"
              >
                <Plus className="h-4 w-4" />
                New Portfolio
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-surface-900 border-surface-700 text-surface-100">
              <DialogHeader>
                <DialogTitle>Create Portfolio</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-xs text-surface-400 mb-2 block">Portfolio Name</label>
                  <Input
                    placeholder="e.g. Growth Portfolio, Dividend Income..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                    className="bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-xs text-surface-400 mb-2 block">Benchmark (optional)</label>
                  <Select value={newBenchmark} onValueChange={setNewBenchmark}>
                    <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface-800 border-surface-700">
                      {BENCHMARKS.map((b) => (
                        <SelectItem key={b} value={b} className="text-surface-200 focus:bg-surface-700">
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-surface-600 mt-1.5">
                    Used for performance comparison on the portfolio detail page.
                  </p>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setCreateDialogOpen(false)}
                    className="border-surface-700 text-surface-400 hover:text-surface-100"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreate}
                    disabled={!newName.trim()}
                    className="bg-accent-600 hover:bg-accent-700 text-white"
                  >
                    Create Portfolio
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Summary Cards */}
        {portfolios.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="bg-surface-900 border-surface-800">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-accent-600/15 flex items-center justify-center">
                    <Briefcase className="h-4.5 w-4.5 text-accent-400" />
                  </div>
                  <div>
                    <p className="text-xs text-surface-500">Portfolios</p>
                    <p className="text-2xl font-bold text-surface-100">{totalPortfolios}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-surface-900 border-surface-800">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <BarChart3 className="h-4.5 w-4.5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-xs text-surface-500">Total Holdings</p>
                    <p className="text-2xl font-bold text-surface-100">{totalHoldings}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-surface-900 border-surface-800">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <TrendingUp className="h-4.5 w-4.5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-xs text-surface-500">Total Cost Basis</p>
                    <p className="text-2xl font-bold text-surface-100 font-mono">
                      {totalCost > 0 ? formatCurrency(totalCost) : "—"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Portfolios Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {portfolios.length === 0 ? (
            <EmptyPortfolios onCreate={openCreateDialog} />
          ) : (
            portfolios.map((portfolio) => (
              <PortfolioCard
                key={portfolio.id}
                id={portfolio.id}
                name={portfolio.name}
                benchmark={portfolio.benchmark}
                holdingsCount={portfolio.holdings.length}
                totalCost={selectPortfolioCost(portfolio)}
                createdAt={portfolio.createdAt}
                onDelete={deletePortfolio}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
