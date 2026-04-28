"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUp, Send, BarChart2, Globe, ExternalLink } from "lucide-react";
import { siteConfig } from "@/content/site";
import { cn } from "@/lib/utils";

function LinkedInIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function XIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4l11.733 16h4.267l-11.733 -16zM4 20l6.768 -6.768M13.232 10.768L20 4" />
    </svg>
  );
}

function GitHubIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405 1.02 0 2.04.135 3 .405 2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

const socialIconMap: Record<string, React.ComponentType<{ size?: number }>> = {
  LinkedIn: LinkedInIcon,
  X: XIcon,
  GitHub: GitHubIcon,
};

function FirmWordmark() {
  return (
    <Link
      href="/"
      className="flex items-center gap-2.5 group select-none"
      aria-label={siteConfig.firmName}
    >
      <div
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          "bg-brand-500/10 border border-brand-500/20",
          "group-hover:bg-brand-500/20 transition-all duration-200"
        )}
      >
        <BarChart2 size={16} className="text-brand-400" />
      </div>
      <span className="font-display font-bold tracking-tight leading-none">
        <span className="text-brand-400 text-sm">MERIDIAN</span>
        <span className="ml-1.5 text-gold-500 text-sm">CAPITAL</span>
      </span>
    </Link>
  );
}

function BackToTop() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      className={cn(
        "group flex items-center gap-1.5 text-xs text-surface-500",
        "hover:text-surface-300 transition-colors duration-150"
      )}
    >
      <ArrowUp
        size={12}
        className="transition-transform duration-150 group-hover:-translate-y-0.5"
      />
      Back to top
    </button>
  );
}

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-white/8 bg-surface-950">
      {/* Main footer grid */}
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Brand column */}
          <div className="lg:col-span-3 space-y-5">
            <FirmWordmark />

            <p className="text-sm text-surface-500 leading-relaxed max-w-xs">
              {siteConfig.tagline}
            </p>

            <p className="text-xs text-surface-600">
              Est. {siteConfig.founded} &middot; {siteConfig.headquarters}
            </p>

            {/* Social links */}
            <div className="flex items-center gap-2" aria-label="Social media links">
              {siteConfig.social.map((social) => {
                const Icon = socialIconMap[social.platform] ?? LinkedInIcon;
                return (
                  <Link
                    key={social.platform}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg",
                      "border border-white/8 bg-white/4 text-surface-500",
                      "hover:border-white/16 hover:bg-white/8 hover:text-surface-200",
                      "transition-all duration-150"
                    )}
                  >
                    <Icon size={14} />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Link columns */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              {siteConfig.footer.sections.map((section) => (
                <div key={section.heading}>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-surface-500">
                    {section.heading}
                  </h3>
                  <ul className="space-y-2.5">
                    {section.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          target={link.external ? "_blank" : undefined}
                          rel={link.external ? "noopener noreferrer" : undefined}
                          className={cn(
                            "text-sm text-surface-500 hover:text-surface-200",
                            "transition-colors duration-150"
                          )}
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Newsletter column */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-surface-500">
              Research Updates
            </h3>
            <p className="text-sm text-surface-500 leading-relaxed">
              Receive our latest macro commentary and research briefs.
            </p>
            <form
              onSubmit={(e) => e.preventDefault()}
              className="flex gap-2"
              aria-label="Newsletter signup"
            >
              <label htmlFor="footer-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                name="email"
                placeholder="your@email.com"
                autoComplete="email"
                className={cn(
                  "min-w-0 flex-1 rounded-lg px-3 py-2",
                  "border border-white/10 bg-white/5",
                  "text-sm text-surface-200 placeholder:text-surface-600",
                  "focus:border-brand-500/50 focus:bg-white/8 focus:outline-none focus:ring-1 focus:ring-brand-500/50",
                  "transition-all duration-150"
                )}
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className={cn(
                  "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg",
                  "bg-brand-500 text-white",
                  "hover:bg-brand-600 active:bg-brand-700",
                  "transition-all duration-150",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                )}
              >
                <Send size={14} />
              </button>
            </form>

            <p className="text-xs text-surface-700">
              No spam. Unsubscribe at any time.
            </p>
          </div>
        </div>
      </div>

      {/* Legal / bottom bar */}
      <div className="border-t border-white/5 bg-black/20">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          {/* Legal blurb */}
          <p className="mb-4 text-xs text-surface-700 leading-relaxed max-w-4xl">
            {siteConfig.footer.legalBlurb}
          </p>

          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs text-surface-700">
              &copy; {currentYear} {siteConfig.footer.copyrightEntity}. All
              rights reserved.
            </p>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3 text-xs text-surface-700">
                <Link
                  href="/disclaimer"
                  className="hover:text-surface-400 transition-colors duration-150"
                >
                  Disclaimer
                </Link>
                <span aria-hidden="true">&middot;</span>
                <Link
                  href="/privacy"
                  className="hover:text-surface-400 transition-colors duration-150"
                >
                  Privacy
                </Link>
                <span aria-hidden="true">&middot;</span>
                <Link
                  href="/terms"
                  className="hover:text-surface-400 transition-colors duration-150"
                >
                  Terms
                </Link>
              </div>
              <BackToTop />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
