"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin, Send, Check, AlertCircle, ExternalLink } from "lucide-react";
import { siteConfig } from "@/content/site";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const, delay: i * 0.08 },
  }),
};

const subjectOptions = [
  { value: "", label: "Select a subject..." },
  { value: "research-inquiry", label: "Research Inquiry" },
  { value: "subscription", label: "Subscription & Access" },
  { value: "partnership", label: "Partnership Opportunity" },
  { value: "press", label: "Press & Media" },
  { value: "technical", label: "Technical Support" },
  { value: "other", label: "Other" },
];

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function ContactPage() {
  const [form, setForm] = React.useState<FormState>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [status, setStatus] = React.useState<"idle" | "submitting" | "success" | "error">("idle");
  const [serverError, setServerError] = React.useState<string | null>(null);

  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (!form.name.trim()) errs.name = "Name is required.";
    if (!form.email.trim()) errs.email = "Email address is required.";
    else if (!validateEmail(form.email)) errs.email = "Please enter a valid email address.";
    if (!form.subject) errs.subject = "Please select a subject.";
    if (!form.message.trim()) errs.message = "Message is required.";
    else if (form.message.trim().length < 20)
      errs.message = "Please provide at least 20 characters.";
    return errs;
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((errs) => ({ ...errs, [name]: undefined }));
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
    setServerError(null);

    // Map subject value → human-readable label so the email subject reads
    // naturally ("Research Inquiry") rather than the form value ("research-inquiry").
    const subjectLabel =
      subjectOptions.find((o) => o.value === form.subject)?.label ?? form.subject;

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: subjectLabel,
          message: form.message.trim(),
        }),
      });

      if (!res.ok) {
        let detail = "Something went wrong. Please try again or email us directly.";
        try {
          const body = await res.json();
          if (typeof body.detail === "string") detail = body.detail;
        } catch {
          /* leave default */
        }
        setServerError(detail);
        setStatus("error");
        return;
      }

      setStatus("success");
    } catch {
      setServerError(
        "Couldn't reach the server. Check your connection and try again.",
      );
      setStatus("error");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-surface-200 placeholder:text-surface-600 focus:border-brand-500/50 focus:outline-none focus:ring-1 focus:ring-brand-500/30 transition-all";
  const errorClass = "mt-1.5 text-xs text-red-400";

  return (
    <div className="min-h-screen bg-[#080d14]">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute left-1/2 top-0 -translate-x-1/2 w-[700px] h-[400px] opacity-12"
            style={{
              background: "radial-gradient(ellipse at top, #4c6ef5 0%, transparent 65%)",
              filter: "blur(70px)",
            }}
          />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-400">
              Get in Touch
            </p>
            <h1 className="mb-5 text-4xl sm:text-5xl font-bold text-white tracking-tight">
              Contact Us
            </h1>
            <p className="mx-auto max-w-xl text-lg text-surface-400 leading-relaxed">
              Questions about research, subscription access, or partnership inquiries — we respond to every message personally.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── CONTENT ───────────────────────────────────────────────────────── */}
      <section className="pb-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
            {/* ── FORM ────────────────────────────────────────────────────── */}
            <motion.div
              initial="hidden"
              animate="visible"
              custom={1}
              variants={fadeUp}
            >
              {status === "success" ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-12 text-center">
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15">
                    <Check size={28} className="text-emerald-400" />
                  </div>
                  <h2 className="mb-3 text-xl font-bold text-white">Message sent</h2>
                  <p className="max-w-sm text-sm text-surface-400 leading-relaxed">
                    Thanks for reaching out. We&apos;ll reply directly to{" "}
                    <span className="text-surface-200 font-medium">{form.email}</span>{" "}
                    — usually within one business day.
                  </p>
                  <button
                    onClick={() => {
                      setStatus("idle");
                      setServerError(null);
                      setForm({ name: "", email: "", subject: "", message: "" });
                    }}
                    className="mt-7 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-surface-300 hover:bg-white/10 transition-all"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="rounded-2xl border border-white/8 bg-white/3 p-7 space-y-6"
                >
                  <h2 className="text-lg font-semibold text-white mb-2">Send a Message</h2>

                  {/* Name + Email */}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-surface-400">
                        Full Name <span className="text-red-400">*</span>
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
                      {errors.name && <p className={errorClass}>{errors.name}</p>}
                    </div>
                    <div>
                      <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-surface-400">
                        Email Address <span className="text-red-400">*</span>
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@organization.com"
                        value={form.email}
                        onChange={handleChange}
                        className={inputClass}
                        aria-invalid={!!errors.email}
                      />
                      {errors.email && <p className={errorClass}>{errors.email}</p>}
                    </div>
                  </div>

                  {/* Subject */}
                  <div>
                    <label htmlFor="subject" className="mb-1.5 block text-xs font-medium text-surface-400">
                      Subject <span className="text-red-400">*</span>
                    </label>
                    <select
                      id="subject"
                      name="subject"
                      value={form.subject}
                      onChange={handleChange}
                      className={inputClass}
                      aria-invalid={!!errors.subject}
                    >
                      {subjectOptions.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          disabled={opt.value === ""}
                          className="bg-surface-900"
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {errors.subject && <p className={errorClass}>{errors.subject}</p>}
                  </div>

                  {/* Message */}
                  <div>
                    <label htmlFor="message" className="mb-1.5 block text-xs font-medium text-surface-400">
                      Message <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={6}
                      placeholder="How can we help you?"
                      value={form.message}
                      onChange={handleChange}
                      className={`${inputClass} resize-none`}
                      aria-invalid={!!errors.message}
                    />
                    {errors.message && <p className={errorClass}>{errors.message}</p>}
                  </div>

                  {status === "error" && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
                      <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                      <span>
                        {serverError ?? "Something went wrong. Please try again or email us directly."}
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={status === "submitting"}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:bg-brand-600 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {status === "submitting" ? (
                      <>
                        <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send size={15} />
                        Send Message
                      </>
                    )}
                  </button>
                </form>
              )}
            </motion.div>

            {/* ── SIDEBAR ─────────────────────────────────────────────────── */}
            <motion.aside
              initial="hidden"
              animate="visible"
              custom={2}
              variants={fadeUp}
              className="space-y-5"
            >
              {/* Contact info */}
              <div className="rounded-2xl border border-white/8 bg-white/3 p-6 space-y-5">
                <h3 className="text-sm font-semibold text-white">Contact Information</h3>

                <a
                  href={`mailto:${siteConfig.contactEmail}`}
                  className="flex items-start gap-3 group"
                >
                  <div className="h-9 w-9 rounded-xl border border-brand-500/25 bg-brand-500/10 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-500/20 transition-all">
                    <Mail size={15} className="text-brand-400" />
                  </div>
                  <div>
                    <p className="text-xs text-surface-600 mb-0.5">Email</p>
                    <p className="text-sm text-surface-300 group-hover:text-brand-300 transition-colors">
                      {siteConfig.contactEmail}
                    </p>
                  </div>
                </a>

                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl border border-brand-500/25 bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                    <Phone size={15} className="text-brand-400" />
                  </div>
                  <div>
                    <p className="text-xs text-surface-600 mb-0.5">Phone</p>
                    <p className="text-sm text-surface-300">{siteConfig.phone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl border border-brand-500/25 bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                    <MapPin size={15} className="text-brand-400" />
                  </div>
                  <div>
                    <p className="text-xs text-surface-600 mb-0.5">Headquarters</p>
                    <p className="text-sm text-surface-300">{siteConfig.headquarters}</p>
                  </div>
                </div>
              </div>

              {/* Social links */}
              <div className="rounded-2xl border border-white/8 bg-white/3 p-6">
                <h3 className="mb-4 text-sm font-semibold text-white">Follow Our Work</h3>
                <div className="space-y-3">
                  {siteConfig.social.map((s) => (
                    <a
                      key={s.platform}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/3 px-4 py-3 text-sm text-surface-400 hover:border-white/15 hover:text-white hover:bg-white/6 transition-all"
                    >
                      {s.platform === "LinkedIn" && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-blue-400 flex-shrink-0">
                          <path d="M19 0h-14c-2.76 0-5 2.24-5 5v14c0 2.76 2.24 5 5 5h14c2.76 0 5-2.24 5-5v-14c0-2.76-2.24-5-5-5zM8 19H5V8h3v11zM6.5 6.73c-.97 0-1.75-.79-1.75-1.76s.78-1.76 1.75-1.76 1.75.79 1.75 1.76-.78 1.76-1.75 1.76zM20 19h-3v-5.6c0-3.37-4-3.12-4 0V19h-3V8h3v1.76c1.4-2.59 7-2.78 7 2.48V19z"/>
                        </svg>
                      )}
                      {s.platform === "GitHub" && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-surface-300 flex-shrink-0">
                          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405 1.02 0 2.04.135 3 .405 2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
                        </svg>
                      )}
                      <span className="font-medium">{s.platform}</span>
                    </a>
                  ))}
                </div>
              </div>

              {/* Map placeholder */}
              <div className="rounded-2xl border border-white/8 bg-white/3 overflow-hidden">
                <div className="h-40 bg-gradient-to-br from-surface-900 to-surface-950 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin size={24} className="text-surface-700 mx-auto mb-2" />
                    <p className="text-xs text-surface-600">New York, NY</p>
                  </div>
                </div>
                <div className="px-5 py-4">
                  <p className="text-xs text-surface-600">
                    Meridian Capital Research LLC<br />
                    New York, New York<br />
                    United States
                  </p>
                </div>
              </div>
            </motion.aside>
          </div>
        </div>
      </section>
    </div>
  );
}
