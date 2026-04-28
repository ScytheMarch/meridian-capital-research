"use client";

import * as React from "react";
import { Receipt, AlertTriangle, ArrowUpDown, ArrowUp, ArrowDown, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataSourceBadge } from "@/components/ui/data-source-badge";
import { BondWorkflowStrip } from "@/components/dashboard/bond-workflow-strip";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { useTreasuryBills } from "@/lib/hooks/use-treasury-data";
import { cn } from "@/lib/utils";
import type { TreasurySecurity } from "@/lib/providers/treasury/types";

// ── Sorting ──────────────────────────────────────────────────────────────────

type SortField = "daysToMaturity" | "eodPrice" | "bankDiscountYield" | "bondEquivalentYield" | "moneyMarketYield";
type SortDir = "asc" | "desc";

function useSortedBills(bills: TreasurySecurity[]) {
  const [sortField, setSortField] = React.useState<SortField>("daysToMaturity");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  const sorted = React.useMemo(() => {
    return [...bills].sort((a, b) => {
      const av = a[sortField] ?? 0;
      const bv = b[sortField] ?? 0;
      return sortDir === "asc" ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
  }, [bills, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (field === sortField) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  return { sorted, sortField, sortDir, toggleSort };
}

// ── Sort Header ──────────────────────────────────────────────────────────────

function SortHeader({
  label,
  field,
  currentField,
  currentDir,
  onToggle,
}: {
  label: string;
  field: SortField;
  currentField: SortField;
  currentDir: SortDir;
  onToggle: (f: SortField) => void;
}) {
  const isActive = field === currentField;
  const Icon = isActive ? (currentDir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;

  return (
    <button
      onClick={() => onToggle(field)}
      className={cn(
        "flex items-center gap-1 text-xs font-medium transition-colors",
        isActive ? "text-brand-400" : "text-surface-500 hover:text-surface-300"
      )}
    >
      {label}
      <Icon className="h-3 w-3" />
    </button>
  );
}

// ── Format helpers ───────────────────────────────────────────────────────────

function fmtYield(v: number | null): string {
  if (v === null) return "—";
  return (v * 100).toFixed(3) + "%";
}

function fmtPrice(v: number | null): string {
  if (v === null) return "—";
  return v.toFixed(4);
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function TBillAnalyticsPage() {
  const { data: envelope, isLoading, error } = useTreasuryBills();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-surface-100">T-Bill Analytics</h1>
          <p className="text-sm text-surface-500 mt-1">Loading bill data...</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4 h-20 animate-pulse bg-surface-800/50" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error || !envelope) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-display font-bold text-surface-100">T-Bill Analytics</h1>
        <Card>
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-3" />
            <p className="text-surface-300">Failed to load Treasury bill data</p>
            <p className="text-xs text-surface-600 mt-1">
              {error instanceof Error ? error.message : "Treasury Fiscal Data API is unavailable — please retry in a moment"}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data: bills, source, status } = envelope;

  return <BillsContent bills={bills} source={source} status={status} />;
}

function BillsContent({
  bills,
  source,
  status,
}: {
  bills: TreasurySecurity[];
  source: any;
  status: any;
}) {
  const { sorted, sortField, sortDir, toggleSort } = useSortedBills(bills);

  // Summary stats
  const billCount = bills.length;
  const billsWithBEY = bills.filter((b) => b.bondEquivalentYield !== null);
  const avgBEY =
    billsWithBEY.length > 0
      ? billsWithBEY.reduce((sum, b) => sum + (b.bondEquivalentYield ?? 0), 0) / billsWithBEY.length
      : null;
  const shortestMaturity = bills.length > 0 ? Math.min(...bills.map((b) => b.daysToMaturity)) : null;
  const longestMaturity = bills.length > 0 ? Math.max(...bills.map((b) => b.daysToMaturity)) : null;

  const hasBills = bills.length > 0;

  return (
    <div className="space-y-6">
      <BondWorkflowStrip />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 border border-amber-500/20">
            <Receipt size={18} className="text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-surface-100">
              T-Bill Analytics
            </h1>
            <p className="text-sm text-surface-500">
              Bank Discount, Bond Equivalent & Money Market Yields
            </p>
          </div>
        </div>
        <DataSourceBadge source={source} status={status} variant="inline" />
      </div>

      <ConceptCard
        what="T-Bills are short-term U.S. government debt (1y or less) sold at a discount and paying face at maturity — no coupons. Three different yield conventions describe the same security."
        why="Money-market funds, banks, and corporate treasuries hold trillions in T-Bills. Knowing the difference between Bank Discount Yield (the quote convention), BEY (apples-to-apples vs. coupon bonds), and Money Market Yield (used in repo) is what keeps you from comparing apples to oranges."
        howToRead={
          <>
            Each row is one outstanding bill. The three yield columns show how the same price translates
            differently depending on the convention. BEY is the only one directly comparable to a Treasury
            note's YTM.
          </>
        }
        learnMoreSlug="t-bill"
        defaultOpen={false}
      />

      {/* Data freshness banner */}
      {!status.isCurrentDay && status.state !== "DEMO_FALLBACK" && (
        <div className="flex items-center gap-2.5 rounded-lg px-4 py-3 bg-amber-500/10 border border-amber-500/20">
          <Info className="h-4 w-4 text-amber-400 shrink-0" />
          <p className="text-sm text-amber-300">
            Today&apos;s data is not yet available. Showing historical data from{" "}
            <span className="font-semibold">{status.asOfDate}</span>.
          </p>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-surface-500 font-medium">Outstanding Bills</span>
            <p className="text-2xl font-mono font-bold text-surface-100 mt-1">
              {billCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-surface-500 font-medium">Avg BEY</span>
            <p className="text-2xl font-mono font-bold text-surface-100 mt-1">
              {avgBEY !== null ? (avgBEY * 100).toFixed(3) + "%" : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-surface-500 font-medium">Shortest Maturity</span>
            <p className="text-2xl font-mono font-bold text-surface-100 mt-1">
              {shortestMaturity !== null ? `${shortestMaturity}d` : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-surface-500 font-medium">Longest Maturity</span>
            <p className="text-2xl font-mono font-bold text-surface-100 mt-1">
              {longestMaturity !== null ? `${longestMaturity}d` : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Convention Legend */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="font-semibold text-surface-300">BDY</span>
              <span className="text-surface-500"> — Bank Discount Yield: </span>
              <span className="text-surface-400 font-mono">[(F-P)/F] × (360/t)</span>
            </div>
            <div>
              <span className="font-semibold text-surface-300">BEY</span>
              <span className="text-surface-500"> — Bond Equivalent Yield: </span>
              <span className="text-surface-400 font-mono">[(F-P)/P] × (365/t)</span>
            </div>
            <div>
              <span className="font-semibold text-surface-300">MMY</span>
              <span className="text-surface-500"> — Money Market Yield: </span>
              <span className="text-surface-400 font-mono">[(F-P)/P] × (360/t)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bills Table */}
      {hasBills ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Treasury Bills</CardTitle>
            <CardDescription>{billCount} outstanding bills</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-800">
                    <th className="text-left py-2 px-3 text-xs font-medium text-surface-500">CUSIP</th>
                    <th className="text-left py-2 px-3 text-xs font-medium text-surface-500">Maturity</th>
                    <th className="text-right py-2 px-3">
                      <SortHeader label="Days" field="daysToMaturity" currentField={sortField} currentDir={sortDir} onToggle={toggleSort} />
                    </th>
                    <th className="text-left py-2 px-3 text-xs font-medium text-surface-500">Bucket</th>
                    <th className="text-right py-2 px-3">
                      <SortHeader label="Price" field="eodPrice" currentField={sortField} currentDir={sortDir} onToggle={toggleSort} />
                    </th>
                    <th className="text-right py-2 px-3">
                      <SortHeader label="BDY" field="bankDiscountYield" currentField={sortField} currentDir={sortDir} onToggle={toggleSort} />
                    </th>
                    <th className="text-right py-2 px-3">
                      <SortHeader label="BEY" field="bondEquivalentYield" currentField={sortField} currentDir={sortDir} onToggle={toggleSort} />
                    </th>
                    <th className="text-right py-2 px-3">
                      <SortHeader label="MMY" field="moneyMarketYield" currentField={sortField} currentDir={sortDir} onToggle={toggleSort} />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((bill) => (
                    <tr key={bill.cusip} className="border-b border-surface-800/50 hover:bg-white/[0.02]">
                      <td className="py-2 px-3 font-mono text-xs text-surface-300">{bill.cusip}</td>
                      <td className="py-2 px-3 text-surface-400 text-xs">{bill.maturityDate}</td>
                      <td className="py-2 px-3 text-right font-mono text-surface-200">{bill.daysToMaturity}</td>
                      <td className="py-2 px-3">
                        <Badge variant="outline" className="text-2xs text-surface-400 border-surface-700">
                          {bill.maturityBucket ?? "—"}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-surface-200">{fmtPrice(bill.eodPrice)}</td>
                      <td className="py-2 px-3 text-right font-mono text-amber-400">{fmtYield(bill.bankDiscountYield)}</td>
                      <td className="py-2 px-3 text-right font-mono text-brand-400">{fmtYield(bill.bondEquivalentYield)}</td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-400">{fmtYield(bill.moneyMarketYield)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-surface-400">No bill data available</p>
            <p className="text-xs text-surface-600 mt-1">
              Fiscal Data API returned no outstanding bills — check network / retry
            </p>
          </CardContent>
        </Card>
      )}

      {/* Source */}
      <DataSourceBadge source={source} status={status} variant="full" />
    </div>
  );
}
