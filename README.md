# Meridian Capital Research

**Precision Analytics. Informed Conviction.**

A production-grade financial analytics platform and equity research firm website built with Next.js 16, TypeScript, and Tailwind CSS v4.

## Overview

Meridian Capital Research is a full-stack financial analytics application combining a premium public-facing website for a boutique equity research firm with a comprehensive analytics dashboard featuring real financial calculations across equities, fixed income, valuation, and risk management.

### Recent additions (post-GP-1 wrap-up)

- **Pre-demo polish** — Removed the technicals route entirely; added a "Beta" pill in the public navbar / dashboard sidebar / topbar; added a "← Home" link in the dashboard topbar so it's one click back to the marketing site; replaced fictional Eleanor Hayes / James Kowalski team with the real author (Cash Cosby — Personal Financial Planning at Western Kentucky University); swapped Substack → GitHub (`github.com/ScytheMarch`); wired LinkedIn (`linkedin.com/in/charlescosby`); dropped fictional X / Twitter; mounted real headshot at `/team/headshot.jpg`.
- **Contact form is live** — POST `/api/contact` forwards every submission to a configured inbox via Resend. Visitor's email is set as `Reply-To` so a reply-from-the-inbox roundtrips to them. In-memory rate limit (5 / min / IP) and a honeypot field guard against drive-by abuse. Set `RESEND_API_KEY` + `CONTACT_DESTINATION_EMAIL` in `.env.local`.
- **Relative-value drill-down** — Click any row on `/dashboard/rates/relative-value` to see the full repricing chain: identity strip, par-curve mini chart with the bond's tenor highlighted, bootstrap walkthrough with the bracketing nodes pre-expanded, log-linear interpolation card, cash-flow PV table at the fitted curve, and a verdict card with plain-English read of likely cause.
- **Bond narrative spine** — One bond carries forward across Pricer → YTM → Bootstrap → Forwards → Duration → Curve via URL params + a workflow strip on every rates page.
- **Live FRED integration on the bootstrapper** — Manual entry or pre-filled from the live Treasury par curve.
- **Yield-curve animation** — Play through the past year of curves; backed by a batched `/api/treasury/yield-curve/range` endpoint (server-side fan-out, 24h cache).
- **Public glossary + methodology + data-sources + newsletter** — `/glossary` (80+ terms), `/methodology` (per-module how-it-works), `/data-sources` (full provenance), `/newsletter` (signup capture).
- **Plain-English explainers** — `<ConceptCard>` (What/Why/How-to-read) on every dashboard module; `<InfoTip>` on every input field, all wired to glossary anchors.
- **Tax-lot accounting + dividend tracker** — Per-portfolio FIFO/LIFO/avg cost-basis with realized gains and long-term/short-term split.
- **Options page rewire** — Page-level symbol shared across Chain, Black-Scholes, Strategies, and IV Surface tabs (no more AAPL hardcode); Black-Scholes auto-fills from live data.
- **Comps custom peer** — Add any cross-sector ticker, click any peer row to drill into its profile.
- **DCF onboarding** — Guided three-step start panel with preset buttons; tooltips on every WACC and terminal-value input.
- **Docker + GitHub Actions CI** — Multi-stage image (~330MB), compose file, healthcheck, parallel CI workflow.

### Public Website
- **Homepage** with premium hero, market ticker tape, featured commentary, and research teasers
- **About** page with firm story, coverage areas, and process visualization
- **Team** page with editable profiles, credentials, and specialties
- **Investment Philosophy** with research process framework
- **Commentary** blog with category filtering and full article detail pages
- **Research** hub with downloadable/printable equity, fixed income, and macro strategy reports
- **Contact** form with validation, **FAQ** with accordion, **Disclaimer** page

