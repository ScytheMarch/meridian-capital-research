/**
 * Glossary — single source of truth for the public `/glossary` route AND
 * the dashboard's `<InfoTip learnMoreSlug=…>` deep links. Each entry gets
 * one plain-language sentence; a separate editorial pass adds depth later.
 *
 * Categories mirror the dashboard sections so the public glossary can be
 * filtered/grouped consistently.
 */

export type GlossaryCategory =
  | "fixed-income"
  | "equity-valuation"
  | "risk-returns"
  | "options"
  | "macro"
  | "general";

export interface GlossaryEntry {
  /** Canonical term (display label). */
  term: string;
  /** URL-safe anchor — used as `/glossary#<slug>`. */
  slug: string;
  /** One-sentence plain-language definition. */
  definition: string;
  /** Optional short list of related slugs to cross-link. */
  related?: string[];
  category: GlossaryCategory;
}

export const glossary: GlossaryEntry[] = [
  // ── Fixed Income ─────────────────────────────────────────────────────────
  {
    term: "Yield to Maturity (YTM)",
    slug: "yield-to-maturity",
    definition:
      "The total annualized return you earn if you buy a bond at today's price and hold it until it pays back the face value — essentially the bond's IRR.",
    related: ["bond-price", "coupon-rate", "face-value"],
    category: "fixed-income",
  },
  {
    term: "Coupon Rate",
    slug: "coupon-rate",
    definition:
      "The fixed interest rate the bond pays each year on its face value, expressed as a percentage. A 5% coupon on $1,000 face pays $50 a year.",
    category: "fixed-income",
  },
  {
    term: "Face Value (Par Value)",
    slug: "face-value",
    definition:
      "The dollar amount the bond's issuer promises to pay back at maturity, typically $1,000 for U.S. corporate and Treasury notes.",
    category: "fixed-income",
  },
  {
    term: "Maturity",
    slug: "maturity",
    definition:
      "The date when the bond's face value is repaid. A '10-year bond' issued today matures ten years from now.",
    category: "fixed-income",
  },
  {
    term: "Bond Price",
    slug: "bond-price",
    definition:
      "The present value of all the bond's future cash flows (coupons + face value) discounted at the yield to maturity.",
    related: ["yield-to-maturity", "clean-price", "dirty-price"],
    category: "fixed-income",
  },
  {
    term: "Clean Price",
    slug: "clean-price",
    definition:
      "The bond's quoted price excluding accrued interest. This is the headline price you usually see in market reports.",
    related: ["dirty-price", "accrued-interest"],
    category: "fixed-income",
  },
  {
    term: "Dirty Price",
    slug: "dirty-price",
    definition:
      "The full price you actually pay to buy a bond, including accrued interest since the last coupon payment.",
    related: ["clean-price", "accrued-interest"],
    category: "fixed-income",
  },
  {
    term: "Accrued Interest",
    slug: "accrued-interest",
    definition:
      "Interest that has built up between coupon dates. The buyer pays it to the seller so the next full coupon goes to the new owner.",
    category: "fixed-income",
  },
  {
    term: "Premium Bond",
    slug: "premium-bond",
    definition:
      "A bond trading above its face value, which happens when its coupon rate is higher than current market yields.",
    category: "fixed-income",
  },
  {
    term: "Discount Bond",
    slug: "discount-bond",
    definition:
      "A bond trading below its face value, which happens when its coupon rate is lower than current market yields.",
    category: "fixed-income",
  },
  {
    term: "Par Bond",
    slug: "par-bond",
    definition:
      "A bond whose price exactly equals its face value, which happens when its coupon rate matches its yield.",
    category: "fixed-income",
  },
  {
    term: "Spot Rate (Zero Rate)",
    slug: "spot-rate",
    definition:
      "The yield on a bond that pays no coupons — only one cash flow at maturity. Spot rates are the building blocks for pricing any bond.",
    related: ["par-yield", "forward-rate", "bootstrapping"],
    category: "fixed-income",
  },
  {
    term: "Par Yield",
    slug: "par-yield",
    definition:
      "The coupon rate that would make a freshly-issued bond trade exactly at par. Treasury 'par yields' are what most yield-curve charts plot.",
    related: ["spot-rate", "yield-curve"],
    category: "fixed-income",
  },
  {
    term: "Forward Rate",
    slug: "forward-rate",
    definition:
      "An interest rate agreed today for a loan that starts later — implied by no-arbitrage between today's spot rates of different maturities.",
    related: ["spot-rate", "yield-curve"],
    category: "fixed-income",
  },
  {
    term: "Yield Curve",
    slug: "yield-curve",
    definition:
      "A plot of interest rates against time-to-maturity. The shape (steep, flat, inverted) is the bond market's forecast of growth and Fed policy.",
    related: ["par-yield", "spot-rate", "forward-rate", "inverted-yield-curve"],
    category: "fixed-income",
  },
  {
    term: "Inverted Yield Curve",
    slug: "inverted-yield-curve",
    definition:
      "When short-term yields are higher than long-term yields. Historically, U.S. yield-curve inversions have preceded every recession since 1955.",
    category: "fixed-income",
  },
  {
    term: "Steep Yield Curve",
    slug: "steep-yield-curve",
    definition:
      "A yield curve where long-term rates are well above short-term rates, typically signaling expectations of growth and rising inflation.",
    category: "fixed-income",
  },
  {
    term: "Flat Yield Curve",
    slug: "flat-yield-curve",
    definition:
      "A yield curve where rates across maturities are similar — usually a transition signal between expansion and contraction.",
    category: "fixed-income",
  },
  {
    term: "Bootstrapping",
    slug: "bootstrapping",
    definition:
      "An iterative procedure for stripping out spot rates one tenor at a time from observed par yields, starting at the shortest maturity.",
    related: ["spot-rate", "par-yield"],
    category: "fixed-income",
  },
  {
    term: "Discount Factor",
    slug: "discount-factor",
    definition:
      "The present-value multiplier for a single dollar received at a future date. It encodes the spot rate and the time to that date.",
    related: ["spot-rate", "bond-price"],
    category: "fixed-income",
  },
  {
    term: "Macaulay Duration",
    slug: "macaulay-duration",
    definition:
      "The weighted-average time until a bond's cash flows arrive, weighted by their present value. Reported in years.",
    related: ["modified-duration", "convexity"],
    category: "fixed-income",
  },
  {
    term: "Modified Duration",
    slug: "modified-duration",
    definition:
      "The percentage price change of a bond for a 1% change in yield. A modified duration of 7 means a 1% yield rise drops the bond's price by ~7%.",
    related: ["macaulay-duration", "convexity", "dv01"],
    category: "fixed-income",
  },
  {
    term: "Effective Duration",
    slug: "effective-duration",
    definition:
      "Duration computed numerically by shifting yields up and down a small amount — used for bonds with embedded options where the cash flows can change.",
    category: "fixed-income",
  },
  {
    term: "Dollar Duration",
    slug: "dollar-duration",
    definition:
      "The dollar change in a bond's price for a 1% change in yield. Modified duration × current price.",
    category: "fixed-income",
  },
  {
    term: "Convexity",
    slug: "convexity",
    definition:
      "The curvature of a bond's price-yield relationship. Adding convexity to a duration-only estimate captures the bend the straight-line approximation misses.",
    related: ["modified-duration"],
    category: "fixed-income",
  },
  {
    term: "DV01 (PV01)",
    slug: "dv01",
    definition:
      "The dollar value of one basis point — the dollar price change of a bond for a 1bp (0.01%) move in yield.",
    related: ["modified-duration"],
    category: "fixed-income",
  },
  {
    term: "Treasury Bill (T-Bill)",
    slug: "t-bill",
    definition:
      "A short-term U.S. government debt security maturing in one year or less, sold at a discount and paying face value at maturity (no coupons).",
    related: ["bank-discount-yield", "bond-equivalent-yield"],
    category: "fixed-income",
  },
  {
    term: "Treasury Note",
    slug: "treasury-note",
    definition:
      "A U.S. government coupon-paying debt security with maturities from 2 to 10 years.",
    category: "fixed-income",
  },
  {
    term: "Treasury Bond",
    slug: "treasury-bond",
    definition:
      "A U.S. government coupon-paying debt security with maturities of 20 or 30 years.",
    category: "fixed-income",
  },
  {
    term: "Bank Discount Yield",
    slug: "bank-discount-yield",
    definition:
      "The conventional T-Bill yield quote: discount × (360 / days). Understates the true return because it uses a 360-day year and the face value, not the price.",
    related: ["bond-equivalent-yield", "money-market-yield", "t-bill"],
    category: "fixed-income",
  },
  {
    term: "Bond Equivalent Yield (BEY)",
    slug: "bond-equivalent-yield",
    definition:
      "A T-Bill yield restated on a 365-day basis using price (not face) — apples-to-apples comparable to coupon-bond yields.",
    related: ["bank-discount-yield"],
    category: "fixed-income",
  },
  {
    term: "Money Market Yield",
    slug: "money-market-yield",
    definition:
      "T-Bill yield computed on a 360-day basis using price — the rate quoted in the money markets.",
    category: "fixed-income",
  },
  {
    term: "CUSIP",
    slug: "cusip",
    definition:
      "A 9-character ID assigned to U.S. and Canadian financial securities for clearing and settlement.",
    category: "fixed-income",
  },
  {
    term: "Coupon Frequency",
    slug: "coupon-frequency",
    definition:
      "How often the bond pays interest each year. U.S. Treasuries and most corporates pay semi-annually (twice a year).",
    category: "fixed-income",
  },

  // ── Equity / Valuation ───────────────────────────────────────────────────
  {
    term: "Market Capitalization",
    slug: "market-cap",
    definition:
      "The total market value of a company's shares — share price × shares outstanding.",
    category: "equity-valuation",
  },
  {
    term: "P/E Ratio",
    slug: "pe-ratio",
    definition:
      "Price-to-Earnings: how many dollars investors pay per dollar of annual earnings. Lower can mean cheap; high can mean fast-growing.",
    related: ["peg-ratio", "ps-ratio", "comps"],
    category: "equity-valuation",
  },
  {
    term: "P/B Ratio",
    slug: "pb-ratio",
    definition:
      "Price-to-Book: market value of equity divided by accounting book value. Useful for asset-heavy firms like banks.",
    category: "equity-valuation",
  },
  {
    term: "P/S Ratio",
    slug: "ps-ratio",
    definition:
      "Price-to-Sales: market cap divided by revenue. Used for unprofitable companies where P/E doesn't work.",
    category: "equity-valuation",
  },
  {
    term: "EV/EBITDA",
    slug: "ev-ebitda",
    definition:
      "Enterprise value divided by EBITDA. The default cross-industry valuation multiple — strips out capital structure and tax differences.",
    related: ["enterprise-value", "ebitda", "comps"],
    category: "equity-valuation",
  },
  {
    term: "EV/Revenue",
    slug: "ev-revenue",
    definition:
      "Enterprise value divided by revenue. Used for companies that aren't yet profitable but generate growing sales.",
    category: "equity-valuation",
  },
  {
    term: "PEG Ratio",
    slug: "peg-ratio",
    definition:
      "P/E divided by earnings growth rate. Below 1 is often considered cheap relative to growth; over 2 is rich.",
    category: "equity-valuation",
  },
  {
    term: "Dividend Yield",
    slug: "dividend-yield",
    definition:
      "Annual dividends per share divided by share price. The yearly cash return from holding a stock, before any price change.",
    category: "equity-valuation",
  },
  {
    term: "ROE (Return on Equity)",
    slug: "roe",
    definition:
      "Net income divided by shareholders' equity. How efficiently a company turns owners' capital into profit.",
    category: "equity-valuation",
  },
  {
    term: "ROA (Return on Assets)",
    slug: "roa",
    definition:
      "Net income divided by total assets. How efficiently a company turns its asset base into profit.",
    category: "equity-valuation",
  },
  {
    term: "Operating Margin",
    slug: "operating-margin",
    definition:
      "Operating income divided by revenue. The share of each sales dollar that survives operating costs but before interest and taxes.",
    category: "equity-valuation",
  },
  {
    term: "Net Margin",
    slug: "net-margin",
    definition:
      "Net income divided by revenue. The share of each sales dollar that becomes bottom-line profit after everything.",
    category: "equity-valuation",
  },
  {
    term: "EPS (Earnings Per Share)",
    slug: "eps",
    definition:
      "Net income divided by shares outstanding. The chunk of profit attributable to each share.",
    category: "equity-valuation",
  },
  {
    term: "Free Cash Flow (FCF)",
    slug: "fcf",
    definition:
      "Cash from operations minus capital expenditure — the cash a business actually has left over to pay debt, dividends, or reinvest.",
    related: ["dcf", "ebitda"],
    category: "equity-valuation",
  },
  {
    term: "EBITDA",
    slug: "ebitda",
    definition:
      "Earnings Before Interest, Taxes, Depreciation, Amortization. A rough proxy for operating cash generation that ignores capital structure.",
    category: "equity-valuation",
  },
  {
    term: "EBIT",
    slug: "ebit",
    definition:
      "Earnings Before Interest and Taxes. EBITDA minus depreciation and amortization — closer to actual operating profit.",
    category: "equity-valuation",
  },
  {
    term: "Working Capital",
    slug: "working-capital",
    definition:
      "Current assets minus current liabilities. Growing working capital ties up cash; shrinking it releases cash.",
    category: "equity-valuation",
  },
  {
    term: "Capex (Capital Expenditure)",
    slug: "capex",
    definition:
      "Money spent on long-lived assets like factories, servers, or equipment. Subtracted from operating cash flow to get free cash flow.",
    category: "equity-valuation",
  },
  {
    term: "Enterprise Value",
    slug: "enterprise-value",
    definition:
      "Market cap + debt − cash. The total price to acquire the business, ignoring how it's financed.",
    related: ["ev-ebitda"],
    category: "equity-valuation",
  },
  {
    term: "WACC",
    slug: "wacc",
    definition:
      "Weighted Average Cost of Capital — the blended cost of a firm's equity and debt, weighted by their share of capital. The discount rate in DCF.",
    related: ["dcf", "cost-of-equity", "cost-of-debt", "capm"],
    category: "equity-valuation",
  },
  {
    term: "Cost of Equity",
    slug: "cost-of-equity",
    definition:
      "The return shareholders demand for taking on the firm's risk. Usually estimated with CAPM: risk-free rate + β × equity risk premium.",
    related: ["capm", "wacc"],
    category: "equity-valuation",
  },
  {
    term: "Cost of Debt",
    slug: "cost-of-debt",
    definition:
      "The interest rate the firm pays to borrow, after tax (because interest is tax-deductible).",
    related: ["wacc"],
    category: "equity-valuation",
  },
  {
    term: "CAPM",
    slug: "capm",
    definition:
      "Capital Asset Pricing Model. Estimates required equity return as risk-free rate + beta × (market return − risk-free rate).",
    related: ["beta", "risk-free-rate", "equity-risk-premium"],
    category: "equity-valuation",
  },
  {
    term: "Risk-Free Rate",
    slug: "risk-free-rate",
    definition:
      "The yield on a default-free security (typically a U.S. Treasury) used as the baseline 'no-risk' return in CAPM and Black-Scholes.",
    category: "equity-valuation",
  },
  {
    term: "Equity Risk Premium",
    slug: "equity-risk-premium",
    definition:
      "The extra return investors demand to hold stocks rather than risk-free Treasuries — historically 4–6% in the U.S.",
    category: "equity-valuation",
  },
  {
    term: "Terminal Value",
    slug: "terminal-value",
    definition:
      "The value of all cash flows beyond an explicit forecast window, captured as a single lump sum. Often the majority of a DCF.",
    related: ["perpetuity-growth", "exit-multiple", "dcf"],
    category: "equity-valuation",
  },
  {
    term: "Perpetuity Growth Method",
    slug: "perpetuity-growth",
    definition:
      "A way to compute terminal value: assume cash flows grow forever at a constant rate g; TV = FCF×(1+g)/(WACC−g). g is usually 2–3%.",
    category: "equity-valuation",
  },
  {
    term: "Exit Multiple",
    slug: "exit-multiple",
    definition:
      "An alternative way to compute terminal value: assume the business is sold at a multiple (e.g. 12× EBITDA) at the end of the forecast.",
    category: "equity-valuation",
  },
  {
    term: "DCF (Discounted Cash Flow)",
    slug: "dcf",
    definition:
      "Value a business by projecting future free cash flows and discounting them back at WACC, then adding a terminal value.",
    related: ["wacc", "fcf", "terminal-value"],
    category: "equity-valuation",
  },
  {
    term: "Comparable Company Analysis (Comps)",
    slug: "comps",
    definition:
      "Value a business by looking at multiples (P/E, EV/EBITDA…) of similar public companies and applying the median to the target.",
    related: ["ev-ebitda", "pe-ratio"],
    category: "equity-valuation",
  },
  {
    term: "Football Field Chart",
    slug: "football-field",
    definition:
      "A horizontal-bar valuation summary showing the implied price range from each method (DCF, comps, precedents) side-by-side.",
    category: "equity-valuation",
  },

  // ── Risk / Returns ───────────────────────────────────────────────────────
  {
    term: "Volatility (σ)",
    slug: "volatility",
    definition:
      "The standard deviation of returns, annualized. Higher means a stock's price swings more — used as the σ input in Black-Scholes.",
    category: "risk-returns",
  },
  {
    term: "Beta",
    slug: "beta",
    definition:
      "How much a stock moves with the broader market. Beta of 1.5 means the stock typically moves 1.5× the market's move.",
    category: "risk-returns",
  },
  {
    term: "Alpha",
    slug: "alpha",
    definition:
      "The portion of return that can't be explained by market exposure (beta) — i.e. the value a manager or strategy actually adds.",
    category: "risk-returns",
  },
  {
    term: "Sharpe Ratio",
    slug: "sharpe-ratio",
    definition:
      "Risk-adjusted return: (return − risk-free rate) ÷ volatility. Higher is better; 1+ is solid, 2+ is excellent.",
    category: "risk-returns",
  },
  {
    term: "Sortino Ratio",
    slug: "sortino-ratio",
    definition:
      "Like Sharpe but only penalizes downside volatility. Useful when upside swings shouldn't count as 'risk'.",
    category: "risk-returns",
  },
  {
    term: "Maximum Drawdown",
    slug: "max-drawdown",
    definition:
      "The largest peak-to-trough loss in a strategy's history. Tells you the worst pain a holder would have endured.",
    category: "risk-returns",
  },
  {
    term: "CAGR",
    slug: "cagr",
    definition:
      "Compound Annual Growth Rate — the smoothed yearly return that takes you from start value to end value.",
    category: "risk-returns",
  },
  {
    term: "Value at Risk (VaR)",
    slug: "var",
    definition:
      "The dollar loss you wouldn't expect to exceed on a typical bad day. '95% 1-day VaR of $1M' means losses bigger than $1M happen one day in twenty.",
    related: ["cvar", "monte-carlo"],
    category: "risk-returns",
  },
  {
    term: "CVaR (Expected Shortfall)",
    slug: "cvar",
    definition:
      "The average loss on the days that are worse than VaR. Captures tail-risk severity that VaR alone hides.",
    related: ["var"],
    category: "risk-returns",
  },
  {
    term: "Monte Carlo Simulation",
    slug: "monte-carlo",
    definition:
      "Run thousands of randomized scenarios to map the full distribution of possible outcomes, instead of relying on a single point estimate.",
    related: ["var", "volatility"],
    category: "risk-returns",
  },

  // ── Options ──────────────────────────────────────────────────────────────
  {
    term: "Call Option",
    slug: "call-option",
    definition:
      "A contract giving the buyer the right (not obligation) to buy the underlying at the strike price by expiration. Profits if the stock rises.",
    related: ["put-option", "strike-price"],
    category: "options",
  },
  {
    term: "Put Option",
    slug: "put-option",
    definition:
      "A contract giving the buyer the right (not obligation) to sell the underlying at the strike price by expiration. Profits if the stock falls.",
    related: ["call-option", "strike-price"],
    category: "options",
  },
  {
    term: "Strike Price (K)",
    slug: "strike-price",
    definition:
      "The price at which an option holder can buy (call) or sell (put) the underlying. The 'K' in Black-Scholes formulas.",
    category: "options",
  },
  {
    term: "Underlying Price (S)",
    slug: "underlying-price",
    definition:
      "The current market price of the asset the option is on. The 'S' in Black-Scholes — for an Apple option, today's AAPL price.",
    category: "options",
  },
  {
    term: "Implied Volatility (IV)",
    slug: "implied-volatility",
    definition:
      "The volatility number that, when plugged into Black-Scholes, makes the model's price match the option's market price.",
    related: ["volatility", "black-scholes"],
    category: "options",
  },
  {
    term: "Black-Scholes",
    slug: "black-scholes",
    definition:
      "The classic formula for pricing European options from five inputs: stock price, strike, time, risk-free rate, and volatility.",
    related: ["implied-volatility", "delta"],
    category: "options",
  },
  {
    term: "Delta",
    slug: "delta",
    definition:
      "How much an option's price moves for a $1 move in the underlying. A 0.50 delta call rises $0.50 when the stock rises $1.",
    category: "options",
  },
  {
    term: "Gamma",
    slug: "gamma",
    definition:
      "The rate of change of delta. High gamma means the option's directional exposure shifts quickly as the stock moves.",
    category: "options",
  },
  {
    term: "Theta",
    slug: "theta",
    definition:
      "Time decay — how much value the option loses per day, all else equal. Long options are short theta.",
    category: "options",
  },
  {
    term: "Vega",
    slug: "vega",
    definition:
      "How much the option price moves for a 1-percentage-point change in implied volatility. Long options are long vega.",
    category: "options",
  },
  {
    term: "Rho",
    slug: "rho",
    definition:
      "How much the option price moves for a 1-percentage-point change in the risk-free rate. Usually small relative to delta or vega.",
    category: "options",
  },
  {
    term: "In-the-Money (ITM)",
    slug: "itm",
    definition:
      "An option that would be profitable to exercise right now: call with stock above strike, or put with stock below strike.",
    category: "options",
  },
  {
    term: "At-the-Money (ATM)",
    slug: "atm",
    definition:
      "An option whose strike is roughly equal to the current stock price.",
    category: "options",
  },
  {
    term: "Out-of-the-Money (OTM)",
    slug: "otm",
    definition:
      "An option that would be worthless to exercise right now: call with strike above stock, or put with strike below stock.",
    category: "options",
  },
  {
    term: "Open Interest",
    slug: "open-interest",
    definition:
      "The number of option contracts currently held open across the market — a measure of how many bets are live on that strike/expiry.",
    category: "options",
  },
  {
    term: "Put-Call Parity",
    slug: "put-call-parity",
    definition:
      "A no-arbitrage identity linking call and put prices on the same strike: C − P = S − K·e^(−rT). Used to spot mispricings.",
    category: "options",
  },
  {
    term: "Covered Call",
    slug: "covered-call",
    definition:
      "Owning the stock and selling a call against it. Caps upside in exchange for premium income.",
    category: "options",
  },
  {
    term: "Protective Put",
    slug: "protective-put",
    definition:
      "Owning the stock and buying a put as insurance against a price drop.",
    category: "options",
  },
  {
    term: "Straddle",
    slug: "straddle",
    definition:
      "Buying a call AND a put at the same strike — a bet that the stock moves a lot, in either direction.",
    category: "options",
  },
  {
    term: "Strangle",
    slug: "strangle",
    definition:
      "Like a straddle, but the call strike is above and the put strike is below — cheaper, but needs a bigger move to pay off.",
    category: "options",
  },
  {
    term: "Bull Call Spread",
    slug: "bull-call-spread",
    definition:
      "Buy a call and sell a higher-strike call. Bullish, capped upside, lower cost than a naked long call.",
    category: "options",
  },
  {
    term: "Bear Put Spread",
    slug: "bear-put-spread",
    definition:
      "Buy a put and sell a lower-strike put. Bearish, capped downside profit, lower cost than a naked long put.",
    category: "options",
  },
  {
    term: "Iron Condor",
    slug: "iron-condor",
    definition:
      "Sell an OTM call spread AND an OTM put spread. Profits if the stock stays in a range — a bet against volatility.",
    category: "options",
  },

  // ── Macro ────────────────────────────────────────────────────────────────
  {
    term: "Federal Reserve (Fed)",
    slug: "fed",
    definition:
      "The U.S. central bank. Sets the policy interest rate (federal funds rate) and indirectly drives the entire Treasury yield curve.",
    category: "macro",
  },
  {
    term: "FRED",
    slug: "fred",
    definition:
      "Federal Reserve Economic Data — the St. Louis Fed's free public database of U.S. macro and rates time series.",
    category: "macro",
  },
  {
    term: "VIX",
    slug: "vix",
    definition:
      "The CBOE Volatility Index — the market's expectation of S&P 500 volatility over the next 30 days, derived from option prices.",
    category: "macro",
  },
  {
    term: "10Y–2Y Spread",
    slug: "tens-twos-spread",
    definition:
      "The 10-year Treasury yield minus the 2-year. The most-watched recession bellwether — every U.S. recession since 1955 was preceded by a sustained inversion.",
    related: ["inverted-yield-curve", "yield-curve"],
    category: "macro",
  },
];

/**
 * Look up a glossary entry by slug. Returns undefined if not found.
 */
export function getGlossaryEntry(slug: string): GlossaryEntry | undefined {
  return glossary.find((g) => g.slug === slug);
}

/**
 * Group entries by category, alphabetized within each group.
 */
export function getGlossaryByCategory(): Record<GlossaryCategory, GlossaryEntry[]> {
  const groups: Record<GlossaryCategory, GlossaryEntry[]> = {
    "fixed-income": [],
    "equity-valuation": [],
    "risk-returns": [],
    options: [],
    macro: [],
    general: [],
  };
  for (const entry of glossary) {
    groups[entry.category].push(entry);
  }
  for (const cat of Object.keys(groups) as GlossaryCategory[]) {
    groups[cat].sort((a, b) => a.term.localeCompare(b.term));
  }
  return groups;
}

export const GLOSSARY_CATEGORY_LABELS: Record<GlossaryCategory, string> = {
  "fixed-income": "Fixed Income & Rates",
  "equity-valuation": "Equity & Valuation",
  "risk-returns": "Risk & Returns",
  options: "Options",
  macro: "Macro",
  general: "General",
};
