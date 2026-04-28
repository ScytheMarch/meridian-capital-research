// Site-wide configuration for Meridian Capital Research

export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface SocialLink {
  platform: string;
  href: string;
  label: string;
}

export interface FooterSection {
  heading: string;
  links: NavLink[];
}

export interface SiteConfig {
  firmName: string;
  tagline: string;
  description: string;
  founded: number;
  headquarters: string;
  contactEmail: string;
  phone: string;
  nav: NavLink[];
  social: SocialLink[];
  footer: {
    sections: FooterSection[];
    legalBlurb: string;
    copyrightEntity: string;
  };
}

export const siteConfig: SiteConfig = {
  firmName: "Meridian Capital Research",
  tagline: "Precision Analytics. Informed Conviction.",
  description:
    "Meridian Capital Research provides independent financial analytics, equity research, fixed income strategy, and macroeconomic commentary to institutional investors, family offices, and serious individual investors seeking rigorous, data-driven insights.",
  // Demo-stage placeholder contact info. The 555 area-code-prefix is the
  // North-American convention for fictional phone numbers; the meridiancap
  // .com domain isn't owned. Replace with real values before launch.
  founded: new Date().getFullYear(),
  headquarters: "Bowling Green, Kentucky",
  contactEmail: "research@meridiancap.com",
  phone: "+1 (270) 555-0182",

  nav: [
    { label: "Home", href: "/" },
    { label: "Research", href: "/research" },
    { label: "Commentary", href: "/commentary" },
    // The dashboard is the live analytics surface; the previous "/analytics"
    // route never existed so we route the nav directly into /dashboard.
    { label: "Dashboard", href: "/dashboard" },
    { label: "Team", href: "/team" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],

  social: [
    {
      platform: "LinkedIn",
      href: "https://www.linkedin.com/in/charlescosby/",
      label: "Connect with Cash on LinkedIn",
    },
    {
      platform: "GitHub",
      href: "https://github.com/ScytheMarch",
      label: "Source on GitHub",
    },
  ],

  footer: {
    sections: [
      {
        heading: "Research",
        links: [
          { label: "Equity Research", href: "/research?category=equity" },
          { label: "Fixed Income Strategy", href: "/research?category=fixed-income" },
          { label: "Macro Strategy", href: "/research?category=macro" },
          { label: "Sector Briefs", href: "/research?category=sector" },
          { label: "Earnings Previews", href: "/research?category=earnings" },
        ],
      },
      {
        // These links used to point at /analytics/* which 404'd. Repointed to
        // the real dashboard routes so the footer is always live.
        heading: "Analytics Tools",
        links: [
          { label: "DCF Modeler", href: "/dashboard/valuation/dcf" },
          { label: "Portfolio Builder", href: "/dashboard/portfolio" },
          { label: "Bond Pricer", href: "/dashboard/bonds/pricer" },
          { label: "Yield Curve", href: "/dashboard/rates/curve" },
          { label: "Watchlist", href: "/dashboard/watchlists" },
        ],
      },
      {
        heading: "Firm",
        links: [
          { label: "About Us", href: "/about" },
          { label: "Team", href: "/team" },
          { label: "Methodology", href: "/methodology" },
          { label: "Disclaimer", href: "/disclaimer" },
          { label: "Contact", href: "/contact" },
        ],
      },
      {
        heading: "Resources",
        links: [
          { label: "FAQ", href: "/faq" },
          { label: "Glossary", href: "/glossary" },
          { label: "Data Sources", href: "/data-sources" },
          { label: "Newsletter", href: "/newsletter" },
        ],
      },
    ],
    legalBlurb:
      "The content published by Meridian Capital Research is for informational and educational purposes only and does not constitute investment advice, a solicitation, or an offer to buy or sell any security. Past performance is not indicative of future results. All investments involve risk, including the possible loss of principal. Please review our full disclaimer before acting on any information presented here.",
    copyrightEntity: "Meridian Capital Research LLC",
  },
};
