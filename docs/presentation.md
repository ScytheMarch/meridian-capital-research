# Meridian Capital Research — Class Presentation Script

**Goal:** ~10 minutes. Open warm (homepage + team for laughs), spend the middle on the analytics that show real engineering, close on the contact page.

**Tech you don't need to mention:** TypeScript, Tailwind, Recharts, TanStack Query, Vitest, Docker, GitHub Actions. Save those for Q&A.

**Tech you SHOULD mention:** live FRED Treasury data, live Yahoo Finance, live SEC EDGAR. Every number on the dashboard is real.

---

## 0 — Before you start

- **Open the browser to `localhost:3000` (or `localhost:3001` if Docker is up)**, on the homepage, with the dashboard tab queued in another window.
- **Have `/team`, `/dashboard`, `/dashboard/screener`, `/dashboard/rates/curve`, `/dashboard/rates/relative-value`, `/dashboard/bonds/pricer`, and `/contact` already loaded** in tabs so transitions are instant — nothing kills momentum like a 12-second cold-load on the relative-value drill-down.
- **Have one bond's CUSIP in your back pocket** for the relative-value drill-down (e.g. `912810SV1` or whichever row catches your eye on the Mispricings table).

---

## 1 — Homepage (≈ 60 seconds, opens warm)

> "This is Meridian Capital Research. The whole thing is built around one idea: institutional-quality research should be transparent end-to-end. Every model on this site shows its inputs, its math, and its sources."

**What to point at:**

- The **hero** + **tagline** ("Precision Analytics. Informed Conviction.")
- The **live ticker tape** scrolling at the top — that's pulling from Yahoo Finance every few minutes.
- The **"BETA" pill** in the navbar — disclosure that this is a build, not a finished firm.
- Scroll down so they see the **featured research / commentary cards**, each badged "Sample · illustrative only" — be honest up front: those write-ups are samples; the analytics are real.

**Transition line:** "Before I show you any of the math, let me introduce the team."

---

## 2 — Team (≈ 60 seconds, biggest laugh)

Click **Team** in the nav.

> "We're a small shop."

Click **Zelma Renee March** first.

> "Zelma is our Senior Vibe Officer. She covers gravity verification, sunbeam yield curves, and dog surveillance. Her main contribution to the firm is knocking things off desks during morning meetings."

Click **Babi Princess Daphne**.

> "Babi runs the K-9 Vigilance desk. Her primary mandate is shadowing my girlfriend everywhere she goes — including three steps into the bathroom before realizing she wasn't invited."

Click **yourself**.

> "And then there's me, Cash Cosby — I'm studying Personal Financial Planning at Western Kentucky. I built this platform to anchor the classroom theory in real markets — to see what a textbook DCF looks like when the WACC inputs come straight out of an actual 10-K, and what a bootstrapped yield curve feels like when the par yields are this morning's."

**Transition line:** "Now let me show you what's actually inside."

---

## 3 — Dashboard home (≈ 30 seconds)

Click **Launch Platform** or jump to `/dashboard`.

> "This is the dashboard — every dashboard module is built on real data. The screener pulls from Yahoo, the bond tools pull from FRED, the company filings come from the SEC EDGAR XBRL feed. No mock data anywhere on this surface."

Point out the **sidebar groupings**: Markets · Portfolio · Rates & Fixed Income · Valuation · Risk · Options · Settings.

**Transition line:** "Let me show you the screener first — it's the simplest piece."

---

## 4 — Stock Screener (≈ 90 seconds)

Click **Screener**.

> "142 live stocks pulled from Yahoo's preset screeners — gainers, losers, most actives, growth tech, undervalued large-caps. You can filter by market cap, P/E, dividend yield, beta, sector, anything in this row."

Click any **preset chip** (Value Stocks / High Dividend / Growth Leaders / Momentum Picks).

> "These are convenience presets — clicking 'High Dividend' filters to anything yielding above 3%."

