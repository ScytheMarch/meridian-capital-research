"use client";

import * as React from "react";
import {
  Calculator,
  ChevronDown,
  Info,
  Search,
  CheckCircle2,
  XCircle,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  Legend,
} from "recharts";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { DataUnavailable } from "@/components/ui/data-unavailable";
import { useOptionsChain, useQuote, useHistoricalPrices } from "@/lib/hooks/use-market-data";
import { useTreasuryYieldCurve } from "@/lib/hooks/use-treasury-data";
import { ConceptCard } from "@/components/dashboard/concept-card";
import { InfoTip } from "@/components/ui/info-tip";
import {
  blackScholes,
  callPrice,
  putPrice,
  putCallParityCheck,
} from "@/lib/finance/black-scholes";
import { cn, formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { OptionsContract } from "@/lib/providers/types";
import type { OptionType } from "@/lib/finance";

// ─── Greek tooltip descriptions ──────────────────────────────────────────────

const GREEK_INFO: Record<string, string> = {
  Delta: "Rate of change of option price per $1 move in the underlying",
  Gamma: "Rate of change of delta per $1 move in the underlying",
  Theta: "Option value decay per calendar day (time decay)",
  Vega: "Sensitivity to a 1% change in implied volatility",
  Rho: "Sensitivity to a 1% change in risk-free interest rate",
  Lambda: "Percentage change in option price per 1% change in underlying (leverage)",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtVol(v: number) {
  return `${(v * 100).toFixed(1)}%`;
}
function fmtK(v: number) {
  return `${(v / 1000).toFixed(0)}K`;
}

// ─── Options Chain Components ─────────────────────────────────────────────────

interface ContractRowProps {
  contract: OptionsContract;
  underlyingPrice: number;
  side: "call" | "put";
}

function ContractRow({ contract, underlyingPrice, side }: ContractRowProps) {
  const isATM =
    Math.abs(contract.strike - underlyingPrice) / underlyingPrice < 0.005;
  const isITM = contract.inTheMoney;

  return (
    <tr
      className={cn(
        "border-b border-surface-800/50 hover:bg-surface-800/30 transition-colors text-xs",
        isATM && "bg-accent-500/8 border-accent-500/20",
        isITM && !isATM && "bg-surface-800/20"
      )}
    >
      <td
        className={cn(
          "py-2 px-2 font-mono font-semibold",
          isATM ? "text-accent-300" : "text-surface-200"
        )}
      >
        {formatCurrency(contract.strike, 0)}
        {isATM && (
          <span className="ml-1 text-[9px] text-accent-400 font-normal">ATM</span>
        )}
      </td>
      <td className="py-2 px-2 font-mono text-surface-300">
        {formatCurrency(contract.bid)}
      </td>
      <td className="py-2 px-2 font-mono text-surface-300">
        {formatCurrency(contract.ask)}
      </td>
      <td className="py-2 px-2 font-mono text-surface-100">
        {formatCurrency(contract.last)}
      </td>
      <td className="py-2 px-2 font-mono text-surface-400">
        {contract.volume > 0 ? fmtK(contract.volume) : "—"}
      </td>
      <td className="py-2 px-2 font-mono text-surface-400">
        {contract.openInterest > 0 ? fmtK(contract.openInterest) : "—"}
      </td>
      <td className="py-2 px-2 font-mono text-surface-300">
        {fmtVol(contract.impliedVolatility)}
      </td>
      <td
        className={cn(
          "py-2 px-2 font-mono",
          side === "call" ? "text-emerald-400" : "text-red-400"
        )}
      >
        {formatNumber(contract.delta, 3)}
      </td>
      <td className="py-2 px-2 font-mono text-surface-400">
        {formatNumber(contract.gamma, 4)}
      </td>
      <td className="py-2 px-2 font-mono text-amber-400">
        {formatNumber(contract.theta, 4)}
      </td>
      <td className="py-2 px-2 font-mono text-sky-400">
        {formatNumber(contract.vega, 4)}
      </td>
      <td className="py-2 px-2">
        {isITM ? (
          <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[9px] px-1 py-0">
            ITM
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="text-surface-500 border-surface-700 text-[9px] px-1 py-0"
          >
            OTM
          </Badge>
        )}
      </td>
    </tr>
  );
}

function ChainTableHeader() {
  const cols = [
    "Strike",
    "Bid",
    "Ask",
    "Last",
    "Vol",
    "OI",
    "IV%",
    "Delta",
    "Gamma",
    "Theta",
    "Vega",
    "",
  ];
  return (
    <tr className="border-b border-surface-700">
      {cols.map((c) => (
        <th
          key={c}
          className="py-2 px-2 text-[10px] font-semibold text-surface-500 uppercase tracking-wide whitespace-nowrap"
        >
          {c}
        </th>
      ))}
    </tr>
  );
}

interface OptionsChainTabProps {}

function OptionsChainTab(_: OptionsChainTabProps) {
  // Symbol comes from the page-level context now; the local Search input
  // below is a convenience that mirrors back into context.
  const { symbol: ticker, setSymbol: setTicker } = useSymbol();
  const [inputTicker, setInputTicker] = React.useState(ticker);
  React.useEffect(() => setInputTicker(ticker), [ticker]);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useOptionsChain(ticker);
  const [selectedExp, setSelectedExp] = React.useState<string>("");

  React.useEffect(() => {
    // Reset expiration when symbol changes.
    setSelectedExp("");
  }, [ticker]);

  React.useEffect(() => {
    if (data?.expirations?.length && !selectedExp) {
      setSelectedExp(data.expirations[0]);
    }
  }, [data, selectedExp]);

  const calls = React.useMemo(() => {
    if (!data || !selectedExp) return [];
    return data.calls
      .filter((c) => c.expiration === selectedExp)
      .sort((a, b) => a.strike - b.strike);
  }, [data, selectedExp]);

  const puts = React.useMemo(() => {
    if (!data || !selectedExp) return [];
    return data.puts
      .filter((c) => c.expiration === selectedExp)
      .sort((a, b) => a.strike - b.strike);
  }, [data, selectedExp]);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card className="bg-surface-900 border-surface-800">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Input
                value={inputTicker}
                onChange={(e) => setInputTicker(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setTicker(inputTicker.trim().toUpperCase());
                  }
                }}
                placeholder="Ticker"
                className="bg-surface-800 border-surface-700 text-surface-100 font-mono uppercase h-9 w-28"
              />
              <Button
                onClick={() => setTicker(inputTicker.trim().toUpperCase())}
                size="sm"
                className="bg-accent-600 hover:bg-accent-700 text-white h-9 gap-1.5"
              >
                <Search className="h-3.5 w-3.5" />
                Load
              </Button>
            </div>

            {data && (
              <>
                <Separator orientation="vertical" className="h-6 bg-surface-700" />
                <div className="flex items-center gap-2">
                  <span className="text-xs text-surface-500">Expiration:</span>
                  <Select value={selectedExp} onValueChange={setSelectedExp}>
                    <SelectTrigger className="bg-surface-800 border-surface-700 text-surface-100 h-9 w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface-800 border-surface-700">
                      {data.expirations.map((exp) => (
                        <SelectItem
                          key={exp}
                          value={exp}
                          className="text-surface-200 focus:bg-surface-700"
                        >
                          {exp}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Separator orientation="vertical" className="h-6 bg-surface-700" />
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-surface-500">Underlying:</span>
                  <span className="font-mono font-bold text-surface-100 text-sm">
                    {formatCurrency(data.underlyingPrice)}
                  </span>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {isLoading && (
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-64 bg-surface-800 rounded-xl" />
          <Skeleton className="h-64 bg-surface-800 rounded-xl" />
        </div>
      )}

      {(isError || error) && (
        <DataUnavailable
          message={`Options chain for ${ticker} is temporarily unavailable`}
          detail={error instanceof Error ? error.message : undefined}
          onRetry={refetch}
          isRetrying={isFetching}
        />
      )}

      {data && !isLoading && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Calls */}
          <Card className="bg-surface-900 border-surface-800">
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm font-semibold text-emerald-400 flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Calls
                <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px]">
                  {calls.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <ChainTableHeader />
                  </thead>
                  <tbody>
                    {calls.map((c, i) => (
                      <ContractRow
                        key={i}
                        contract={c}
                        underlyingPrice={data.underlyingPrice}
                        side="call"
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Puts */}
          <Card className="bg-surface-900 border-surface-800">
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm font-semibold text-red-400 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 rotate-180" />
                Puts
                <Badge className="bg-red-500/15 text-red-400 border-red-500/30 text-[10px]">
                  {puts.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <ChainTableHeader />
                  </thead>
                  <tbody>
                    {puts.map((c, i) => (
                      <ContractRow
                        key={i}
                        contract={c}
                        underlyingPrice={data.underlyingPrice}
                        side="put"
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── Black-Scholes Calculator ─────────────────────────────────────────────────

interface BSMInputs {
  type: OptionType;
  S: number;
  K: number;
  days: number;
  r: number;
  sigma: number;
  q: number;
}

interface GreekCardProps {
  label: string;
  value: string;
  color?: string;
}

function GreekCard({ label, value, color }: GreekCardProps) {
  const [showTip, setShowTip] = React.useState(false);
  const desc = GREEK_INFO[label];

  return (
    <div className="relative bg-surface-800/60 rounded-lg p-3 border border-surface-700/50">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-surface-500 font-medium">{label}</span>
        {desc && (
          <button
            onMouseEnter={() => setShowTip(true)}
            onMouseLeave={() => setShowTip(false)}
            className="text-surface-600 hover:text-surface-400 transition-colors"
          >
            <Info className="h-3 w-3" />
          </button>
        )}
      </div>
      <span className={cn("font-mono text-base font-bold", color ?? "text-surface-100")}>
        {value}
      </span>
      {showTip && desc && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-20 w-52 text-xs text-surface-200 bg-surface-800 border border-surface-600 rounded-lg px-3 py-2 shadow-xl pointer-events-none">
          {desc}
        </div>
      )}
    </div>
  );
}

function BlackScholesCalculatorTab() {
  const { symbol } = useSymbol();

  // Live data sources for the Auto-fill button.
  const quote = useQuote(symbol);
  const history = useHistoricalPrices(symbol, 30);
  const treasuryCurve = useTreasuryYieldCurve();

  const [inputs, setInputs] = React.useState<BSMInputs>({
    type: "call",
    S: 185,
    K: 190,
    days: 30,
    r: 5,
    sigma: 25,
    q: 0.5,
  });

  /**
   * Auto-fill from live data: pull the underlying's price into S, the 3M
   * Treasury into r, and 30-day historical realized vol into σ. Strike
   * defaults to the closest round number to S.
   */
  const handleAutoFill = () => {
    const spot = quote.data?.price;
    const points = treasuryCurve.data?.data?.points;
    const threeMo = points?.find((p) => p.label === "3M")?.yield;
    // 30-day annualized volatility from log returns.
    const closes = history.data?.map((d) => d.close).filter(Boolean) ?? [];
    let sigmaPct = inputs.sigma;
    if (closes.length > 5) {
      const rets: number[] = [];
      for (let i = 1; i < closes.length; i++) {
        rets.push(Math.log(closes[i] / closes[i - 1]));
      }
      const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
      const variance =
        rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length - 1);
      const annualizedSigma = Math.sqrt(variance) * Math.sqrt(252);
      if (Number.isFinite(annualizedSigma) && annualizedSigma > 0) {
        sigmaPct = parseFloat((annualizedSigma * 100).toFixed(2));
      }
    }

    setInputs((prev) => ({
      ...prev,
      S: spot ? parseFloat(spot.toFixed(2)) : prev.S,
      // Default strike to nearest 5 around spot for a sensible OTM/ATM example.
      K: spot ? Math.round(spot / 5) * 5 : prev.K,
      r: threeMo !== undefined ? parseFloat((threeMo * 100).toFixed(2)) : prev.r,
      sigma: sigmaPct,
    }));
  };

  const [result, setResult] = React.useState<ReturnType<typeof blackScholes> | null>(null);
  const [parityResult, setParityResult] = React.useState<ReturnType<typeof putCallParityCheck> | null>(null);
  const [calculated, setCalculated] = React.useState(false);

  const T = inputs.days / 365;
  const rDecimal = inputs.r / 100;
  const sigmaDecimal = inputs.sigma / 100;
  const qDecimal = inputs.q / 100;

  const handleCalculate = () => {
    try {
      const res = blackScholes({
        S: inputs.S,
        K: inputs.K,
        T,
        r: rDecimal,
        sigma: sigmaDecimal,
        q: qDecimal,
        type: inputs.type,
      });
      const cp = callPrice(inputs.S, inputs.K, T, rDecimal, sigmaDecimal, qDecimal);
      const pp = putPrice(inputs.S, inputs.K, T, rDecimal, sigmaDecimal, qDecimal);
      const parity = putCallParityCheck(cp, pp, inputs.S, inputs.K, T, rDecimal, qDecimal);
      setResult(res);
      setParityResult(parity);
      setCalculated(true);
    } catch {
      // invalid inputs
    }
  };

  // Auto-calculate on mount
  React.useEffect(() => {
    handleCalculate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Payoff diagram data
  const payoffData = React.useMemo(() => {
    if (!result) return [];
    const premium = result.price;
    const range = inputs.K * 0.3;
    const steps = 80;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const S = inputs.K - range + (i * range * 2) / steps;
      const payoff =
        inputs.type === "call"
          ? Math.max(0, S - inputs.K) - premium
          : Math.max(0, inputs.K - S) - premium;
      return { S: parseFloat(S.toFixed(2)), payoff: parseFloat(payoff.toFixed(4)) };
    });
  }, [result, inputs.K, inputs.type]);

  const breakEven =
    inputs.type === "call"
      ? inputs.K + (result?.price ?? 0)
      : inputs.K - (result?.price ?? 0);

  // Sensitivity: price vs underlying
  const priceVsUnderlyingData = React.useMemo(() => {
    const range = inputs.K * 0.3;
    const steps = 60;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const S = inputs.K - range + (i * range * 2) / steps;
      try {
        const res = blackScholes({
          S,
          K: inputs.K,
          T,
          r: rDecimal,
          sigma: sigmaDecimal,
          q: qDecimal,
          type: inputs.type,
        });
        return { S: parseFloat(S.toFixed(2)), price: parseFloat(res.price.toFixed(4)) };
      } catch {
        return { S: parseFloat(S.toFixed(2)), price: 0 };
      }
    });
  }, [inputs.K, inputs.type, T, rDecimal, sigmaDecimal, qDecimal]);

  // Delta vs underlying
  const deltaVsUnderlyingData = React.useMemo(() => {
    const range = inputs.K * 0.3;
    const steps = 60;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const S = inputs.K - range + (i * range * 2) / steps;
      try {
        const res = blackScholes({
          S,
          K: inputs.K,
          T,
          r: rDecimal,
          sigma: sigmaDecimal,
          q: qDecimal,
          type: inputs.type,
        });
        return {
          S: parseFloat(S.toFixed(2)),
          delta: parseFloat(res.delta.toFixed(4)),
        };
      } catch {
        return { S: parseFloat(S.toFixed(2)), delta: 0 };
      }
    });
  }, [inputs.K, inputs.type, T, rDecimal, sigmaDecimal, qDecimal]);

  const setField = (field: keyof BSMInputs, value: string | number) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const inputClass =
    "bg-surface-800 border-surface-700 text-surface-100 placeholder:text-surface-600 h-9 font-mono";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Inputs */}
        <Card className="bg-surface-900 border-surface-800 lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-surface-200 flex items-center gap-2">
              <Calculator className="h-4 w-4 text-surface-500" />
              Parameters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Option Type */}
            <div>
              <label className="text-xs text-surface-400 mb-2 block">Option Type</label>
              <div className="flex gap-1 p-0.5 bg-surface-800 border border-surface-700 rounded-lg">
                <button
                  onClick={() => setField("type", "call")}
                  className={cn(
                    "flex-1 py-1.5 text-xs font-semibold rounded-md transition-all",
                    inputs.type === "call"
                      ? "bg-emerald-600 text-white"
                      : "text-surface-400 hover:text-surface-200"
                  )}
                >
                  Call
                </button>
                <button
                  onClick={() => setField("type", "put")}
                  className={cn(
                    "flex-1 py-1.5 text-xs font-semibold rounded-md transition-all",
                    inputs.type === "put"
                      ? "bg-red-600 text-white"
                      : "text-surface-400 hover:text-surface-200"
                  )}
                >
                  Put
                </button>
              </div>
            </div>

            {/* Auto-fill from live data */}
            <Button
              onClick={handleAutoFill}
              variant="outline"
              size="sm"
              className="w-full border-brand-500/30 bg-brand-500/5 text-brand-300 hover:bg-brand-500/15 hover:text-brand-200 gap-2 mb-1"
              disabled={quote.isLoading || history.isLoading}
            >
              <Search className="h-3.5 w-3.5" />
              Auto-fill from {symbol}
            </Button>
            <p className="text-[11px] text-surface-600 leading-relaxed -mt-1 mb-2">
              Pulls live spot, 30-day realized vol, and the 3-month Treasury rate.
              Strike defaults to nearest $5 around spot.
            </p>

            {/* Numeric inputs */}
            {[
              {
                label: "Underlying Price (S)",
                field: "S" as const,
                value: inputs.S,
                slug: "underlying-price",
                tip: "The current market price of the stock the option is on. The 'S' in Black-Scholes — for an Apple option, today's AAPL price.",
              },
              {
                label: "Strike Price (K)",
                field: "K" as const,
                value: inputs.K,
                slug: "strike-price",
                tip: "The price at which the option holder can buy (call) or sell (put) the stock. The 'K' in Black-Scholes.",
              },
              {
                label: "Time to Expiration (days)",
                field: "days" as const,
                value: inputs.days,
                slug: undefined,
                tip: "How many calendar days until the option expires. Black-Scholes wants years, so we convert internally (T = days / 365).",
              },
              {
                label: "Risk-Free Rate (r, %)",
                field: "r" as const,
                value: inputs.r,
                slug: "risk-free-rate",
                tip: "The interest rate on a default-free security with the same horizon as the option — typically the matching-tenor Treasury yield. The 'r' in Black-Scholes.",
              },
              {
                label: "Volatility (σ, %)",
                field: "sigma" as const,
                value: inputs.sigma,
                slug: "volatility",
                tip: "Annualized standard deviation of the underlying's returns. The 'σ' in Black-Scholes — the only input you can't observe directly. Use Auto-fill to pull realized vol, or back it out from market option prices (implied vol).",
              },
              {
                label: "Dividend Yield (q, %)",
                field: "q" as const,
                value: inputs.q,
                slug: "dividend-yield",
                tip: "Annualized dividend yield of the underlying. Reduces a call's value (you don't get the dividends) and raises a put's value.",
              },
            ].map(({ label, field, value, slug, tip }) => (
              <div key={field}>
                <label className="text-xs text-surface-400 mb-1.5 flex items-center gap-1">
                  {label}
                  <InfoTip learnMoreSlug={slug}>{tip}</InfoTip>
                </label>
                <Input
                  type="number"
                  value={value}
                  onChange={(e) => setField(field, parseFloat(e.target.value) || 0)}
                  className={inputClass}
                  step={field === "days" ? 1 : 0.1}
                  min={field === "days" ? 1 : 0}
                />
              </div>
            ))}

            <Button
              onClick={handleCalculate}
              className="w-full bg-accent-600 hover:bg-accent-700 text-white mt-2 gap-2"
            >
              <Calculator className="h-4 w-4" />
              Calculate
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="lg:col-span-2 space-y-4">
          {result && calculated && (
            <>
              {/* Price display */}
              <Card className="bg-surface-900 border-surface-800">
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-surface-500 font-medium mb-1 uppercase tracking-wide">
                        {inputs.type === "call" ? "Call" : "Put"} Option Price
                      </p>
                      <p className="text-4xl font-bold font-mono text-surface-50">
                        {formatCurrency(result.price)}
                      </p>
                      <p className="text-xs text-surface-500 mt-1">
                        d₁ = {formatNumber(result.d1, 4)} · d₂ ={" "}
                        {formatNumber(result.d2, 4)}
                      </p>
                    </div>
                    <Badge
                      className={cn(
                        "text-xs px-2 py-1 mt-1",
                        inputs.type === "call"
                          ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                          : "bg-red-500/15 text-red-400 border-red-500/30"
                      )}
                    >
                      {inputs.type === "call" ? "Call" : "Put"} · BSM
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Greeks */}
              <Card className="bg-surface-900 border-surface-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold text-surface-200">Greeks</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <GreekCard
                      label="Delta"
                      value={formatNumber(result.delta, 4)}
                      color={result.delta >= 0 ? "text-emerald-400" : "text-red-400"}
                    />
                    <GreekCard
                      label="Gamma"
                      value={formatNumber(result.gamma, 5)}
                      color="text-sky-400"
                    />
                    <GreekCard
                      label="Theta"
                      value={formatNumber(result.theta, 4)}
                      color="text-amber-400"
                    />
                    <GreekCard
                      label="Vega"
                      value={formatNumber(result.vega, 4)}
                      color="text-violet-400"
                    />
                    <GreekCard
                      label="Rho"
                      value={formatNumber(result.rho, 4)}
                      color="text-pink-400"
                    />
                    <GreekCard
                      label="Lambda"
                      value={formatNumber(result.lambda, 3)}
                      color="text-orange-400"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Put-Call Parity */}
              {parityResult && (
                <Card className="bg-surface-900 border-surface-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-surface-200 flex items-center gap-2">
                      Put-Call Parity
                      {parityResult.parityHolds ? (
                        <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px] gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Parity Holds
                        </Badge>
                      ) : (
                        <Badge className="bg-red-500/15 text-red-400 border-red-500/30 text-[10px] gap-1">
                          <XCircle className="h-3 w-3" />
                          Parity Violated
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-surface-800/60 rounded-lg p-3 border border-surface-700/50">
                        <p className="text-[10px] text-surface-500 mb-1 uppercase tracking-wide">
                          Call Price
                        </p>
                        <p className="font-mono text-sm font-bold text-emerald-400">
                          {formatCurrency(parityResult.callPrice)}
                        </p>
                      </div>
                      <div className="bg-surface-800/60 rounded-lg p-3 border border-surface-700/50">
                        <p className="text-[10px] text-surface-500 mb-1 uppercase tracking-wide">
                          Put Price
                        </p>
                        <p className="font-mono text-sm font-bold text-red-400">
                          {formatCurrency(parityResult.putPrice)}
                        </p>
                      </div>
                      <div className="bg-surface-800/60 rounded-lg p-3 border border-surface-700/50">
                        <p className="text-[10px] text-surface-500 mb-1 uppercase tracking-wide">
                          Parity Diff
                        </p>
                        <p
                          className={cn(
                            "font-mono text-sm font-bold",
                            Math.abs(parityResult.parityDifference) < 0.001
                              ? "text-surface-400"
                              : "text-red-400"
                          )}
                        >
                          {formatCurrency(parityResult.parityDifference)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      {/* Charts */}
      {result && calculated && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Payoff Diagram */}
          <Card className="bg-surface-900 border-surface-800 lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-surface-200">
                Payoff at Expiration
              </CardTitle>
              <CardDescription className="text-surface-500 text-xs">
                Profit/loss at expiry · Break-even:{" "}
                <span className="text-surface-300 font-mono">
                  {formatCurrency(breakEven)}
                </span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={payoffData}
                    margin={{ top: 4, right: 8, left: -8, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#ffffff08"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="S"
                      tick={{ fill: "#6b7280", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <YAxis
                      tick={{ fill: "#6b7280", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${v.toFixed(2)}`}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "#111827",
                        border: "1px solid #374151",
                        borderRadius: "8px",
                        color: "#f9fafb",
                        fontSize: 11,
                      }}
                      formatter={(v) => [
                        formatCurrency(Number(v)),
                        "P&L",
                      ]}
                      labelFormatter={(l) => `S = $${l}`}
                    />
                    <ReferenceLine y={0} stroke="#374151" strokeWidth={1.5} />
                    <ReferenceLine
                      x={breakEven}
                      stroke="#f59e0b"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                      label={{
                        value: "B/E",
                        fill: "#f59e0b",
                        fontSize: 9,
                        position: "top",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="payoff"
                      stroke={inputs.type === "call" ? "#10b981" : "#ef4444"}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Sensitivity charts stacked */}
          <div className="space-y-4">
            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-xs font-semibold text-surface-300">
                  Price vs. Underlying
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-0">
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={priceVsUnderlyingData}
                      margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#ffffff06"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="S"
                        tick={{ fill: "#6b7280", fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `$${v}`}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        tick={{ fill: "#6b7280", fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `$${v.toFixed(1)}`}
                        width={38}
                      />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "#111827",
                          border: "1px solid #374151",
                          borderRadius: "6px",
                          color: "#f9fafb",
                          fontSize: 10,
                        }}
                        formatter={(v) => [formatCurrency(Number(v)), "Price"]}
                        labelFormatter={(l) => `S = $${l}`}
                      />
                      <ReferenceLine x={inputs.S} stroke="#6366f1" strokeDasharray="3 3" strokeWidth={1} />
                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke="#6366f1"
                        fill="#6366f120"
                        strokeWidth={1.5}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-surface-900 border-surface-800">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-xs font-semibold text-surface-300">
                  Delta vs. Underlying
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-0">
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={deltaVsUnderlyingData}
                      margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#ffffff06"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="S"
                        tick={{ fill: "#6b7280", fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `$${v}`}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        tick={{ fill: "#6b7280", fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => v.toFixed(2)}
                        width={32}
                      />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: "#111827",
                          border: "1px solid #374151",
                          borderRadius: "6px",
                          color: "#f9fafb",
                          fontSize: 10,
                        }}
                        formatter={(v) => [formatNumber(Number(v), 4), "Delta"]}
                        labelFormatter={(l) => `S = $${l}`}
                      />
                      <ReferenceLine x={inputs.S} stroke="#10b981" strokeDasharray="3 3" strokeWidth={1} />
                      <Area
                        type="monotone"
                        dataKey="delta"
                        stroke="#10b981"
                        fill="#10b98115"
                        strokeWidth={1.5}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Strategy Payoff Tab ─────────────────────────────────────────────────────

interface StrategyLeg {
  type: "call" | "put";
  position: "long" | "short";
  strike: number;
  premium: number;
}

interface StrategyPreset {
  name: string;
  description: string;
  legs: (spot: number) => StrategyLeg[];
}

const STRATEGY_PRESETS: StrategyPreset[] = [
  {
    name: "Covered Call",
    description: "Long stock + short call — income strategy, limits upside",
    legs: (S) => [
      { type: "call", position: "short", strike: Math.round(S * 1.05), premium: S * 0.02 },
    ],
  },
  {
    name: "Protective Put",
    description: "Long stock + long put — downside protection",
    legs: (S) => [
      { type: "put", position: "long", strike: Math.round(S * 0.95), premium: S * 0.025 },
    ],
  },
  {
    name: "Long Straddle",
    description: "Long call + long put at same strike — profit from big moves either way",
    legs: (S) => [
      { type: "call", position: "long", strike: Math.round(S), premium: S * 0.03 },
      { type: "put", position: "long", strike: Math.round(S), premium: S * 0.03 },
    ],
  },
  {
    name: "Long Strangle",
    description: "Long OTM call + long OTM put — cheaper than straddle, needs bigger move",
    legs: (S) => [
      { type: "call", position: "long", strike: Math.round(S * 1.05), premium: S * 0.015 },
      { type: "put", position: "long", strike: Math.round(S * 0.95), premium: S * 0.015 },
    ],
  },
  {
    name: "Bull Call Spread",
    description: "Long lower call + short higher call — limited risk bullish bet",
    legs: (S) => [
      { type: "call", position: "long", strike: Math.round(S), premium: S * 0.035 },
      { type: "call", position: "short", strike: Math.round(S * 1.05), premium: S * 0.015 },
    ],
  },
  {
    name: "Bear Put Spread",
    description: "Long higher put + short lower put — limited risk bearish bet",
    legs: (S) => [
      { type: "put", position: "long", strike: Math.round(S), premium: S * 0.035 },
      { type: "put", position: "short", strike: Math.round(S * 0.95), premium: S * 0.015 },
    ],
  },
  {
    name: "Iron Condor",
    description: "Short strangle + protective wings — profit from low volatility",
    legs: (S) => [
      { type: "put", position: "short", strike: Math.round(S * 0.95), premium: S * 0.015 },
      { type: "put", position: "long", strike: Math.round(S * 0.90), premium: S * 0.005 },
      { type: "call", position: "short", strike: Math.round(S * 1.05), premium: S * 0.015 },
      { type: "call", position: "long", strike: Math.round(S * 1.10), premium: S * 0.005 },
    ],
  },
];

function computeStrategyPayoff(legs: StrategyLeg[], spot: number, includeStock = false): number {
  let payoff = includeStock ? spot : 0;
  for (const leg of legs) {
    const sign = leg.position === "long" ? 1 : -1;
    let intrinsic = 0;
    if (leg.type === "call") intrinsic = Math.max(0, spot - leg.strike);
    else intrinsic = Math.max(0, leg.strike - spot);
    payoff += sign * (intrinsic - leg.premium);
  }
  return payoff;
}

function StrategyPayoffTab() {
  const { symbol } = useSymbol();
  const quote = useQuote(symbol);

  const [selected, setSelected] = React.useState(0);
  // Use the live spot when we have one, else fall back to a sensible default.
  const spotPrice = quote.data?.price && quote.data.price > 0 ? quote.data.price : 150;
  const preset = STRATEGY_PRESETS[selected];
  const legs = preset.legs(spotPrice);
  const includeStock = preset.name === "Covered Call" || preset.name === "Protective Put";

  const chartData = React.useMemo(() => {
    const data: Array<{ price: number; payoff: number }> = [];
    const lo = spotPrice * 0.7;
    const hi = spotPrice * 1.3;
    const step = (hi - lo) / 100;
    for (let p = lo; p <= hi; p += step) {
      const pf = computeStrategyPayoff(legs, p, includeStock);
      const baseCost = includeStock ? spotPrice : 0;
      data.push({ price: parseFloat(p.toFixed(2)), payoff: parseFloat((pf - baseCost).toFixed(2)) });
    }
    return data;
  }, [legs, spotPrice, includeStock]);

  const maxProfit = Math.max(...chartData.map((d) => d.payoff));
  const maxLoss = Math.min(...chartData.map((d) => d.payoff));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {STRATEGY_PRESETS.map((s, i) => (
          <button
            key={s.name}
            onClick={() => setSelected(i)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
              selected === i
                ? "bg-brand-500/20 text-brand-300 border-brand-500/30"
                : "bg-surface-900 text-surface-400 border-surface-800 hover:text-surface-200"
            )}
          >
            {s.name}
          </button>
        ))}
      </div>

      <Card className="bg-surface-900 border-surface-800">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4 gap-4 flex-wrap">
            <div>
              <h3 className="text-sm font-semibold text-surface-200 flex items-center gap-2">
                {preset.name}
                <Badge variant="secondary" className="text-[10px] font-mono bg-surface-800 text-surface-300 border-surface-700">
                  {symbol} @ ${spotPrice.toFixed(2)}
                </Badge>
              </h3>
              <p className="text-xs text-surface-500 mt-0.5">{preset.description}</p>
              <p className="text-[10px] text-surface-600 mt-1">
                Strikes and premiums are illustrative — derived from spot. For real fills, check the
                Options Chain tab.
              </p>
            </div>
            <div className="flex gap-4 text-xs font-mono">
              <div>
                <span className="text-surface-500">Max Profit: </span>
                <span className="text-emerald-400">${maxProfit.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-surface-500">Max Loss: </span>
                <span className="text-red-400">${Math.abs(maxLoss).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-3 text-xs">
            {legs.map((leg, i) => (
              <span key={i} className="bg-surface-800 px-2 py-1 rounded text-surface-300">
                {leg.position === "long" ? "Long" : "Short"} {leg.strike} {leg.type.charAt(0).toUpperCase() + leg.type.slice(1)} @ ${leg.premium.toFixed(2)}
              </span>
            ))}
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="price"
                  tick={{ fill: "#71717a", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <YAxis
                  tick={{ fill: "#71717a", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <RechartsTooltip
                  contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: any) => [`$${Number(v).toFixed(2)}`, "P&L"]}
                  labelFormatter={(v) => `Stock: $${v}`}
                />
                <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="4 4" />
                <ReferenceLine x={spotPrice} stroke="rgba(255,255,255,0.15)" strokeDasharray="2 2" />
                <defs>
                  <linearGradient id="payoffGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="payoff" stroke="#6366f1" fill="url(#payoffGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── IV Surface Tab ─────────────────────────────────────────────────────────

function IVSurfaceTab() {
  const { symbol } = useSymbol();
  const { data, isLoading, error } = useOptionsChain(symbol);

  if (isLoading) {
    return (
      <Card className="bg-surface-900 border-surface-800">
        <CardContent className="p-8 text-center text-surface-500">
          Loading {symbol} options chain for IV surface…
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card className="bg-surface-900 border-surface-800">
        <CardContent className="p-8 text-center text-surface-500">
          Couldn't load an options chain for <span className="font-mono text-surface-300">{symbol}</span>.
          Try a different ticker.
        </CardContent>
      </Card>
    );
  }

  // Build IV heatmap: rows = strikes, cols = expirations
  const exps = data.expirations.slice(0, 6); // Limit to 6 expirations
  const allStrikes = [...new Set(data.calls.map((c) => c.strike))].sort((a, b) => a - b);
  // Filter to strikes near the money
  const atm = data.underlyingPrice;
  const nearStrikes = allStrikes.filter((s) => s >= atm * 0.85 && s <= atm * 1.15);

  // Build IV map: strike → expiration → IV
  const ivMap: Record<number, Record<string, number>> = {};
  for (const call of data.calls) {
    if (!nearStrikes.includes(call.strike) || !exps.includes(call.expiration)) continue;
    if (!ivMap[call.strike]) ivMap[call.strike] = {};
    ivMap[call.strike][call.expiration] = call.impliedVolatility;
  }

  const ivColor = (iv: number) => {
    if (iv > 0.5) return "bg-red-500/70 text-red-100";
    if (iv > 0.4) return "bg-amber-500/50 text-amber-100";
    if (iv > 0.3) return "bg-amber-500/30 text-amber-200";
    if (iv > 0.2) return "bg-emerald-500/30 text-emerald-200";
    return "bg-emerald-500/50 text-emerald-100";
  };

  return (
    <div className="space-y-4">
      <Card className="bg-surface-900 border-surface-800">
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold text-surface-200 mb-1">
            Implied Volatility Surface — <span className="font-mono text-brand-300">{symbol}</span>
          </h3>
          <p className="text-xs text-surface-500 mb-4">
            Call option IV by strike price and expiration date · Spot: ${atm.toFixed(2)}
          </p>
          <div className="overflow-x-auto">
            <table className="text-xs font-mono">
              <thead>
                <tr>
                  <th className="p-2 text-surface-500 text-left">Strike</th>
                  {exps.map((exp) => (
                    <th key={exp} className="p-2 text-surface-400 text-center min-w-[70px]">
                      {new Date(exp).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {nearStrikes.map((strike) => (
                  <tr key={strike} className={strike === Math.round(atm) ? "ring-1 ring-brand-500/30" : ""}>
                    <td className={cn("p-2 text-surface-300", strike === Math.round(atm) && "text-brand-400 font-semibold")}>
                      ${strike}
                      {strike === Math.round(atm) && <span className="text-[9px] ml-1 text-brand-500">ATM</span>}
                    </td>
                    {exps.map((exp) => {
                      const iv = ivMap[strike]?.[exp];
                      return (
                        <td key={exp} className={cn("p-2 text-center rounded-sm", iv != null ? ivColor(iv) : "text-surface-700")}>
                          {iv != null ? (iv * 100).toFixed(1) + "%" : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Page-level symbol context ────────────────────────────────────────────────
//
// Hoist the active ticker so all four tabs (Chain / Black-Scholes / Strategies
// / IV Surface) share it. Type a symbol once and every tab updates.

interface SymbolContextValue {
  symbol: string;
  setSymbol: (s: string) => void;
}

const SymbolContext = React.createContext<SymbolContextValue>({
  symbol: "AAPL",
  setSymbol: () => {},
});

function useSymbol(): SymbolContextValue {
  return React.useContext(SymbolContext);
}

/** Page-level symbol search bar — appears once above the tabs. */
function SymbolSearchBar() {
  const { symbol, setSymbol } = useSymbol();
  const [input, setInput] = React.useState(symbol);

  const handleSubmit = () => {
    const upper = input.trim().toUpperCase();
    if (upper && upper !== symbol) setSymbol(upper);
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-surface-500 flex items-center gap-1">
        Symbol
        <InfoTip>The stock ticker the options are written on. Type any U.S.-listed equity (AAPL, MSFT, NVDA, SPY…).</InfoTip>
      </span>
      <Input
        value={input}
        onChange={(e) => setInput(e.target.value.toUpperCase())}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSubmit();
        }}
        placeholder="AAPL"
        className="bg-surface-800 border-surface-700 text-surface-100 h-8 text-sm w-28 font-mono"
      />
      <Button
        onClick={handleSubmit}
        size="sm"
        className="bg-accent-600 hover:bg-accent-700 text-white gap-1 h-8 text-xs"
      >
        <Search className="h-3 w-3" />
        Load
      </Button>
      <Badge variant="secondary" className="text-[10px] font-mono bg-surface-800 text-surface-300 border-surface-700 ml-auto">
        Active: {symbol}
      </Badge>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OptionsPage() {
  const [symbol, setSymbol] = React.useState("AAPL");

  return (
    <SymbolContext.Provider value={{ symbol, setSymbol }}>
      <div className="min-h-screen bg-surface-950 text-surface-100">
        <div className="max-w-screen-2xl mx-auto px-6 py-8 space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-2xl font-bold text-surface-50">Options Analytics</h1>
            <p className="text-surface-500 text-sm mt-1">
              Options chain, pricing, strategy payoffs, and implied volatility analysis
            </p>
          </div>

          <ConceptCard
            what="An option is a contract that gives you the right (not the obligation) to buy (call) or sell (put) a stock at a fixed price by a future date."
            why="Options let traders express directional or volatility views with limited downside, hedge existing stock positions, or generate income. Pricing them right requires Black-Scholes plus a view on volatility."
            howToRead={
              <>
                Pick a ticker once at the top — every tab updates. The Chain tab shows live calls and puts.
                The Black-Scholes tab lets you reprice or auto-fill from the live chain. Strategies builds
                multi-leg payoffs from real chain prices. IV Surface heat-maps implied vol across strikes
                and expirations.
              </>
            }
            learnMoreSlug="black-scholes"
            defaultOpen={false}
          />

          <SymbolSearchBar />

          <Tabs defaultValue="chain">
          <TabsList className="bg-surface-900 border border-surface-800 h-9">
            <TabsTrigger
              value="chain"
              className="data-[state=active]:bg-surface-700 data-[state=active]:text-surface-100 text-surface-400 text-xs gap-1.5"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              Options Chain
            </TabsTrigger>
            <TabsTrigger
              value="bsm"
              className="data-[state=active]:bg-surface-700 data-[state=active]:text-surface-100 text-surface-400 text-xs gap-1.5"
            >
              <Calculator className="h-3.5 w-3.5" />
              Black-Scholes
            </TabsTrigger>
            <TabsTrigger
              value="strategies"
              className="data-[state=active]:bg-surface-700 data-[state=active]:text-surface-100 text-surface-400 text-xs gap-1.5"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Strategies
            </TabsTrigger>
            <TabsTrigger
              value="iv-surface"
              className="data-[state=active]:bg-surface-700 data-[state=active]:text-surface-100 text-surface-400 text-xs gap-1.5"
            >
              <Info className="h-3.5 w-3.5" />
              IV Surface
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chain" className="mt-4">
            <OptionsChainTab />
          </TabsContent>

          <TabsContent value="bsm" className="mt-4">
            <BlackScholesCalculatorTab />
          </TabsContent>

          <TabsContent value="strategies" className="mt-4">
            <StrategyPayoffTab />
          </TabsContent>

          <TabsContent value="iv-surface" className="mt-4">
            <IVSurfaceTab />
          </TabsContent>
        </Tabs>
        </div>
      </div>
    </SymbolContext.Provider>
  );
}