### Analytics Dashboard
- **Market Overview** — US/international indices, Treasury yields with yield curve chart, sector performance, top movers, commodities, FX, crypto, news feed, economic calendar
- **Stock Screener** — multi-filter screener with preset screens (Value, Dividend, Growth, Momentum), sortable results, CSV export, watchlist integration
- **Company Profile** — comprehensive fundamentals: price charts, valuation ratios, profitability metrics, financial statements, analyst consensus, earnings history
- **Technical Analysis** — interactive charting with SMA, EMA, RSI, Bollinger Bands, MACD overlays and sub-charts
- **Watchlists** — multiple watchlists with real-time quote data
- **Portfolio Tracker** — multi-portfolio system with holdings, gain/loss tracking, sector allocation, CSV export
- **Bond Pricer** — clean/dirty price, cash flow table, price-yield curve
- **YTM Solver** — bisection, Newton-Raphson, and Brent's methods with convergence visualization
- **Spot Rate Bootstrapper** — step-by-step spot curve derivation from par yields
- **Forward Rate Calculator** — one-period and multi-period forwards with arbitrage equivalence demo
- **Duration & Convexity** — Macaulay, modified, dollar duration with sensitivity analysis and bond comparison
- **Yield Curve Visualizer** — spot, par, and forward curves with spread analysis
- **DCF Valuation** — full model with WACC, 5-year projections, terminal value, sensitivity matrix, football field chart
- **Comparable Company Analysis** — peer selection, metrics table, implied valuation, scatter plots
- **Monte Carlo Simulation** — GBM engine with fan chart, terminal distribution histogram, VaR/CVaR
- **Earnings Calendar** — list and calendar views with watchlist filtering
- **Options Analytics** — options chain viewer, Black-Scholes calculator with Greeks, payoff diagrams, put-call parity
- **Settings** — theme, preferences, watchlist/portfolio management

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack, standalone output) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 (CSS-first configuration) |
| UI Primitives | Radix UI, class-variance-authority |
| Charts | Recharts |
| Animation | Framer Motion |
| Icons | Lucide React |
| State | Zustand (persisted to localStorage) |
| Data Fetching | TanStack Query |
| Forms | React Hook Form + Zod |
| Testing | Vitest (307 tests) |
| Theming | next-themes (dark/light/system) |
| Containerization | Multi-stage Dockerfile + docker-compose |
| CI | GitHub Actions (typecheck / test / build / docker) |

## Architecture

```
src/
├── app/                    # Next.js App Router pages
│   ├── (public)/           # Public website (navbar + footer layout)
│   ├── (auth)/             # Auth pages (login, signup, forgot-password)
│   ├── api/treasury/       # Server-side Treasury data API routes
│   │   ├── yield-curve/    # GET /api/treasury/yield-curve
│   │   ├── securities/     # GET /api/treasury/securities
│   │   ├── bills/          # GET /api/treasury/bills
│   │   └── status/         # GET /api/treasury/status
│   └── dashboard/          # Analytics platform (sidebar + topbar layout)
│       ├── bonds/          # Fixed income modules (6 pages)
│       ├── valuation/      # DCF, comps
│       ├── risk/           # Monte Carlo
│       ├── market-overview/
│       ├── screener/
│       ├── stocks/[ticker]/
│       ├── technicals/[ticker]/
│       ├── portfolio/
│       ├── watchlists/
│       ├── earnings/
│       ├── options/
│       └── settings/
├── components/
│   ├── layout/             # Navbar, footer, sidebar, topbar, ticker tape
│   └── ui/                 # 20 reusable UI primitives
├── content/                # Centralized editable content
└── lib/
    ├── finance/            # Pure calculation library (12 modules)
    ├── providers/          # Data provider abstraction + sample market data
    ├── stores/             # Zustand stores (app, portfolio, watchlist)
    ├── hooks/              # TanStack Query hooks
    └── utils.ts            # Formatting, cn(), utilities
```

### Finance Calculation Library

All calculations are implemented from scratch with proper financial mathematics:

