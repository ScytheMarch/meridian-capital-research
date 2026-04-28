"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, EyeOff, LogIn, AlertCircle } from "lucide-react";
import type { Metadata } from "next";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.08 },
  }),
};

interface FormState {
  email: string;
  password: string;
}

interface FormErrors {
  email?: string;
  password?: string;
  form?: string;
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function LoginPage() {
  const [form, setForm] = React.useState<FormState>({ email: "", password: "" });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [showPassword, setShowPassword] = React.useState(false);
  const [status, setStatus] = React.useState<"idle" | "submitting">("idle");

  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (!form.email.trim()) errs.email = "Email address is required.";
    else if (!validateEmail(form.email)) errs.email = "Please enter a valid email address.";
    if (!form.password) errs.password = "Password is required.";
    return errs;
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((errs) => ({ ...errs, [name]: undefined, form: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setStatus("submitting");
    await new Promise((r) => setTimeout(r, 600));
    // Demo build — no auth backend wired. The dashboard is publicly
    // accessible from the navigation bar; we surface that path here so a
    // sign-in attempt doesn't dead-end at a fake error.
    setErrors({
      form:
        "Demo mode — sign-in isn't connected to a backend in this build. The dashboard is publicly accessible — open it from the link below.",
    });
    setStatus("idle");
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-surface-200 placeholder:text-surface-600 focus:border-brand-500/50 focus:outline-none focus:ring-1 focus:ring-brand-500/30 transition-all";

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      custom={0}
      variants={fadeUp}
      className="rounded-2xl border border-white/10 bg-white/3 backdrop-blur-sm p-8 shadow-2xl"
    >
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-white mb-1.5">Sign In</h1>
        <p className="text-sm text-surface-500">
          Access your Meridian research platform
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {errors.form && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3 text-xs text-amber-300">
            <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p>{errors.form}</p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 font-medium text-brand-300 hover:text-brand-200 transition-colors"
              >
                Open the dashboard →
              </Link>
            </div>
          </div>
        )}

        {/* Email */}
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
            value={form.email}
            onChange={handleChange}
            className={inputClass}
            aria-invalid={!!errors.email}
          />
          {errors.email && (
            <p className="mt-1.5 text-xs text-red-400">{errors.email}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-xs font-medium text-surface-400">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              className={`${inputClass} pr-10`}
              aria-invalid={!!errors.password}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-600 hover:text-surface-400 transition-colors"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs text-red-400">{errors.password}</p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={status === "submitting"}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
        >
          {status === "submitting" ? (
            <>
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              <LogIn size={15} />
              Sign In
            </>
          )}
        </button>
      </form>

      {/* Footer */}
      <div className="mt-6 pt-6 border-t border-white/6 text-center">
        <p className="text-sm text-surface-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-medium text-brand-400 hover:text-brand-300 transition-colors"
          >
            Sign up
          </Link>
        </p>
      </div>

      {/* Disclaimer */}
      <p className="mt-5 text-center text-xs text-surface-700 leading-relaxed">
        By signing in, you agree to our{" "}
        <Link href="/disclaimer" className="text-surface-600 hover:text-surface-400 underline-offset-2 hover:underline">
          Terms &amp; Disclaimer
        </Link>
        . Content is for informational purposes only.
      </p>
    </motion.div>
  );
}
