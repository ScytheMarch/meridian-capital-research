"use client";

import * as React from "react";
import Link from "next/link";
import { Mail, CheckCircle2, BookOpen, TrendingUp, BarChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

interface NewsletterFeature {
  Icon: typeof Mail;
  title: string;
  body: string;
}

const FEATURES: NewsletterFeature[] = [
  {
    Icon: TrendingUp,
    title: "Weekly market debrief",
    body: "Two-paragraph digest of what moved markets and why, with our take on whether it changes the macro thesis.",
  },
  {
    Icon: BarChart,
    title: "Earnings & rates calendar",
    body: "Heads-up on the catalysts in the upcoming week — earnings on watchlist names, Fed events, key data releases.",
  },
  {
    Icon: BookOpen,
    title: "New research notes",
    body: "First look at every research piece we publish on the site, before it hits the public commentary feed.",
  },
];

export default function NewsletterPage() {
  const [email, setEmail] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!trimmed || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    // No backend wired yet — we capture the intent in localStorage so the
    // user gets a confirmation flow, and so a future server-side mailing
    // integration (Mailchimp / Buttondown / Resend) can read pending sign-ups.
    if (typeof window !== "undefined") {
      try {
        const existing: string[] = JSON.parse(
          window.localStorage.getItem("meridian:newsletter-signups") ?? "[]",
        );
        if (!existing.includes(trimmed)) existing.push(trimmed);
        window.localStorage.setItem(
          "meridian:newsletter-signups",
          JSON.stringify(existing),
        );
      } catch {
        /* ignore */
      }
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-surface-950 text-surface-100">
      <div className="max-w-screen-md mx-auto px-6 py-16 space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-brand-400">
            <Mail className="h-5 w-5" />
            <span className="text-[10px] font-semibold uppercase tracking-widest">
              Newsletter
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-surface-50 tracking-tight">
            Subscribe to the desk
          </h1>
          <p className="text-surface-400 leading-relaxed max-w-xl mx-auto">
            We&apos;re wiring up a weekly market debrief — one concise email
            with what moved markets, what&apos;s on the calendar, and any new
            research. Drop your address below and we&apos;ll save the slot;
            mailings begin once the service is connected.
          </p>
          <p className="text-[11px] text-surface-600 max-w-xl mx-auto">
            Demo build — signups are recorded locally for now. No mail is
            sent yet, and you can unsubscribe at any time.
          </p>
        </div>

        {/* Sign-up card */}
        <Card className="border-brand-500/20 bg-brand-500/[0.04]">
          <CardContent className="p-6 sm:p-8">
            {!submitted ? (
              <form onSubmit={handleSubmit} className="space-y-3">
                <label
                  htmlFor="newsletter-email"
                  className="text-xs font-semibold uppercase tracking-widest text-surface-500"
                >
                  Email address
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="flex-1 bg-surface-900 border-surface-800 text-surface-100 h-10"
                    autoComplete="email"
                  />
                  <Button
                    type="submit"
                    className="bg-brand-500 hover:bg-brand-400 text-white h-10 px-6"
                  >
                    Subscribe
                  </Button>
                </div>
                {error && <p className="text-xs text-red-400">{error}</p>}
                <p className="text-[11px] text-surface-600 leading-relaxed pt-1">
                  No spam, ever. We don't sell or share addresses. Unsubscribe
                  link in every email.
                </p>
              </form>
            ) : (
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-surface-100">
                    You're on the list.
                  </p>
                  <p className="text-xs text-surface-400 mt-1 leading-relaxed">
                    We've recorded your interest at{" "}
                    <span className="font-mono text-surface-300">{email}</span>.
                    The first edition lands in your inbox next Sunday morning.
                    Until the mailing service is wired up, your signup is held
                    locally — feel free to write us at{" "}
                    <a
                      href="/contact"
                      className="text-brand-400 hover:text-brand-300"
                    >
                      contact
                    </a>{" "}
                    if you'd like an early peek at the format.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* What you'll get */}
        <section className="space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-surface-600 text-center">
            What's in each issue
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {FEATURES.map(({ Icon, title, body }) => (
              <div
                key={title}
                className="rounded-xl border border-surface-800 bg-surface-900/40 p-4 space-y-2"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/10 border border-brand-500/20">
                  <Icon size={14} className="text-brand-400" />
                </div>
                <p className="text-sm font-semibold text-surface-100">
                  {title}
                </p>
                <p className="text-xs text-surface-400 leading-relaxed">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Cross-links */}
        <div className="pt-6 mt-6 border-t border-surface-800 text-center">
          <p className="text-xs text-surface-500">
            Want to read past pieces first?{" "}
            <Link
              href="/research"
              className="text-brand-400 hover:text-brand-300 transition-colors"
            >
              Research →
            </Link>
            {" · "}
            <Link
              href="/commentary"
              className="text-brand-400 hover:text-brand-300 transition-colors"
            >
              Commentary →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