- **Bond Pricing** — present value of cash flows, accrued interest, clean/dirty price
- **YTM Solving** — three numerical methods with convergence diagnostics
- **Spot Rate Bootstrapping** — iterative derivation with log-linear DF interpolation
- **Forward Rates** — implied forward curve from spot rates
- **Duration & Convexity** — Macaulay, modified, dollar, effective, DV01
- **DCF Valuation** — WACC, FCF projection, terminal value, sensitivity analysis
- **Risk Metrics** — Sharpe, Sortino, beta, alpha, max drawdown, VaR, CVaR
- **Monte Carlo** — geometric Brownian motion simulation engine
- **Black-Scholes** — European option pricing, all Greeks, implied volatility solver
- **Technical Indicators** — SMA, EMA, RSI, Bollinger Bands, MACD, Stochastic, ATR, OBV, VWAP

### Treasury Data Provider (Institutional-Grade)

Real public-data ingestion from US Treasury sources with full provenance tracking:

- **Data Sources** — FRED API, Treasury.gov CSV, FedInvest EOD prices (no auth required for Treasury.gov/FedInvest)
- **Release-Aware Status Engine** — understands Treasury publishing schedules (~3:30 PM / ~6 PM ET), business day detection, federal holidays
- **Feed States** — LIVE, PRE_RELEASE, DELAYED, LAST_SNAPSHOT_ONLY, DEMO_FALLBACK
- **Data Envelope Pattern** — every response carries source attribution, data date, fetch timestamp, freshness state
- **Bill Analytics** — bank discount yield, bond equivalent yield, money market yield (correct conventions)
- **Relative Value Engine** — observed vs fitted curve, rich/cheap signals, anomaly ranking
- **Caching** — in-memory TTL cache with snapshot persistence
- **Graceful Fallbacks** — FRED → Treasury.gov CSV → cache → demo data (always shows something, never lies about source)

### Data Provider Abstraction

Market data uses a provider pattern (`MarketDataProvider` interface) with a `SampleDataProvider` class supplying realistic sample data. To connect live APIs:

1. Implement the `MarketDataProvider` interface
2. Swap the provider instance in `src/lib/providers/market-data-provider.ts`

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
cd "No Final For Me/no-final-for-me"
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Build

```bash
npm run build
npm start
```

### Testing

```bash
npm test              # Run all 307 tests
npm run test:watch    # Watch mode
```

## Environment Variables

The application works fully out of the box. **No API keys required** — Treasury data is fetched from public Treasury.gov CSV feeds that require no authentication.

To enable enhanced data fetching, create a `.env.local`:

```env
# FRED API (free, enhances Treasury yield curve fetching)
# Get yours at: https://fred.stlouisfed.org/docs/api/api_key.html
FRED_API_KEY=your_key_here

# Market Data (choose one or more, for equity data)
FINNHUB_API_KEY=your_key_here
FMP_API_KEY=your_key_here
ALPHA_VANTAGE_API_KEY=your_key_here
```

## What Works Without API Keys

Everything. The entire application is fully functional using realistic sample data:

- All market data, quotes, and financial statements
- Historical price charts with technical indicators
- Stock screener with 25+ stocks
- Options chains with Greeks
- Earnings calendar
- News feed
- All financial calculators (bond pricer, YTM, DCF, Black-Scholes, Monte Carlo, etc.)

## Content Editing

All public-facing content is centralized in `src/content/`:

| File | Content |
|------|---------|
| `site.ts` | Firm name, tagline, nav links, footer, contact info |
| `team.ts` | Team member profiles |
| `commentary.ts` | Commentary/blog posts |
| `research.ts` | Research reports |
| `testimonials.ts` | Client testimonials |
| `faq.ts` | FAQ entries |
| `disclaimer.ts` | Legal disclaimer text |
| `sample-data.ts` | Sample portfolios, watchlists, bond datasets |

## Routes (62 total)

### Public (15)
`/` `/about` `/team` `/philosophy` `/commentary` `/commentary/[slug]` `/research` `/research/[slug]` `/contact` `/faq` `/disclaimer` `/glossary` `/methodology` `/data-sources` `/newsletter`

