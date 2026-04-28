# Demo script — Tuesday presentation

A 10-minute walk-through that lands every GP-1 module, in the order that
tells the cleanest story. Open this in a second tab while you click through.

---

## Before you start

1. **Boot the server.** From the project root:
   ```bash
   docker compose up -d   # if Docker Desktop is running
   # OR
   npm run dev            # local dev mode
   ```
2. **Open** `http://localhost:3000` (dev) or `http://localhost:3002` (Docker on alt port).
3. **One last look** at `/team` — fill the placeholder fields with your real
   info if you haven't already (`src/content/team.ts`).
4. **Confirm** the browser tab shows the new "M" favicon, not the default Next.js "N".

---

## The 10-minute walk-through

### 1 · Public site — 90 seconds

Drive home that this is a polished firm-style site with honest disclosure.

| Where | Talking point |
|---|---|
| `/` (homepage) | Hero, ticker tape (live data!), featured research/commentary cards. Note the **"Sample testimonials · illustrative only"** badge on the testimonials section. |
| `/research` | Three sample equity / fixed-income / macro reports. Note the **"Sample reports · illustrative only"** badge in the hero. |
| Click any report → `/research/[slug]` | Detail-page banner badge at the top. The page renders summary, methodology, price target, key risks — the full publishing surface. |
| `/glossary` | 80 terms across fixed income, equity, options, risk, macro. **Click "Yield to Maturity"** — anchor scroll works; tooltips on the dashboard link here. |
| `/methodology` | Per-module "how this works." Mention the cross-link from every dashboard page's `<ConceptCard>`. |
| `/data-sources` | Full provenance — FRED, Fiscal Data API, Yahoo Finance, SEC EDGAR — with the API routes each powers. |

### 2 · Bond pipeline (the headline narrative) — 4 minutes

This is the story your audience will remember. **One bond, six chapters.**

1. **`/dashboard/bonds/pricer`** — sidebar Bond Pricer.
   - Show the **`<ConceptCard>`** at the top: What / Why / How-to-read.
   - Inputs already pre-filled: 5% coupon, $1,000 face, 10y, semi-annual, 4.5% YTM.
   - Click **Calculate**. Point at the **Cash-Flow PV table** + **Price-Yield Curve** + **Premium / Par / Discount badge**.
   - Hover an input label → **`<InfoTip>`** pops up with a glossary cross-link.
   - Click the **"Solve YTM →"** chip in the results card.
2. **`/dashboard/bonds/ytm`** — same bond, now solving YTM from price.
   - Three methods (Bisection / Newton-Raphson / Brent), convergence chart, repricing verification.
   - Click **"Compute Duration →"**.
3. **`/dashboard/bonds/duration-convexity`** — same bond again, now risk metrics.
   - Modified duration, DV01, the ±300 bp sensitivity table comparing duration-only vs. duration+convexity vs. exact reprice.
4. **`/dashboard/bonds/bootstrap`** — switch the toggle from **Manual** to **Live Treasury par curve**.
   - Pre-fills 11 maturities from FRED. Note the `DataSourceBadge`.
   - Click **Bootstrap**. Walk-through panel shows each tenor solved out one-by-one with the math.
5. **`/dashboard/bonds/forward-rates`** — derive forwards from the spot curve.
   - Spot+forward overlay chart. Multi-period `f(T₁, T₂)` calculator. Arbitrage equivalence demo.
6. **`/dashboard/rates/curve`** — the capstone.
   - Toggle **Par / Spot / Forward**. **10Y–2Y spread badge.** Hit **Play** on the historical scrubber to animate the past year of curves.
   - Scroll down to the collapsible **Bootstrap walk-through** — the live version of step 4.

### 3 · Equity & valuation — 2 minutes

| Where | Talking point |
|---|---|
| `/dashboard/screener` | Multi-filter screener, click any row → company profile. |
| `/dashboard/stocks/AAPL` | Live Yahoo + SEC filings. Show the analyst-rating card and the financial statements tabs. |
| `/dashboard/valuation/dcf` | Onboarding panel: Bull / Base / Bear presets. Click **Bull**. The implied-price summary appears above the FCF table. **Football field chart** at the bottom. |
| `/dashboard/valuation/comps` | Add a custom peer (e.g. **NVDA**) → cross-sector badge appears. Clickable peer rows. |

### 4 · Options & risk — 1 minute

| Where | Talking point |
|---|---|
| `/dashboard/options` | Page-level symbol input — type `MSFT`, hit Load. Every tab updates. |
| Switch to **Black-Scholes** tab | Click **"Auto-fill from MSFT"** — pulls live spot, 30-day realized vol, 3M Treasury rate. |
| Switch to **IV Surface** tab | Heatmap rebuilds for MSFT (the original AAPL-hardcode bug, now fixed). |
| `/dashboard/risk/monte-carlo` | Run a simulation. Fan chart with percentile bands + sample paths. Probability-of-target stat card. |

### 5 · Portfolio — 1 minute

| Where | Talking point |
|---|---|
| `/dashboard/portfolio` → create or open a portfolio | Holdings, sector allocation, transaction log. |
| Add a buy, then a sell on the same ticker | Tax-Lot Panel materializes — open lots + realized gains, FIFO/LIFO/avg toggle, long-term vs. short-term split. |
| Record a dividend | Dividend Tracker tallies trailing-12m per share + lifetime income. |

### 6 · Wrap-up — 30 seconds

- **Stack diagram** in your head: Next.js 16 / TypeScript / Tailwind v4 / Recharts / TanStack Query / Vitest. **Live data** from FRED, Yahoo Finance, SEC EDGAR. **Docker** + **GitHub Actions CI**.
- **307 unit tests** pass. **Multi-stage Docker image** ~330MB, runs on Alpine, non-root user.
- **Deferred** (be honest): real auth backend, server-side observability, real load testing — flagged in the README's production-hardening table.

---

## Backup demo paths (if something breaks)

| If this dies | Show this instead |
|---|---|
| Live FRED is down | The bootstrap page in **Manual** mode — same math, no network dependency. |
| Yahoo rate-limits | The `DataSourceBadge` switches to "DEMO_FALLBACK" automatically; point at the badge as proof of graceful degradation. |
| Docker won't boot | `npm run dev` on port 3000. |
| Browser misbehaves | All tooling is server-rendered; refreshing the tab restores state. |

---

## Slide outline (one page)

1. **What GP-1 asked for** — 12 modules across equity, fixed income, valuation, risk, options.
2. **What this is** — full-stack Next.js financial-analytics platform with live data integration.
3. **Live demo** — follow the walk-through above (sections 1–6).
4. **Stack** — Next 16 + TypeScript + Tailwind + Recharts + Zustand + TanStack Query, Vitest, Docker, CI.
5. **Data sources** — FRED Treasury (free), Yahoo Finance (free), SEC EDGAR (free). Provenance badges on every page.
6. **What was deferred** — auth backend, observability, real load test. README has the full punch list.
7. **Numbers** — 307 unit tests, 62 routes, ~330MB Docker image, sub-15ms p95 warm-cache latency.
8. **Q&A.**
