"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Mail, Send, Check, AlertCircle } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.08 },
  }),
};

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "submitting" | "success">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email address is required.");
      return;
    }
    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setStatus("submitting");
    await new Promise((r) => setTimeout(r, 1100));
    setStatus("success");
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-surface-200 placeholder:text-surface-600 focus:border-brand-500/50 focus:outline-none focus:ring-1 focus:ring-brand-500/30 transition-all";

  if (status === "success") {
    return (
      <motion.div
        initial="hidden"
        animate="visible"
        custom={0}
        variants={fadeUp}
        className="rounded-2xl border border-white/10 bg-white/3 backdrop-blur-sm p-8 shadow-2xl text-center"
      >
        <div className="mb-5 mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/[0.12]">
          <AlertCircle size={28} className="text-amber-400" />
        </div>
        <h2 className="mb-3 text-xl font-bold text-white">Demo build — no email is sent</h2>
        <p className="mb-2 text-sm text-surface-400 max-w-sm mx-auto leading-relaxed">
          This build doesn&apos;t connect to a mail service yet, so we
          haven&apos;t actually sent a reset link to{" "}
          <span className="text-surface-200 font-medium">{email}</span>.
          The dashboard is publicly accessible — open it directly.
        </p>
        <div className="space-y-3 mt-6">
          <Link
            href="/dashboard"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 transition-all"
          >
            Open the dashboard →
          </Link>
          <Link
            href="/login"
            className="flex items-center justify-center gap-1.5 text-sm text-brand-400 hover:text-brand-300 transition-colors"
          >
            <ArrowLeft size={14} />
            Back to sign in
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      custom={0}
      variants={fadeUp}
      className="rounded-2xl border border-white/10 bg-white/3 backdrop-blur-sm p-8 shadow-2xl"
    >
      {/* Header */}
      <div className="mb-7 text-center">
        <div className="mb-4 mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-brand-500/25 bg-brand-500/10">
          <Mail size={22} className="text-brand-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-1.5">Reset Password</h1>
        <p className="text-sm text-surface-500">
          Enter your email and we&apos;ll send you a reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-surface-400">
            Email Address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
            className={inputClass}
            aria-invalid={!!error}
            aria-describedby={error ? "email-error" : undefined}
          />
          {error && (
            <p id="email-error" className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
              <AlertCircle size={11} />
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={status === "submitting"}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {status === "submitting" ? (
            <>
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Sending link...
            </>
          ) : (
            <>
              <Send size={15} />
              Send Reset Link
            </>
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-white/6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-300 transition-colors"
        >
          <ArrowLeft size={14} />
          Back to sign in
        </Link>
      </div>
    </motion.div>
  );
}
