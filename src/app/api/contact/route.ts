/**
 * POST /api/contact
 *
 * Receives a contact-form submission from the public site and forwards it
 * to the configured operator inbox via Resend. The visitor's email is set
 * as the message's `Reply-To`, so a reply-from-the-inbox roundtrips back
 * to them — no need to copy-paste the address out of the body.
 *
 * Required env vars:
 *   - RESEND_API_KEY            — your key from resend.com
 *   - CONTACT_DESTINATION_EMAIL — the inbox you want submissions in
 *
 * Light in-memory rate limit (5 req / 60s / IP) keeps drive-by abuse off
 * the form during the demo. For production deploys behind a load balancer
 * this should be replaced with a shared store (Redis, Upstash, etc.).
 */

import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";

// ── Validation ──────────────────────────────────────────────────────────────

const ContactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Invalid email address").max(254),
  subject: z.string().trim().min(1, "Subject is required").max(200),
  message: z.string().trim().min(1, "Message is required").max(8000),
  // Optional honeypot. Bots love filling every field; real users see nothing.
  website: z.string().max(0).optional().or(z.literal("")),
});

// ── Rate limit (in-memory, per-IP token bucket) ─────────────────────────────

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;
const ipHits = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "unknown";
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (ipHits.get(ip) ?? []).filter((t) => t > cutoff);
  if (recent.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return true;
}

// ── Email body builders ─────────────────────────────────────────────────────

function buildPlainTextBody(input: z.infer<typeof ContactSchema>): string {
  return [
    `New contact-form submission from meridiancapitalresearch.com`,
    ``,
    `From:    ${input.name} <${input.email}>`,
    `Subject: ${input.subject}`,
    ``,
    `--- Message ---`,
    input.message,
    ``,
    `--- ---`,
    `Reply directly to this email to reach ${input.name}.`,
  ].join("\n");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildHtmlBody(input: z.infer<typeof ContactSchema>): string {
  return `
<!doctype html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; background:#f5f7fb; padding:24px; color:#0d1117;">
    <div style="max-width:560px; margin:0 auto; background:#ffffff; border:1px solid #e3e7ee; border-radius:12px; overflow:hidden;">
      <div style="padding:18px 22px; background:#0d1117; color:#ffffff;">
        <div style="font-size:11px; letter-spacing:0.18em; text-transform:uppercase; color:#a78bfa;">Meridian — Contact</div>
        <div style="font-size:18px; font-weight:600; margin-top:4px;">New message from ${escapeHtml(input.name)}</div>
      </div>
      <div style="padding:22px;">
        <div style="font-size:13px; color:#71717a; margin-bottom:6px;"><strong>From:</strong> ${escapeHtml(input.name)} &lt;<a href="mailto:${escapeHtml(input.email)}" style="color:#5c7cfa;">${escapeHtml(input.email)}</a>&gt;</div>
        <div style="font-size:13px; color:#71717a; margin-bottom:18px;"><strong>Subject:</strong> ${escapeHtml(input.subject)}</div>
        <div style="font-size:14px; line-height:1.55; color:#1c1f26; white-space:pre-wrap; padding:16px; background:#f5f7fb; border-radius:8px; border:1px solid #e3e7ee;">
${escapeHtml(input.message)}
        </div>
        <div style="margin-top:20px; font-size:12px; color:#71717a;">
          Reply directly to this email — your reply will go to <strong>${escapeHtml(input.email)}</strong>.
        </div>
      </div>
    </div>
  </body>
</html>`.trim();
}

// ── Handler ─────────────────────────────────────────────────────────────────

export async function POST(req: Request): Promise<NextResponse> {
  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "rate_limited", detail: "Too many submissions — try again in a minute." },
      { status: 429 },
    );
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json", detail: "Body could not be parsed as JSON." },
      { status: 400 },
    );
  }

  const parsed = ContactSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_failed",
        detail: parsed.error.issues.map((i) => i.message).join("; "),
      },
      { status: 400 },
    );
  }

  // Honeypot tripped — pretend we accepted it but don't actually send.
  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const destination = process.env.CONTACT_DESTINATION_EMAIL;
  if (!apiKey || !destination) {
    console.error("[/api/contact] Missing env vars: RESEND_API_KEY or CONTACT_DESTINATION_EMAIL");
    return NextResponse.json(
      {
        error: "not_configured",
        detail:
          "Contact form is not yet wired in this environment. Try again later or reach out directly.",
      },
      { status: 503 },
    );
  }

  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      // Resend's `onboarding@resend.dev` works without domain verification —
      // perfect for the demo. Replace with a verified domain for production.
      from: "Meridian Contact <onboarding@resend.dev>",
      to: [destination],
      replyTo: parsed.data.email,
      subject: `[Meridian] ${parsed.data.subject}`,
      text: buildPlainTextBody(parsed.data),
      html: buildHtmlBody(parsed.data),
    });

    if (result.error) {
      console.error("[/api/contact] Resend error:", result.error);
      return NextResponse.json(
        { error: "send_failed", detail: result.error.message ?? "Email delivery failed." },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true, id: result.data?.id ?? null });
  } catch (err) {
    console.error("[/api/contact] Unexpected error:", err);
    return NextResponse.json(
      { error: "send_failed", detail: "Email delivery failed unexpectedly." },
      { status: 500 },
    );
  }
}