### API (20)
- **Treasury**: `/api/treasury/yield-curve`, `/api/treasury/yield-curve/range`, `/api/treasury/securities`, `/api/treasury/bills`, `/api/treasury/status`
- **Market**: `/api/market/{quote,profile,financials,balance-sheet,cash-flow,historical,options,earnings,sec-filings,analyst}/[symbol]`, `/api/market/{summary,sectors,news,screener,search,commodities,forex,crypto,ticker-tape}`

### Auth (3)
`/login` `/signup` `/forgot-password`

### Dashboard (24)
`/dashboard` · `/dashboard/market-overview` · `/dashboard/screener` · `/dashboard/stocks/[ticker]` · `/dashboard/technicals/[ticker]` · `/dashboard/watchlists` · `/dashboard/portfolio` · `/dashboard/portfolio/[id]` · `/dashboard/bonds/pricer` · `/dashboard/bonds/ytm` · `/dashboard/bonds/bootstrap` · `/dashboard/bonds/forward-rates` · `/dashboard/bonds/duration-convexity` · `/dashboard/rates` · `/dashboard/rates/curve` · `/dashboard/rates/bills` · `/dashboard/rates/relative-value` · `/dashboard/valuation/dcf` · `/dashboard/valuation/comps` · `/dashboard/risk/monte-carlo` · `/dashboard/earnings` · `/dashboard/options` · `/dashboard/settings`

Plus thin redirects from legacy paths (`/dashboard/treasury/*`, `/dashboard/bonds`, `/dashboard/bonds/yield-curve`, `/dashboard/bonds/live-breakdown`, `/dashboard/valuation`) so old bookmarks don't 404.

---

## Deployment

### Docker (recommended for self-hosting)

The repo ships with a multi-stage `Dockerfile`, `.dockerignore`, and `docker-compose.yml`.
The image is ~330MB, runs as non-root `nextjs`, and exposes port 3000.

```bash
# Local dev — bind to a free port (your dev server may already be on 3000)
docker compose up --build

# Or run directly
docker build -t meridian-dashboard:latest .
docker run -d -p 3000:3000 --env-file .env.local meridian-dashboard:latest

# Tail logs
docker compose logs -f web
```

Healthcheck hits `/api/treasury/status` every 30s. Container memory at idle is ~80MB.

### Vercel

```bash
npm i -g vercel
vercel
```

The repo includes `output: "standalone"` in `next.config.ts` for slim Docker images;
this is harmless on Vercel.

### Other platforms

Any host supporting Next.js 16:

- **Build**: `npm run build`
- **Start**: `npm start`
- **Port**: `3000` (override with `PORT` env)
- **Required env**: `FRED_API_KEY` for live Treasury data (falls back to sample data without)

### CI/CD

GitHub Actions workflow at `.github/workflows/ci.yml`:

- **typecheck** — `npx tsc --noEmit`
- **test** — `vitest run`
- **build** — `npm run build` against sample data
- **docker** — image build on `main` pushes (gated by the above three)

---

## Production hardening — what's still open

The shipped surface is GP-1 complete. A few production items intentionally
deferred until product/infra direction is set:

| Item | Status | Notes |
|---|---|---|
| Auth persistence | Pages exist, store missing | Wire `/login` `/signup` `/forgot-password` to a backend (Supabase / Auth0 / NextAuth). Watchlists + portfolios already persist to localStorage; moving them server-side requires the auth layer first. |
| Server-side observability | Console-only | Drop in `pino` for structured logs on the API routes; Sentry for client errors. Both are infra accounts you'd add. |
| Real load test | Light test included | The smoke + concurrent-request test in `npm run build` + Docker is functional, not load-grade. For SLO verification, add k6 hitting `/api/treasury/yield-curve/range` and the popular dashboard pages. |
| Pre-warm on boot | Manual | The `/api/treasury/yield-curve/range` cold path takes a few minutes (FRED rate limits). Either prewarm at server boot or front it with a CDN that holds the 24h cache. |
| FRED parser refactor | Deferred | Today the range endpoint fans out per-date. Refactoring to one-FRED-call-per-series-with-date-range would be ~10× faster cold path. |

---

## License

Educational and informational purposes only. Not investment advice. See `/disclaimer` for full terms.
