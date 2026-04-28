"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Edit2,
  Star,
  StarOff,
  TrendingUp,
  TrendingDown,
  Search,
  X,
  ChevronRight,
  Eye,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { useQuote } from "@/lib/hooks/use-market-data";
import {
  useWatchlistStore,
  selectActiveWatchlist,
} from "@/lib/stores/watchlist-store";
import {
  cn,
  formatCurrency,
  formatPercent,
  formatMarketCap,
  formatCompactNumber,
  getChangeColor,
  getChangeBg,
} from "@/lib/utils";
import type { StockQuote } from "@/lib/providers/types";

// ── WatchlistItem component (calls useQuote internally) ───────────────────────

interface WatchlistItemRowProps {
  ticker: string;
  watchlistId: string;
  onRemove: (watchlistId: string, ticker: string) => void;
}

function WatchlistItemRow({ ticker, watchlistId, onRemove }: WatchlistItemRowProps) {
  const router = useRouter();
  const {
    data: quote,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuote(ticker);

  if (isLoading) {
    return (
      <tr className="border-b border-surface-800/60">
        <td className="py-3 px-4">
          <Skeleton className="h-4 w-16 bg-surface-800" />
        </td>
        <td className="py-3 px-4 hidden md:table-cell">
          <Skeleton className="h-4 w-32 bg-surface-800" />
        </td>
        <td className="py-3 px-4">
          <Skeleton className="h-4 w-20 bg-surface-800" />
        </td>
        <td className="py-3 px-4 hidden sm:table-cell">
          <Skeleton className="h-4 w-24 bg-surface-800" />
        </td>
        <td className="py-3 px-4 hidden lg:table-cell">
          <Skeleton className="h-4 w-20 bg-surface-800" />
        </td>
        <td className="py-3 px-4 hidden xl:table-cell">
          <Skeleton className="h-4 w-20 bg-surface-800" />
        </td>
        <td className="py-3 px-4 hidden xl:table-cell">
          <Skeleton className="h-4 w-20 bg-surface-800" />
        </td>
        <td className="py-3 px-4 hidden lg:table-cell">
          <Skeleton className="h-4 w-20 bg-surface-800" />
        </td>
        <td className="py-3 px-4">
          <Skeleton className="h-8 w-8 bg-surface-800 rounded" />
        </td>
      </tr>
    );
  }

  if (isError || error || !quote) {
    return (
      <tr className="border-b border-surface-800/60">
        <td className="py-3 px-4">
          <span className="font-mono font-bold text-sm text-surface-200">{ticker}</span>
        </td>
        <td colSpan={7} className="py-3 px-4">
          <DataUnavailable
            variant="inline"
            message="Live quote unavailable"
            onRetry={refetch}
            isRetrying={isFetching}
          />
        </td>
        <td className="py-3 px-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemove(watchlistId, ticker)}
            className="h-8 w-8 p-0 text-surface-500 hover:text-red-400 hover:bg-red-500/10"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </td>
      </tr>
    );
  }

  const isUp = quote.changePercent >= 0;

  return (
    <tr
      className="border-b border-surface-800/60 hover:bg-surface-800/40 cursor-pointer transition-colors group"
      onClick={() => router.push(`/dashboard/stocks/${ticker}`)}
    >
      {/* Symbol */}
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-sm text-surface-50">{ticker}</span>
          <ChevronRight className="h-3 w-3 text-surface-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </td>

      {/* Name */}
      <td className="py-3 px-4 hidden md:table-cell">
        <span className="text-sm text-surface-300 truncate max-w-[160px] block">{quote.name}</span>
      </td>

      {/* Price */}
      <td className="py-3 px-4">
        <span className="font-mono text-sm font-semibold text-surface-100">
          {formatCurrency(quote.price)}
        </span>
      </td>

      {/* Change */}
      <td className="py-3 px-4 hidden sm:table-cell">
        <div className={cn("flex items-center gap-1 text-sm font-medium", getChangeColor(quote.changePercent))}>
          {isUp ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          <span className="font-mono">{formatPercent(quote.changePercent)}</span>
        </div>
      </td>

      {/* Day High */}
      <td className="py-3 px-4 hidden lg:table-cell">
        <span className="font-mono text-sm text-emerald-400">{formatCurrency(quote.dayHigh)}</span>
      </td>

      {/* Day Low */}
      <td className="py-3 px-4 hidden xl:table-cell">
        <span className="font-mono text-sm text-red-400">{formatCurrency(quote.dayLow)}</span>
      </td>

      {/* Volume */}
      <td className="py-3 px-4 hidden xl:table-cell">
        <span className="font-mono text-sm text-surface-300">{formatCompactNumber(quote.volume)}</span>
      </td>

      {/* Market Cap */}
      <td className="py-3 px-4 hidden lg:table-cell">
        <span className="font-mono text-sm text-surface-300">{formatMarketCap(quote.marketCap)}</span>
      </td>

      {/* Actions */}
      <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRemove(watchlistId, ticker)}
          className="h-8 w-8 p-0 text-surface-500 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </td>
    </tr>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────

function EmptyWatchlist({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-surface-800 flex items-center justify-center mb-4">
        <Eye className="h-8 w-8 text-surface-600" />
      </div>
      <h3 className="text-lg font-semibold text-surface-200 mb-2">Watchlist is empty</h3>
      <p className="text-surface-500 text-sm mb-6 max-w-xs">
        Add ticker symbols to monitor prices, performance, and key metrics.
      </p>
      <Button onClick={onAdd} size="sm" className="bg-accent-600 hover:bg-accent-700 text-white gap-2">
        <Plus className="h-4 w-4" />
        Add Ticker
      </Button>
    </div>
  );
}

function NoWatchlists({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-surface-800 flex items-center justify-center mb-4">
        <Star className="h-8 w-8 text-surface-600" />
      </div>
      <h3 className="text-lg font-semibold text-surface-200 mb-2">No watchlists yet</h3>
      <p className="text-surface-500 text-sm mb-6 max-w-xs">
        Create a watchlist to track your favorite stocks and monitor market movements.
      </p>
      <Button onClick={onCreate} size="sm" className="bg-accent-600 hover:bg-accent-700 text-white gap-2">
        <Plus className="h-4 w-4" />
        Create Watchlist
      </Button>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function WatchlistsPage() {
  const {
    watchlists,
    activeWatchlistId,
    createWatchlist,
    deleteWatchlist,
    renameWatchlist,
    setActiveWatchlist,
    addTicker,
    removeTicker,
  } = useWatchlistStore();

  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [newWatchlistName, setNewWatchlistName] = React.useState("");
  const [renameName, setRenameName] = React.useState("");
  const [newTicker, setNewTicker] = React.useState("");
  const [addError, setAddError] = React.useState("");
  const addInputRef = React.useRef<HTMLInputElement>(null);

  const activeWatchlist = watchlists.find((w) => w.id === activeWatchlistId) ?? watchlists[0];

  const handleCreateWatchlist = () => {
    if (!newWatchlistName.trim()) return;
    createWatchlist(newWatchlistName.trim());
    setNewWatchlistName("");
    setCreateDialogOpen(false);
  };

  const handleRenameWatchlist = () => {
    if (!activeWatchlist || !renameName.trim()) return;
    renameWatchlist(activeWatchlist.id, renameName.trim());
    setRenameName("");
    setRenameDialogOpen(false);
  };

  const handleDeleteWatchlist = () => {
    if (!activeWatchlist) return;
    deleteWatchlist(activeWatchlist.id);
    setDeleteDialogOpen(false);
  };

  const handleAddTicker = () => {
    const sym = newTicker.trim().toUpperCase();
    if (!sym) return;
    if (!activeWatchlist) return;

    if (activeWatchlist.tickers.includes(sym)) {
      setAddError(`${sym} is already in this watchlist`);
      return;
    }
    addTicker(activeWatchlist.id, sym);
    setNewTicker("");
    setAddError("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleAddTicker();
    }
  };

  const openCreateDialog = () => {
    setNewWatchlistName("");
    setCreateDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-2xl mx-auto px-6 py-8 space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-surface-50">Watchlists</h1>
            <p className="text-surface-500 text-sm mt-1">
              Monitor your favorite stocks and track market movements
            </p>
          </div>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={openCreateDialog}
                className="bg-accent-600 hover:bg-accent-700 text-white gap-2"
              >
                <Plus className="h-4 w-4" />
                New Watchlist
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-surface-900 border-surface-700 text-surface-100">
              <DialogHeader>
                <DialogTitle>Create Watchlist</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-xs text-surface-400 mb-2 block">Watchlist Name</label>
                  <Input
                    placeholder="e.g. Tech Leaders, Dividend Growth..."
                    value={newWatchlistName}
                    onChange={(e) => setNewWatchlistName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCreateWatchlist()}
                    className="bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600"
                    autoFocus
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setCreateDialogOpen(false)}
                    className="border-surface-700 text-surface-400 hover:text-surface-100"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreateWatchlist}
                    disabled={!newWatchlistName.trim()}
                    className="bg-accent-600 hover:bg-accent-700 text-white"
                  >
                    Create
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {watchlists.length === 0 ? (
          <Card className="bg-surface-900 border-surface-800">
            <CardContent className="p-0">
              <NoWatchlists onCreate={openCreateDialog} />
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Watchlist Selector + Actions */}
            <Card className="bg-surface-900 border-surface-800">
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[200px] max-w-xs">
                    <Select
                      value={activeWatchlist?.id ?? ""}
                      onValueChange={(id) => setActiveWatchlist(id)}
                    >
                      <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-9">
                        <SelectValue placeholder="Select watchlist" />
                      </SelectTrigger>
                      <SelectContent className="bg-surface-800 border-surface-700">
                        {watchlists.map((wl) => (
                          <SelectItem
                            key={wl.id}
                            value={wl.id}
                            className="text-surface-200 focus:bg-surface-700"
                          >
                            {wl.name}
                            <span className="ml-2 text-surface-500 text-xs">({wl.tickers.length})</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Rename */}
                    <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => { setRenameName(activeWatchlist?.name ?? ""); setRenameDialogOpen(true); }}
                          className="border-surface-700 text-surface-400 hover:text-surface-100 h-9"
                        >
                          <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                          Rename
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-surface-900 border-surface-700 text-surface-100">
                        <DialogHeader>
                          <DialogTitle>Rename Watchlist</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 pt-2">
                          <Input
                            value={renameName}
                            onChange={(e) => setRenameName(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleRenameWatchlist()}
                            className="bg-surface-800 border-surface-700 text-surface-100"
                            autoFocus
                          />
                          <div className="flex gap-2 justify-end">
                            <Button variant="outline" onClick={() => setRenameDialogOpen(false)} className="border-surface-700 text-surface-400 hover:text-surface-100">Cancel</Button>
                            <Button onClick={handleRenameWatchlist} disabled={!renameName.trim()} className="bg-accent-600 hover:bg-accent-700 text-white">Save</Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>

                    {/* Delete */}
                    <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-surface-700 text-surface-400 hover:text-red-400 hover:border-red-500/50 h-9"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                          Delete
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-surface-900 border-surface-700 text-surface-100">
                        <DialogHeader>
                          <DialogTitle>Delete Watchlist</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 pt-2">
                          <p className="text-surface-300 text-sm">
                            Are you sure you want to delete <strong className="text-surface-100">{activeWatchlist?.name}</strong>? This action cannot be undone.
                          </p>
                          <div className="flex gap-2 justify-end">
                            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} className="border-surface-700 text-surface-400 hover:text-surface-100">Cancel</Button>
                            <Button onClick={handleDeleteWatchlist} className="bg-red-600 hover:bg-red-700 text-white">Delete</Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>

                  <Separator orientation="vertical" className="h-6 bg-surface-700 hidden sm:block" />

                  {/* Add ticker inline */}
                  <div className="flex items-center gap-2 ml-auto">
                    <div className="relative">
                      <Input
                        ref={addInputRef}
                        placeholder="Add ticker... (e.g. AAPL)"
                        value={newTicker}
                        onChange={(e) => { setNewTicker(e.target.value.toUpperCase()); setAddError(""); }}
                        onKeyDown={handleKeyDown}
                        className={cn(
                          "bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600 h-9 w-48 font-mono uppercase",
                          addError && "border-red-500/70"
                        )}
                      />
                      {addError && (
                        <span className="absolute -bottom-5 left-0 text-xs text-red-400 whitespace-nowrap">{addError}</span>
                      )}
                    </div>
                    <Button
                      onClick={handleAddTicker}
                      disabled={!newTicker.trim() || !activeWatchlist}
                      size="sm"
                      className="bg-accent-600 hover:bg-accent-700 text-white h-9 gap-1.5"
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Watchlist Table */}
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="pb-0">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold text-surface-100 flex items-center gap-2">
                    <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                    {activeWatchlist?.name}
                    <Badge variant="outline" className="text-xs text-surface-400 border-surface-700 ml-1">
                      {activeWatchlist?.tickers.length ?? 0} stocks
                    </Badge>
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-0 mt-4">
                {!activeWatchlist || activeWatchlist.tickers.length === 0 ? (
                  <EmptyWatchlist onAdd={() => addInputRef.current?.focus()} />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-surface-800">
                          <th className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide">Symbol</th>
                          <th className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden md:table-cell">Name</th>
                          <th className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide">Price</th>
                          <th className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden sm:table-cell">Change %</th>
                          <th className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden lg:table-cell">Day High</th>
                          <th className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden xl:table-cell">Day Low</th>
                          <th className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden xl:table-cell">Volume</th>
                          <th className="py-3 px-4 text-xs font-semibold text-surface-500 uppercase tracking-wide hidden lg:table-cell">Mkt Cap</th>
                          <th className="py-3 px-4 w-12"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeWatchlist.tickers.map((ticker) => (
                          <WatchlistItemRow
                            key={ticker}
                            ticker={ticker}
                            watchlistId={activeWatchlist.id}
                            onRemove={removeTicker}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
