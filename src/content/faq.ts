// FAQ entries for Meridian Capital Research

export type FaqCategory =
  | "general"
  | "methodology"
  | "data-sources"
  | "educational-purpose"
  | "analytics-tools"
  | "calculations"
  | "subscriptions"
  | "legal";

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  category: FaqCategory;
  relatedLinks?: { label: string; href: string }[];
}

export const faq: FaqEntry[] = [
  {
    id: "faq-001",
    question: "What is Meridian Capital Research and who is it intended for?",
    answer:
      "Meridian Capital Research is an independent financial analytics and research firm. We publish equity research, fixed income strategy, macroeconomic commentary, and quantitative analytics tools. Our content is intended for institutional investors, registered investment advisors, family offices, and financially sophisticated individual investors who want rigorous, data-driven perspectives on markets and specific securities. All content is provided for informational and educational purposes only and does not constitute investment advice or a solicitation to buy or sell any security. We recommend that all readers review our full disclaimer before using any content or tools published on this platform.",
    category: "general",
    relatedLinks: [{ label: "Full Disclaimer", href: "/disclaimer" }],
  },
  {
    id: "faq-002",
    question: "Does Meridian Capital Research provide personalized investment advice?",
    answer:
      "No. Meridian Capital Research does not provide personalized investment advice, and nothing on this platform should be construed as a recommendation tailored to any individual's specific financial situation, risk tolerance, investment objectives, or tax circumstances. We are not a registered investment advisor under the Investment Advisers Act of 1940, and we do not have a fiduciary relationship with any reader or subscriber. Our research and commentary represent the analytical views of our team based on publicly available information and our proprietary analytical frameworks. Before making any investment decision, readers should consult a qualified financial advisor, tax professional, or attorney as appropriate.",
    category: "legal",
    relatedLinks: [{ label: "Full Disclaimer", href: "/disclaimer" }],
  },
  {
    id: "faq-003",
    question: "What methodology does Meridian use for its discounted cash flow (DCF) valuations?",
    answer:
      "Our DCF models follow a three-stage structure. In Stage 1 (typically years 1–5), we build explicit annual revenue, margin, and capital expenditure projections grounded in company-level fundamentals: analyst estimates from multiple sources, management guidance, industry data, and our own assessment of competitive dynamics. In Stage 2 (years 6–10), we transition to a growth rate that bridges between the company-specific near-term trajectory and the terminal growth assumption, often reflecting industry-wide growth trends or GDP-linked growth for mature businesses. In Stage 3, we apply a perpetuity growth model to derive terminal value using a Gordon Growth Model (TV = FCFn+1 / (WACC - g)), where g is set conservatively and explicitly documented. \n\nThe discount rate (WACC) is calculated using the Capital Asset Pricing Model (CAPM) for the cost of equity, incorporating a risk-free rate (typically the 10-year U.S. Treasury yield), a market risk premium (we use a range of 5.0–5.5% based on long-run historical and implied estimates), and a company-specific beta adjusted for leverage. Cost of debt is based on the company's weighted average interest rate on existing debt obligations, adjusted to an after-tax basis. Each published model includes a sensitivity table showing valuation under a range of WACC and terminal growth rate assumptions.",
    category: "methodology",
    relatedLinks: [
      { label: "DCF Modeler Tool", href: "/analytics/dcf" },
      { label: "Methodology Documentation", href: "/methodology" },
    ],
  },
  {
    id: "faq-004",
    question: "How are the Weighted Average Cost of Capital (WACC) and beta estimated?",
    answer:
      "Beta in our models is estimated using regression of weekly total returns against the S&P 500 total return index over a trailing 5-year period, consistent with industry standard practice. Where a company has limited public trading history, we use a comparable company beta (an industry average unlevered beta re-levered to the subject company's capital structure) as a proxy. We apply Blume's adjustment method (adjusted beta = 0.67 × raw beta + 0.33 × 1.0) to correct for the well-documented tendency of betas to revert toward one over time. The equity risk premium (ERP) we use is informed by both the Damodaran annual implied ERP estimate and Duff & Phelps published guidance, calibrated to prevailing market conditions. WACC is recalculated at each research publication and is not assumed to be static across reports. For the interactive DCF tool on our platform, users can override the default WACC and observe the impact on valuation directly.",
    category: "methodology",
    relatedLinks: [{ label: "Methodology Documentation", href: "/methodology" }],
  },
  {
    id: "faq-005",
    question: "What data sources does Meridian use for financial data and market prices?",
    answer:
      "We source financial statement data from SEC filings (10-K, 10-Q, 8-K) accessed via the EDGAR database. Consensus earnings estimates are drawn from multiple publicly available sources. Market prices and historical return data are sourced from reputable financial data providers. Macroeconomic data — GDP, inflation, employment — is sourced primarily from government statistical agencies (Bureau of Economic Analysis, Bureau of Labor Statistics, Federal Reserve) and international equivalents (Eurostat, Bank of Japan). Fixed income pricing and yield curve data is sourced from the U.S. Treasury Department and FRED (Federal Reserve Bank of St. Louis Economic Data). We do not rely on any single proprietary data provider for core inputs; cross-referencing across multiple sources is a standard part of our data quality process. All data has a publication lag and may not reflect the most recent trading session.",
    category: "data-sources",
    relatedLinks: [{ label: "Data Sources Reference", href: "/data-sources" }],
  },
  {
    id: "faq-006",
    question: "How is the Fama-French Five-Factor model used in the Factor Tilts tool?",
    answer:
      "The Fama-French Five-Factor (FF5) model extends the original three-factor model (market, size, and value) with two additional factors: profitability (RMW — Robust Minus Weak, comparing high vs. low operating profitability) and investment (CMA — Conservative Minus Aggressive, comparing firms with low vs. high asset growth). In our Factor Tilts tool, individual securities are scored on each factor using trailing financial data: the value factor uses price-to-book and earnings yield; the size factor uses market capitalization; profitability uses operating income over book equity; investment uses asset growth rate. Scores are standardized within each sector peer group to avoid penalizing capital-intensive industries on the investment factor. A portfolio-level factor exposure profile is calculated as the market-cap-weighted average of individual security scores, allowing users to understand the aggregate factor tilt of their portfolio relative to a market benchmark. We reference the factor return data published by Professor Kenneth French on his data library for historical factor premium calibration.",
    category: "methodology",
    relatedLinks: [{ label: "Factor Tilts Tool", href: "/analytics/factors" }],
  },
  {
    id: "faq-007",
    question: "How should I interpret the price targets in your equity research reports?",
    answer:
      "Price targets in our equity research represent our estimate of fair value for a security over a stated investment horizon (typically twelve months) based on the analytical framework described in the report. A price target is not a prediction that a stock will reach a specific price within the stated period — markets are inherently uncertain, and even well-researched valuations may prove incorrect or may take longer than anticipated to be reflected in market prices. Price targets are based on the assumptions in our financial model at the time of publication; material changes to a company's business, the competitive environment, interest rates, or macroeconomic conditions may render prior assumptions invalid. We update research notes when we believe a material change warrants a revised view. Readers should not treat price targets as guarantees of return and should evaluate them in the context of the full analytical narrative, including the key risks section of each report.",
    category: "educational-purpose",
    relatedLinks: [{ label: "Full Disclaimer", href: "/disclaimer" }],
  },
  {
    id: "faq-008",
    question: "What is yield to maturity (YTM) and how does your bond screener calculate it?",
    answer:
      "Yield to maturity (YTM) is the annualized total return expected on a bond if it is purchased at its current market price and held to maturity, assuming all coupon payments are made on schedule and reinvested at the YTM rate. YTM is the internal rate of return (IRR) that equates the present value of all future cash flows (coupon payments plus par value at maturity) to the current market price of the bond. Mathematically, it is solved iteratively as the rate r that satisfies: Price = Σ [C / (1+r)^t] + [FV / (1+r)^n], where C is the periodic coupon payment, FV is the face value, n is the number of periods to maturity, and r is the per-period YTM. Our bond screener calculates YTM using this standard formula based on the most recently available price data. For bonds with call features (callable bonds), we also display yield to worst (YTW), which is the lower of YTM and the yield to each scheduled call date — a more conservative and relevant measure for callable securities.",
    category: "calculations",
    relatedLinks: [{ label: "Bond Screener Tool", href: "/analytics/bonds" }],
  },
  {
    id: "faq-009",
    question: "What is modified duration and how does it differ from Macaulay duration?",
    answer:
      "Macaulay duration is the weighted average time (in years) until a bond's cash flows are received, where each cash flow is weighted by its present value as a proportion of the total bond price. It measures the 'center of gravity' of the bond's cash flows. Modified duration adjusts Macaulay duration for the current yield level to estimate the bond's price sensitivity to interest rate changes. Specifically, Modified Duration = Macaulay Duration / (1 + YTM/m), where m is the number of coupon payments per year. A modified duration of 5.0, for example, implies that a 1% (100 basis point) increase in interest rates will decrease the bond's price by approximately 5.0%. This relationship is linear only as an approximation; convexity (the second-order term) captures the curvature of the price-yield relationship and becomes important for large rate moves. Our bond analytics display both modified duration and convexity for this reason — convexity is always positive for standard fixed-rate bonds, meaning the actual price decline for a given rate increase is slightly less than the duration estimate, providing a cushion for long bond holders.",
    category: "calculations",
    relatedLinks: [{ label: "Bond Screener Tool", href: "/analytics/bonds" }],
  },
  {
    id: "faq-010",
    question: "How does the portfolio builder calculate Sharpe ratio and what are its limitations?",
    answer:
      "The Sharpe ratio measures the excess return (portfolio return minus the risk-free rate) per unit of total volatility (standard deviation of returns). Mathematically: Sharpe Ratio = (Rp - Rf) / σp, where Rp is the annualized portfolio return, Rf is the annualized risk-free rate (we use the 3-month T-bill rate by default), and σp is the annualized standard deviation of portfolio returns. Our portfolio builder calculates trailing Sharpe ratios based on historical return data over the period specified by the user (default: 3 years, monthly returns). Important limitations: (1) Sharpe ratio uses total volatility (both upside and downside), treating upside volatility as equally undesirable as downside volatility — investors who are concerned only with downside risk may prefer the Sortino ratio, which we also display. (2) Sharpe ratios based on historical returns may not predict future risk-adjusted performance. (3) Non-normal return distributions (common in financial assets) can distort Sharpe ratios; assets with skewed or fat-tailed distributions may look better or worse than they truly are on a Sharpe basis. (4) Short measurement periods can produce misleading Sharpe ratios due to statistical noise.",
    category: "calculations",
    relatedLinks: [{ label: "Portfolio Builder Tool", href: "/analytics/portfolio" }],
  },
  {
    id: "faq-011",
    question: "What is the difference between enterprise value (EV) and market capitalization?",
    answer:
      "Market capitalization (market cap) is the total market value of a company's outstanding equity shares: share price multiplied by shares outstanding. It represents the equity value only — the value attributable to common shareholders. Enterprise value (EV) represents the total value of the business, including both equity and debt, net of cash: EV = Market Cap + Total Debt + Preferred Stock + Minority Interest - Cash & Cash Equivalents. Enterprise value is the more appropriate metric for comparing companies with different capital structures or levels of cash, because it represents what an acquirer would theoretically pay to purchase the entire business (assuming they take on the debt and receive the cash). In valuation multiples, EV-based metrics (EV/EBITDA, EV/Revenue, EV/EBIT) are typically preferred for comparing companies across different capital structures, while equity-based metrics (P/E, P/Book) are applied to per-share earnings or book value.",
    category: "educational-purpose",
  },
  {
    id: "faq-012",
    question: "How are credit ratings assigned and what do investment-grade and high-yield mean?",
    answer:
      "Credit ratings are assessments of an issuer's (or specific debt instrument's) creditworthiness — the likelihood of timely repayment of interest and principal — assigned by nationally recognized statistical rating organizations (NRSROs), primarily Moody's Investors Service, S&P Global Ratings, and Fitch Ratings. Investment-grade ratings indicate lower credit risk and are defined as Baa3/BBB-/BBB- or above by Moody's/S&P/Fitch respectively. Bonds rated below this threshold are considered 'high yield' (also called 'speculative grade' or colloquially 'junk' bonds). The full scale from highest to lowest credit quality runs: AAA, AA+, AA, AA-, A+, A, A-, BBB+, BBB, BBB- (all investment grade), then BB+, BB, BB-, B+, B, B-, CCC+, CCC, CCC-, CC, C, D (high yield/default). Investment-grade bonds generally carry lower interest rates because investors accept lower compensation for lower risk. High-yield bonds must offer higher interest rates to compensate investors for the additional default risk. The distinction matters significantly for institutional investors, many of whom have mandates that restrict holdings to investment-grade securities only.",
    category: "educational-purpose",
    relatedLinks: [{ label: "Bond Screener Tool", href: "/analytics/bonds" }],
  },
  {
    id: "faq-013",
    question: "How does the earnings per share (EPS) calculation work, and what is the difference between basic and diluted EPS?",
    answer:
      "Earnings per share (EPS) measures the portion of a company's net income attributable to each share of common stock. Basic EPS = Net Income (less preferred dividends, if any) / Weighted Average Basic Shares Outstanding, where basic shares outstanding includes only actually issued and outstanding common shares. Diluted EPS = Net Income (adjusted for dilutive securities) / Weighted Average Diluted Shares Outstanding, where diluted shares includes basic shares plus the dilutive effect of stock options, restricted stock units (RSUs), convertible notes, and warrants, calculated using the treasury stock method. Diluted EPS is always less than or equal to basic EPS, and is the more conservative and widely used metric for valuation because it reflects the potential dilution from all outstanding equity-linked securities. Analysts and valuation models typically use diluted EPS. When comparing P/E ratios across companies or across time periods, it is essential to ensure consistency — mixing basic and diluted EPS comparisons can produce misleading results.",
    category: "calculations",
  },
  {
    id: "faq-014",
    question: "What does 'past performance is not indicative of future results' mean in practice?",
    answer:
      "This standard disclosure reflects a fundamental truth about financial markets: historical return data provides useful context and can inform probabilistic reasoning, but it does not guarantee or even reliably predict future outcomes. The reasons are several. First, market conditions change — interest rate environments, competitive landscapes, technological disruptions, and regulatory regimes evolve in ways that may render past relationships obsolete. A strategy that worked in a falling-rate environment may perform poorly in a rising-rate one. Second, well-documented research in financial economics demonstrates that past security returns, particularly over short periods, have limited predictive power for future returns (this is broadly consistent with the efficient market hypothesis). Third, survivorship bias can make historical performance look better than representative reality — we tend to observe funds and strategies that survived, not those that failed. In practical terms: use historical performance data as one input among many when evaluating an investment. Consider the economic mechanism that generated the return, assess whether that mechanism is likely to persist, stress-test assumptions, and size positions in proportion to the strength of your analytical conviction — not simply in proportion to historical return magnitude.",
    category: "educational-purpose",
    relatedLinks: [{ label: "Full Disclaimer", href: "/disclaimer" }],
  },
  {
    id: "faq-015",
    question: "How frequently is research and commentary updated, and how do you handle corrections?",
    answer:
      "New research reports and commentary are published on an ongoing basis as market conditions, earnings events, and analytical developments warrant. Equity research notes are typically reviewed following each earnings release for covered companies, and ratings or price targets are updated when our analytical view has changed materially. Market commentary is published approximately weekly to bi-weekly, or more frequently during periods of significant market volatility or macro news flow. Fixed income strategy is updated quarterly or when significant credit events or policy changes occur. When we identify an error in a published report — whether in a financial model, a factual claim, or an analytical judgment — we issue a correction notice clearly marked as such and updated with the date of correction. We are committed to intellectual honesty in our research process, including revisiting and publicly acknowledging when prior thesis elements prove incorrect.",
    category: "general",
  },
];