Click into a stock — say **AGNC** (or whatever's at the top of "High Dividend").

> "This is the company profile — live price, market cap, dividend yield, P/E, day range, 52-week range. The price chart goes back five years from Yahoo. Below it: company description, executive team, sector classification, recent SEC filings — every 10-K, 10-Q, 8-K, scraped straight from EDGAR's XBRL feed."

Scroll down briefly so they see the **financial statements** + **analyst ratings** + **earnings history**.

**Transition line:** "Equities are the simple part. The interesting math is on the fixed-income side."

---

## 5 — Rates & Fixed Income (≈ 4 minutes — the headline)

This is the section that proves the engineering. Take your time.

### 5a — Yield Curve (`/dashboard/rates/curve`) · 60s

> "This is the live U.S. Treasury yield curve, sourced from FRED's Constant Maturity series — DGS1MO through DGS30. Updated every business day at 3:30 PM Eastern."

Toggle the **Par / Spot / Forward** overlays.

> "Par yields are the rates the Treasury actually quotes. Spot rates are the implied zero-coupon rates I bootstrapped from those par yields. Forward rates are the implied future rates that no-arbitrage demands. Everyone in finance uses these three views — most platforms only show you one."

Hit **Play** on the historical scrubber.

> "And this animates the curve back through the past year. Watch the inversion at the start, then the steepening as the 2-year prices in rate cuts."

### 5b — Bootstrapper (`/dashboard/bonds/bootstrap`) · 90s

This is where the math gets visible.

> "Here's how the spot curve gets built. I take the 10 par yields from FRED — left side — and bootstrap them step-by-step into spot rates."

Click **Live Treasury** toggle to make sure it's pre-filled.

> "The bootstrap walks tenor by tenor. The first one is direct: a 6-month bond's par yield equals its spot yield. The 1-year bond pays one coupon at 6 months and the principal at 1 year — so I take its price, subtract the present value of that 6-month coupon (discounted at the 6-month spot I just solved), and back out the 1-year discount factor. Then I keep going: 2-year uses the 6-month and 1-year I already know, 3-year uses 6-month, 1-year, 2-year, and so on out to 30 years."

Click any **step card** to expand it — it shows the actual arithmetic.

**Aside (optional, only if asked):** the math gets fragile at the long end because there's a 10-year gap between the 10-year and 20-year nodes. Real institutional shops use cubic splines or Nelson-Siegel for a smoother fit. This shop uses log-linear discount-factor interpolation — same idea, simpler implementation.

### 5c — Relative Value drill-down (`/dashboard/rates/relative-value`) · 90s — **the wow moment**

> "This is the page I'm proudest of. It takes every Treasury security trading right now — about 130 of them — and asks: is each one rich or cheap relative to where the curve says it should be?"

Point at the **scatter plot** + the **Mispricings table** below.

> "Red dots above the line are rich, green dots below are cheap. The richest bond on the screen right now is …"

Click the row with the largest negative spread.

> "And here's where it gets interesting. Click the row, and the entire repricing chain unfolds for that one specific security."

Walk them through the six sections that drop in:

1. **Identity** — CUSIP, coupon, maturity, observed price, observed YTM.
2. **Curve mini-chart** — "This bond matures in 25.7 years. Here's where it sits on the live curve."
3. **Bootstrap walk-through** — "These two nodes bracket your bond's maturity. They're pre-expanded — the rest are collapsed because you don't care about them right now."
4. **Interpolation card** — "This is how I derived a yield for *your bond's exact maturity*, not 25 or 30 — log-linear discount-factor interpolation between the two bracketing nodes."
5. **Repricing card** — click to expand the cash-flow table. "Now I discount each of the bond's coupon cash flows at the corresponding spot rate from the curve, and the sum is the fitted price."
6. **Verdict** — observed vs fitted, the dollar gap, the basis-point spread, and a plain-English read of likely cause.

> "This single panel ties together five separate calculators — yield curve, bootstrapping, interpolation, bond pricing, rich-cheap analysis — for one specific live security. You can do this for any of the 130 bonds on the table."

**Transition line:** "Last thing — we've got valuation tools too."

---

## 6 — DCF / Comps / Options / Monte Carlo (≈ 60 seconds, fast pass)

Click through quickly. Don't dwell on each one.

> "There's a full DCF model — pick one of the bull/base/bear presets and it builds the projection. Comps lets you add custom peer tickers. Options has Black-Scholes pricing with all the Greeks and a live IV surface. Monte Carlo simulates GBM with VaR, CVaR, and probability-of-target. Every one of those modules has the same plain-English explainer system at the top — what it is, why it matters, how to read it."

---

## 7 — Contact (≈ 60 seconds, the close)

Click **Contact** or `/contact`.

> "And that's it. The contact form here is real — submissions go through Resend and land in my actual inbox with the visitor's email set as Reply-To, so I can reply directly. Everything you've seen on this site is honestly built: the math is correct, the data is live, the disclosure is up front, and the cat is named Zelma."

**Pause for laughs. End there.**

---

## What's deferred (only mention if asked)

If someone asks "what would you add next?" — the README's production-hardening table has the answer:

- **Auth backend** — Google OAuth or Supabase. The login pages exist but aren't wired to a real provider; we're honest about that with a "Demo mode" notice.
- **Server-side observability** — Sentry for client errors, pino for structured server logs.
- **Real load test** — k6 against the deployed Docker container with an SLO target.
- **FRED parser refactor** — the curve animation cold-fetches each date's data separately; a batched server endpoint would drop the 12-second first-load to under 3.

---

## Q&A — likely questions

| Question | Short answer |
|---|---|
| "Where does the data actually come from?" | FRED for Treasury yields, Yahoo Finance for equities/options, SEC EDGAR for filings. Every page that displays live data carries a provenance badge with timestamp + freshness state. |
| "What if a data source goes down?" | Each provider has a fallback chain — cache → secondary source → sample data. The badge visibly degrades to `DEMO_FALLBACK` so we never silently lie about the source. |
| "Why was the 0.25-year spot rate weird?" | The standard par-yield bootstrap formula assumes a coupon bond. A 3-month tenor is a discount bill — no coupons before maturity. We use the money-market simplification (`P = 100 / (1 + r·t)`) for sub-coupon-period instruments. |
| "Why does the 20-year spot look high?" | The bootstrap interpolates discount factors between known nodes, and there's a 10-year gap between the 10-year and 20-year par yields. Log-linear interpolation creates a hump. Production shops use cubic splines or Nelson-Siegel. |
| "How long did this take?" | A few weeks of focused work — most of it in the rates pipeline (six interlinked tools sharing one bond's state) and the explainer system (every module gets a What/Why/How card and tooltip on every input). |
| "Is the code on GitHub?" | github.com/ScytheMarch. Open-source, MIT-style. |

---

## Pre-show checklist

- [ ] `/team` — Zelma + Babi + me, all three photos load
- [ ] `/dashboard/screener` — beta column populated, sector column populated
- [ ] `/dashboard/rates/curve` — date scrubber works, Play animates
- [ ] `/dashboard/rates/relative-value` — clicking a row expands the drill-down
- [ ] `/dashboard/bonds/bootstrap` — 0.25Y spot reads ~3.75%, not 7.59%
- [ ] `/dashboard/options` — symbol field accepts MSFT, IV surface rebuilds
- [ ] `/contact` — phone shows `(270) 555-0182`, email shows `research@meridiancap.com`, HQ shows `Bowling Green, Kentucky`
- [ ] Browser tab shows the M favicon (not Next's "N")
- [ ] Beta pill visible on home + dashboard
- [ ] Test contact form submission lands in cosbycash@icloud.com (it's wired and verified)

---

## How to convert this to PDF

Quickest path:

1. **VS Code** — open this file, install "Markdown PDF" extension if you don't have it, right-click in the editor, "Markdown PDF: Export (pdf)". Done.
2. **Browser** — open this file in any Markdown previewer (`code --command markdown.showPreview`), File → Print → "Save as PDF".
3. **Pandoc** if installed — `pandoc docs/presentation.md -o presentation.pdf --pdf-engine=wkhtmltopdf`.
