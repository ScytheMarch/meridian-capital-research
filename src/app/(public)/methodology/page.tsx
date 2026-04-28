import * as React from "react";
import Link from "next/link";
import {
  Calculator,
  Search,
  GitBranch,
  Forward,
  Sliders,
  Activity,
  TrendingUp,
  BarChart,
  Cpu,
  CandlestickChart,
  FileText,
  type LucideIcon,
} from "lucide-react";

interface MethodologySection {
  id: string;
  Icon: LucideIcon;
  title: string;
  link: { label: string; href: string };
  body: React.ReactNode;
  formula?: string;
}

const SECTIONS: MethodologySection[] = [
  {
    id: "bond-pricer",
    Icon: Calculator,
    title: "Bond Pricer",
    link: { label: "Open the Bond Pricer →", href: "/dashboard/bonds/pricer" },
    body: (
      <>
        <p>
          The Pricer treats every bond as a stream of fixed cash flows: coupons each
          period plus the face value at maturity. The price is the present value of
          all those flows discounted at the yield to maturity.
        </p>
        <p>
          We split the result into <em>dirty</em> (full price you actually pay) and{" "}
          <em>clean</em> (dirty minus accrued interest). Coupon timing is computed
          from frequency, so semi-annual = two payments per year, etc.
        </p>
      </>
    ),
    formula: "P = Σ C / (1 + y/m)^t + F / (1 + y/m)^N",
  },
  {
    id: "ytm-solver",
    Icon: Search,
    title: "Yield to Maturity Solver",
    link: { label: "Open the YTM Solver →", href: "/dashboard/bonds/ytm" },
    body: (
      <>
        <p>
          Given a market price and the bond's terms, we back-solve the YTM that makes
          the cash-flow PVs equal the price. Three numerical methods run in parallel —
          Bisection, Newton-Raphson, and Brent — so you can compare convergence
          behavior. Brent is the production default; the others are pedagogical.
        </p>
        <p>
          Once we have a YTM we re-price the bond as a verification step: the
          re-priced number should match the input price to within a fraction of a cent.
        </p>
      </>
    ),
  },
  {
    id: "bootstrap",
    Icon: GitBranch,
    title: "Spot Rate Bootstrapper",
    link: { label: "Open the Bootstrapper →", href: "/dashboard/bonds/bootstrap" },
    body: (
      <>
        <p>
          Bootstrapping strips a spot (zero-coupon) curve out of par yields one tenor
          at a time. We solve for the discount factor at each maturity using prior
          discount factors, then convert to spot.
        </p>
        <p>
          The page has two modes: <strong>Manual entry</strong> (type your own par
          yields) and <strong>Live Treasury par curve</strong> (pull the FRED Constant
          Maturity Treasury series for today, or any historical date). Switching
          modes is one click.
        </p>
      </>
    ),
    formula:
      "D(t_n) = [1 − p_n × Σ_{k<n} D(t_k)] / (1 + p_n);   s(t_n) = D(t_n)^(−1/t_n) − 1",
  },
  {
    id: "forward-rates",
    Icon: Forward,
    title: "Forward Rate Calculator",
    link: { label: "Open Forward Rates →", href: "/dashboard/bonds/forward-rates" },
    body: (
      <>
        <p>
          A forward rate is what no-arbitrage forces today's prices to imply for a
          future loan. We compute one-period forwards between every consecutive tenor
          and multi-period forwards from any chosen start.
        </p>
        <p>
          The arbitrage demo shows the equivalence numerically: investing at the long
          spot for T₂ years equals investing at the short spot for T₁, then rolling at
          the implied f(T₁, T₂).
        </p>
      </>
    ),
    formula: "(1 + s(T₂))^T₂ = (1 + s(T₁))^T₁ × (1 + f)^(T₂ − T₁)",
  },
  {
    id: "duration",
    Icon: Sliders,
    title: "Duration & Convexity",
    link: { label: "Open Duration →", href: "/dashboard/bonds/duration-convexity" },
    body: (
      <>
        <p>
          Macaulay duration is the cash-flow-weighted average time to receive your
          money; modified duration is Macaulay divided by (1 + y/m), and represents
          the percent price change for a 1% yield move. Convexity captures the
          curvature the linear duration estimate misses.
        </p>
        <p>
          The sensitivity table shows duration-only vs. duration-plus-convexity vs.
          exact reprice at ±50/100/200/300 bp shifts. The convexity adjustment is
          always positive for vanilla bonds — that's the "bondholder gets convexity
          for free" intuition.
        </p>
      </>
    ),
    formula: "ΔP/P ≈ −D_mod × Δy + ½ × C × (Δy)²",
  },
  {
    id: "yield-curve",
    Icon: Activity,
    title: "Yield Curve Visualizer",
    link: { label: "Open the Yield Curve →", href: "/dashboard/rates/curve" },
    body: (
      <>
        <p>
          The capstone page. We pull the live FRED par curve, bootstrap it to spot
          rates, and derive forwards — all three overlay-able on one chart. A date
          picker scrubs through history; the same engine handles arbitrary prior
          dates.
        </p>
        <p>
          Below the chart is the full bootstrap walk-through: per-tenor discount
          factor + spot rate computation, with the live arithmetic in plain text.
          That's the bridge between the published par yields you see on the news and
          the spot-rate-driven math everything else here is built on.
        </p>
      </>
    ),
  },
  {
    id: "dcf",
    Icon: TrendingUp,
    title: "DCF Valuation",
    link: { label: "Open the DCF Model →", href: "/dashboard/valuation/dcf" },
    body: (
      <>
        <p>
          We project five years of free cash flow from your assumptions (revenue
          growth, margins, capex, working capital), discount each back at the firm's
          WACC, and add a terminal value. WACC blends the cost of equity (CAPM) with
          the after-tax cost of debt by capital-structure weights.
        </p>
        <p>
          The output includes a sensitivity matrix across WACC × terminal-growth
          combinations and a football-field chart showing the implied share-price
          range. Both perpetuity-growth and exit-multiple terminal-value methods run
          in parallel.
        </p>
      </>
    ),
    formula:
      "EV = Σ FCF_t / (1 + WACC)^t + TV / (1 + WACC)^N;   Equity = EV − Net Debt",
  },
  {
    id: "comps",
    Icon: BarChart,
    title: "Comparable Company Analysis",
    link: { label: "Open the Comps →", href: "/dashboard/valuation/comps" },
    body: (
      <>
        <p>
          We auto-source same-sector peers from our screener, compute the peer-set
          median for the standard multiples (P/E, EV/EBITDA, P/B, P/S, ROE, revenue
          growth, margins, dividend yield) and apply them to the target's
          fundamentals to imply a peer-derived value.
        </p>
        <p>
          You can override the peer set: toggle off auto-suggested names, add custom
          tickers (cross-sector peers are tagged so you remember the caveat), or
          drill into any peer's full company profile by clicking its row.
        </p>
      </>
    ),
  },
  {
    id: "monte-carlo",
    Icon: Cpu,
    title: "Monte Carlo Simulation",
    link: { label: "Open Monte Carlo →", href: "/dashboard/risk/monte-carlo" },
    body: (
      <p>
        Instead of returning a single point estimate, we simulate thousands of paths
        under geometric Brownian motion and return the full distribution of outcomes
        — percentiles, VaR, expected shortfall, and the probability of hitting any
        target value. This makes tail risk visible in a way a single average can't.
      </p>
    ),
    formula:
      "S_{t+Δt} = S_t × exp((μ − ½σ²)Δt + σ√Δt × Z),  Z ~ N(0, 1)",
  },
  {
    id: "options",
    Icon: CandlestickChart,
    title: "Options Analytics",
    link: { label: "Open Options →", href: "/dashboard/options" },
    body: (
      <>
        <p>
          The Black-Scholes calculator prices European calls and puts and computes
          the full Greeks set (delta, gamma, theta, vega, rho, lambda). The
          "Auto-fill from ticker" button pulls the live spot, 30-day realized
          volatility, and 3-month Treasury rate so you can recreate market prices
          without any manual data entry.
        </p>
        <p>
          The Strategies tab uses the live chain mid-prices to build covered-call,
          straddle, spread, and condor payoff diagrams; the IV Surface heat-maps
          implied volatility across strikes and expirations for whichever ticker is
          active at the page level.
        </p>
      </>
    ),
    formula:
      "C = S·e^(−qT)·N(d₁) − K·e^(−rT)·N(d₂);   d₁ = [ln(S/K) + (r − q + σ²/2)T] / (σ√T)",
  },
  {
    id: "data-sources",
    Icon: FileText,
    title: "Where the data comes from",
    link: { label: "View live status badges in-dashboard", href: "/dashboard/rates" },
    body: (
      <>
        <p>
          <strong>Treasury yields:</strong> primary source is the St. Louis Fed's FRED
          (Federal Reserve Economic Data) Constant Maturity Treasury series — DGS1MO
          through DGS30, refreshed each business day around 3:30 PM ET. Fallback chain
          on outage: Treasury.gov CSV, then a cached snapshot, then sample data
          (always badged as such).
        </p>
        <p>
          <strong>Treasury securities:</strong> the U.S. Treasury Fiscal Data
          auctions API for live note/bond pricing.
        </p>
        <p>
          <strong>Equities (quotes, profiles, financials, options chains):</strong>{" "}
          Yahoo Finance via our typed market-data provider. SEC filings come straight
          from EDGAR.
        </p>
        <p>
          Every data display in the dashboard wears a Source badge showing freshness
          state, source, and timestamp. Nothing is shown without provenance.
        </p>
      </>
    ),
  },
];

