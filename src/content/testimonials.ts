// Client and partner testimonials for Meridian Capital Research

export interface Testimonial {
  id: string;
  quote: string;
  attribution: string;
  title: string;
  organization: string;
  organizationType: "family-office" | "ria" | "institutional" | "individual" | "academic";
  featured: boolean;
}

export const testimonials: Testimonial[] = [
  {
    id: "testimonial-1",
    quote:
      "Meridian's fixed income strategy series has become required reading for our investment committee. James Kowalski's credit spread decomposition work is methodologically rigorous in a way that's genuinely rare outside the sell side — and unlike sell-side research, there's no hidden agenda behind the conviction calls. The analysis on high yield duration risk ahead of the 2023 rate cycle was particularly prescient and actionable.",
    attribution: "Managing Director, Fixed Income",
    title: "Managing Director, Fixed Income Investments",
    organization: "Midwest Regional Endowment",
    organizationType: "institutional",
    featured: true,
  },
  {
    id: "testimonial-2",
    quote:
      "We run a concentrated long-only equity book for several high-net-worth families, and Meridian's deep-dive equity research complements our internal work exceptionally well. The DCF models are transparent — every assumption is documented, the sensitivity tables are genuinely stress-tested, and Eleanor's editorial commentary on macro overlays adds a layer of context that quantitative screens simply can't provide. We've integrated several of their watchlist tools directly into our client reporting process.",
    attribution: "Chief Investment Officer",
    title: "Chief Investment Officer",
    organization: "Harrington Family Office & Associates",
    organizationType: "family-office",
    featured: true,
  },
  {
    id: "testimonial-3",
    quote:
      "I teach Advanced Investments at the graduate level, and I assign Meridian's methodology documentation to my students as a model of how to communicate quantitative finance concepts accessibly without sacrificing technical rigor. The Factor Tilts explainer alone covers more ground on the Fama-French framework than most textbook chapters, and it does so with real-world portfolio examples that resonate with students preparing for careers in asset management.",
    attribution: "Associate Professor of Finance",
    title: "Associate Professor of Finance",
    organization: "University of Michigan, Ross School of Business",
    organizationType: "academic",
    featured: false,
  },
  {
    id: "testimonial-4",
    quote:
      "As a registered investment advisor with a client base that spans retirees to young professionals, I need research that is both analytically credible and explainable to non-specialists. Meridian strikes that balance better than anything else I've found. The FAQ section alone has saved me hours of client education time. The bond screener tool is particularly useful when I'm constructing laddered portfolios — the duration, convexity, and YTM data are current and the filtering logic is intuitive.",
    attribution: "Founder & CFP",
    title: "Founder & Certified Financial Planner",
    organization: "Bridgepoint Wealth Advisory",
    organizationType: "ria",
    featured: true,
  },
  {
    id: "testimonial-5",
    quote:
      "I've been following equity research independently for twelve years, and Meridian's work stands out for intellectual honesty. When a thesis turns out to be wrong, they revisit it candidly and explain what changed rather than quietly moving on. The earnings preview reports have sharpened my own pre-announcement checklists considerably. The portfolio analytics tools are genuinely institutional-grade — I don't feel like I'm being handed a watered-down version of what professionals use.",
    attribution: "Independent Investor",
    title: "Independent Investor & Former Software Engineer",
    organization: "Individual Subscriber",
    organizationType: "individual",
    featured: false,
  },
];
