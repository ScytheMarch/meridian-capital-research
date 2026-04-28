import * as React from "react";
import Link from "next/link";
import {
  Database,
  Landmark,
  TrendingUp,
  FileText,
  Globe,
  Clock,
  Shield,
} from "lucide-react";

interface DataSource {
  name: string;
  url: string;
  description: string;
  refresh: string;
  routes: string[];
  attribution: string;
}

const SOURCES: DataSource[] = [
  {
    name: "FRED — Federal Reserve Economic Data",
    url: "https://fred.stlouisfed.org/",
    description:
      "Constant Maturity Treasury yields (DGS1MO–DGS30) for the entire yield-curve module. Free public API maintained by the St. Louis Fed.",
    refresh:
      "Released each business day around 3:30 PM ET, one trading day in arrears.",
    routes: [
      "/api/treasury/yield-curve",
      "/api/treasury/yield-curve/range",
      "/api/treasury/status",
    ],
    attribution:
      "Data provided by the Federal Reserve Bank of St. Louis. Series IDs: DGS1MO, DGS3MO, DGS6MO, DGS1, DGS2, DGS3, DGS5, DGS7, DGS10, DGS20, DGS30.",
  },
  {
    name: "U.S. Treasury Fiscal Data",
    url: "https://fiscaldata.treasury.gov/",
    description:
      "Live auction results and outstanding Treasury notes & bonds with CUSIP-level pricing — powers the relative-value and T-Bill analytics modules.",
    refresh: "Updated as auctions settle, typically T+1 from the auction date.",
    routes: [
      "/api/treasury/securities",
      "/api/treasury/bills",
    ],
    attribution:
      "U.S. Department of the Treasury · Bureau of the Fiscal Service.",
  },
  {
    name: "Yahoo Finance",
    url: "https://finance.yahoo.com/",
    description:
      "Equity quotes, company profiles, financials, options chains, news, sector indices, FX, commodities, and crypto. Accessed via the open-source `yahoo-finance2` client.",
    refresh:
      "Real-time during market hours (15-minute delay on free tier per Yahoo's terms). After-hours quotes update through 8:00 PM ET.",
    routes: [
      "/api/market/quote/[symbol]",
      "/api/market/profile/[symbol]",
      "/api/market/financials/[symbol]",
      "/api/market/balance-sheet/[symbol]",
      "/api/market/cash-flow/[symbol]",
      "/api/market/historical/[symbol]",
      "/api/market/options/[symbol]",
      "/api/market/earnings/[symbol]",
      "/api/market/news",
      "/api/market/screener",
      "/api/market/summary",
      "/api/market/sectors",
      "/api/market/commodities",
      "/api/market/forex",
      "/api/market/crypto",
      "/api/market/ticker-tape",
    ],
    attribution:
      "Quote data delayed by ~15 minutes. Yahoo Finance is a Yahoo property; we surface it under their public terms of service.",
  },
  {
    name: "SEC EDGAR",
    url: "https://www.sec.gov/edgar/",
    description:
      "Company filings (10-K, 10-Q, 8-K, DEF 14A) and structured XBRL company facts. Used for the Filings tab on each company profile and as a fundamentals fallback when Yahoo's data is sparse.",
    refresh:
      "Updated as filings are accepted by EDGAR — typically within minutes of submission.",
    routes: [
      "/api/market/sec-filings/[symbol]",
      "/api/market/balance-sheet/[symbol] (fallback)",
      "/api/market/cash-flow/[symbol] (fallback)",
    ],
    attribution:
      'Per SEC.gov requirements, our requests identify themselves with a descriptive User-Agent. See the `SEC_EDGAR_USER_AGENT` env var.',
  },
];

export default function DataSourcesPage() {
  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-md mx-auto px-6 py-12 space-y-10">
        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-brand-400">
            <Database className="h-5 w-5" />
            <span className="text-[10px] font-semibold uppercase tracking-widest">
              Reference
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-surface-50 tracking-tight">
            Data Sources
          </h1>
          <p className="text-surface-400 leading-relaxed max-w-2xl">
            Where every number on this site comes from. We pull from public,
            authoritative sources and never fabricate data — sample fallbacks
            shown under outage are always badged in the UI.
          </p>
        </div>

        {/* Hosted? Live? */}
        <div className="rounded-xl border border-brand-500/20 bg-brand-500/[0.04] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-surface-100">
            <Shield className="h-4 w-4 text-brand-400" />
            How we handle data quality
          </div>
          <ul className="text-sm text-surface-300 space-y-2 leading-relaxed">
            <li className="flex gap-2">
              <span className="text-brand-400 mt-0.5">•</span>
              <span>
                Every page that displays live data carries a{" "}
                <span className="font-mono text-xs">DataSourceBadge</span>{" "}
                showing the source, freshness state, and timestamp.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-brand-400 mt-0.5">•</span>
              <span>
                When upstream APIs are down, we fall back through a chain
                (cache → secondary source → demo data) and visibly downgrade
                the badge to <span className="font-mono text-xs">DEMO_FALLBACK</span>.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-brand-400 mt-0.5">•</span>
              <span>
                Historical snapshots are immutable and cached for 24 hours
                server-side, 7 days at the edge.
              </span>
            </li>
          </ul>
        </div>

        {/* Sources */}
        {SOURCES.map((source) => (
          <section
            key={source.name}
            className="space-y-4 scroll-mt-24"
            id={source.name.toLowerCase().split(" ")[0]}
          >
            <div>
              <div className="flex items-center gap-2 mb-1">
                {(() => {
                  const lower = source.name.toLowerCase();
                  const Icon = lower.includes("fred")
                    ? Landmark
                    : lower.includes("yahoo")
                      ? TrendingUp
                      : lower.includes("sec")
                        ? FileText
                        : Globe;
                  return <Icon size={16} className="text-brand-400" />;
                })()}
                <h2 className="text-xl font-semibold text-surface-50">
                  {source.name}
                </h2>
              </div>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-brand-400 hover:text-brand-300 font-mono"
              >
                {source.url}
              </a>
            </div>

            <p className="text-sm text-surface-300 leading-relaxed">
              {source.description}
            </p>

            <div className="flex items-center gap-2 text-xs text-surface-400">
              <Clock size={12} className="text-surface-600" />
              <span>{source.refresh}</span>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 mb-2">
                Wired to
              </p>
              <div className="flex flex-wrap gap-1.5">
                {source.routes.map((r) => (
                  <code
                    key={r}
                    className="text-[11px] font-mono bg-surface-900 border border-surface-800 rounded px-2 py-0.5 text-surface-300"
                  >
                    {r}
                  </code>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-surface-500 italic leading-relaxed">
              {source.attribution}
            </p>
          </section>
        ))}

        {/* Footer cross-link */}
        <div className="pt-8 mt-8 border-t border-surface-800">
          <p className="text-xs text-surface-500">
            Want to know how we use the data?{" "}
            <Link
              href="/methodology"
              className="text-brand-400 hover:text-brand-300 transition-colors"
            >
              Methodology →
            </Link>
            {" · "}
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
