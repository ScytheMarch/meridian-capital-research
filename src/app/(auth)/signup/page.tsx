"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, EyeOff, UserPlus, AlertCircle, Check } from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.07 },
  }),
};

interface FormState {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  agreeTerms: boolean;
}

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  agreeTerms?: string;
  form?: string;
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const passwordRequirements = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "Contains a number", test: (p: string) => /\d/.test(p) },
  { label: "Contains a letter", test: (p: string) => /[a-zA-Z]/.test(p) },
];

export default function SignupPage() {
  const [form, setForm] = React.useState<FormState>({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [status, setStatus] = React.useState<"idle" | "submitting" | "success">("idle");

  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (!form.name.trim()) errs.name = "Full name is required.";
    if (!form.email.trim()) errs.email = "Email address is required.";
    else if (!validateEmail(form.email)) errs.email = "Please enter a valid email address.";
    if (!form.password) errs.password = "Password is required.";
    else if (form.password.length < 8) errs.password = "Password must be at least 8 characters.";
    if (!form.confirmPassword) errs.confirmPassword = "Please confirm your password.";
    else if (form.password !== form.confirmPassword)
      errs.confirmPassword = "Passwords do not match.";
    if (!form.agreeTerms) errs.agreeTerms = "You must agree to the terms to continue.";
    return errs;
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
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
    await new Promise((r) => setTimeout(r, 800));
    // Demo build — no auth backend wired. Surface that openly instead of
    // claiming "Check your email to verify".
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
        <h2 className="mb-3 text-xl font-bold text-white">Demo build — sign-up is not wired</h2>
        <p className="mb-6 text-sm text-surface-400 max-w-sm mx-auto leading-relaxed">
          This build doesn't connect to an authentication backend yet, so we
          haven't created an account. The dashboard is publicly accessible —
          jump straight in.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 transition-all"
          >
            Open the dashboard →
          </Link>
          <Link
            href="/"
            className="text-sm text-surface-400 hover:text-surface-200 transition-colors"
          >
            Back home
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
        <h1 className="text-2xl font-bold text-white mb-1.5">Create Account</h1>
        <p className="text-sm text-surface-500">
          Join Meridian Capital Research
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {errors.form && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-400">
            <AlertCircle size={14} className="flex-shrink-0" />
            {errors.form}
          </div>
        )}

        {/* Name */}
        <div>
          <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-surface-400">
            Full Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            value={form.name}
            onChange={handleChange}
            className={inputClass}
            aria-invalid={!!errors.name}
          />
          {errors.name && <p className="mt-1.5 text-xs text-red-400">{errors.name}</p>}
        </div>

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
          {errors.email && <p className="mt-1.5 text-xs text-red-400">{errors.email}</p>}
        </div>

        {/* Password */}
        <div>
          <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-surface-400">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a strong password"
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
          {errors.password && <p className="mt-1.5 text-xs text-red-400">{errors.password}</p>}

          {/* Password requirements */}
          {form.password && (
            <div className="mt-2 space-y-1">
              {passwordRequirements.map((req) => {
                const met = req.test(form.password);
                return (
                  <div key={req.label} className="flex items-center gap-1.5">
                    <div
                      className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${
                        met ? "bg-emerald-400" : "bg-surface-700"
                      }`}
                    />
                    <span className={`text-xs ${met ? "text-emerald-400" : "text-surface-600"}`}>
                      {req.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Confirm password */}
        <div>
          <label htmlFor="confirmPassword" className="mb-1.5 block text-xs font-medium text-surface-400">
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={handleChange}
              className={`${inputClass} pr-10`}
              aria-invalid={!!errors.confirmPassword}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-600 hover:text-surface-400 transition-colors"
              aria-label={showConfirm ? "Hide password" : "Show password"}
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1.5 text-xs text-red-400">{errors.confirmPassword}</p>
          )}
        </div>

        {/* Terms */}
        <div>
          <label className="flex items-start gap-3 cursor-pointer group">
            <div className="relative flex-shrink-0 mt-0.5">
              <input
                type="checkbox"
                name="agreeTerms"
                checked={form.agreeTerms}
                onChange={handleChange}
                className="sr-only"
              />
              <div
                className={`h-4 w-4 rounded border transition-all ${
                  form.agreeTerms
                    ? "bg-brand-500 border-brand-500"
                    : "bg-white/5 border-white/20 group-hover:border-white/30"
                } flex items-center justify-center`}
              >
                {form.agreeTerms && <Check size={10} className="text-white" />}
              </div>
            </div>
            <span className="text-xs text-surface-400 leading-relaxed">
              I have read and agree to the{" "}
              <Link href="/disclaimer" className="text-brand-400 hover:text-brand-300 transition-colors">
                Terms of Use &amp; Disclaimer
              </Link>
              . I understand that all content is for informational purposes only and does not constitute investment advice.
            </span>
          </label>
          {errors.agreeTerms && (
            <p className="mt-1.5 text-xs text-red-400">{errors.agreeTerms}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={status === "submitting"}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed mt-1"
        >
          {status === "submitting" ? (
            <>
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              <UserPlus size={15} />
              Create Account
            </>
          )}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-white/6 text-center">
        <p className="text-sm text-surface-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-brand-400 hover:text-brand-300 transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    </motion.div>
  );
}