export default function MethodologyPage() {
  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-md mx-auto px-6 py-12 space-y-10">
        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-brand-400">
            <FileText className="h-5 w-5" />
            <span className="text-[10px] font-semibold uppercase tracking-widest">
              Reference
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-surface-50 tracking-tight">
            Methodology
          </h1>
          <p className="text-surface-400 leading-relaxed max-w-2xl">
            How each calculator on the dashboard actually works — the formula, the
            data source, and a pointer to the live page. Glossary entries handle the
            "what" of finance terms; this page handles the "how" of our implementations.
          </p>
        </div>

        {/* Table of contents */}
        <nav className="rounded-xl border border-surface-800 bg-surface-900/40 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-2">
            Jump to
          </p>
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-y-1 gap-x-3 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="text-surface-400 hover:text-brand-300 transition-colors"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Sections */}
        {SECTIONS.map(({ id, Icon, title, link, body, formula }) => (
          <section key={id} id={id} className="scroll-mt-24 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10 border border-brand-500/20 flex-shrink-0">
                <Icon size={16} className="text-brand-400" />
              </div>
              <h2 className="text-xl font-semibold text-surface-50">{title}</h2>
            </div>
            <div className="space-y-3 text-sm text-surface-300 leading-relaxed pl-12">
              {body}
              {formula && (
                <pre className="text-xs font-mono bg-surface-900 border border-surface-800 rounded-lg px-4 py-3 overflow-x-auto text-brand-300">
                  {formula}
                </pre>
              )}
              <Link
                href={link.href}
                className="inline-block text-xs text-brand-400 hover:text-brand-300 transition-colors mt-1"
              >
                {link.label}
              </Link>
            </div>
          </section>
        ))}

        {/* Footer */}
        <div className="pt-8 mt-8 border-t border-surface-800">
          <p className="text-xs text-surface-500">
            Looking for term definitions instead?{" "}
            <Link
              href="/glossary"
              className="text-brand-400 hover:text-brand-300 transition-colors"
            >
              Glossary →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
