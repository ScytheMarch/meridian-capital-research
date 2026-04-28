/**
 * GET /api/market/sec-filings/:symbol
 *
 * Returns exactly three filings per issuer: the most recent 10-K, 10-Q, and
 * 8-K (in that order, one of each). Amendments (`10-K/A`, `10-Q/A`,
 * `8-K/A`) compete on the same footing as the base form — if the latest
 * 10-K on file is actually an amendment, we surface it.
 *
 * Source: `https://data.sec.gov/submissions/CIK{paddedCik}.json` — the same
 * submissions index the EDGAR UI uses. The response contains a
 * `filings.recent` block of parallel arrays (form, filingDate, reportDate,
 * accession, primaryDocument, primaryDocDescription) for the last ~40
 * filings. We scan all of them, pick the newest date per form slot, and
 * build a direct link to each filing's primary document on sec.gov.
 *
 * A filer that has never filed one of the three forms (e.g. an issuer
 * pre-10-K at IPO) gets fewer than three rows — the UI renders honestly,
 * no synthetic entries. Cached SEC_FILINGS (24 h) — filings change
 * quarterly at most, so a one-day TTL is safe and gentle on SEC's servers.
 */

import { NextResponse, type NextRequest } from "next/server";
import { withCache, normalizeSymbol } from "../../_shared";
import { getCikForTicker } from "@/lib/providers/sec/cik-map";
import {
  companySubmissionsUrl,
  fetchSec,
  SecEdgarError,
} from "@/lib/providers/sec/edgar-client";
import type { SecFilingSummary } from "@/lib/providers/types";

// ─────────────────────────────────────────────────────────────────────────────
// SEC submissions response shape (narrow subset)
// ─────────────────────────────────────────────────────────────────────────────

interface SubmissionsResponse {
  cik?: string | number;
  name?: string;
  tickers?: string[];
  filings?: {
    recent?: {
      accessionNumber?: string[];
      filingDate?: string[];
      reportDate?: string[];
      form?: string[];
      primaryDocument?: string[];
      primaryDocDescription?: string[];
    };
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Form slots — one row per key, newest filing wins
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Each slot emits at most one row. Amendments are accepted alongside the
 * base form; if an amendment is more recent than the base filing, we surface
 * it and `describeFiling` still labels it correctly ("Annual Report" for
 * both `10-K` and `10-K/A`).
 */
const FORM_SLOTS: {
  key: "10-K" | "10-Q" | "8-K";
  variants: readonly string[];
}[] = [
  { key: "10-K", variants: ["10-K", "10-K/A"] },
  { key: "10-Q", variants: ["10-Q", "10-Q/A"] },
  { key: "8-K", variants: ["8-K", "8-K/A"] },
];

// ─────────────────────────────────────────────────────────────────────────────
// URL + description helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build the direct document URL on sec.gov for a filing.
 * SEC's archive path uses the CIK as an integer (leading zeros stripped) and
 * the accession number with dashes removed.
 */
function buildPrimaryDocUrl(
  paddedCik: string,
  accession: string,
  primaryDoc: string,
): string {
  const cikInt = String(parseInt(paddedCik, 10)); // "0000320193" → "320193"
  const accessionNoDashes = accession.replace(/-/g, "");
  // `primaryDoc` is a relative filename; sec.gov hosts it under /Archives/edgar/data.
  return `https://www.sec.gov/Archives/edgar/data/${cikInt}/${accessionNoDashes}/${primaryDoc}`;
}

/**
 * Derive a human-readable description when SEC's `primaryDocDescription` is
 * empty or just duplicates the form code. `reportDate` is used to pick a
 * calendar-quarter label for 10-Q filings — a heuristic that's right for
 * calendar-year filers and close enough for off-cycle ones.
 */
function describeFiling(
  form: string,
  reportDate: string,
  secDescription: string,
): string {
  const clean = (secDescription ?? "").trim();
  if (clean && clean.toLowerCase() !== form.toLowerCase()) return clean;

  switch (form) {
    case "10-K":
    case "10-K/A":
      return "Annual Report";
    case "10-Q":
    case "10-Q/A": {
      if (reportDate && /^\d{4}-\d{2}-\d{2}$/.test(reportDate)) {
        const month = parseInt(reportDate.slice(5, 7), 10);
        const q =
          month <= 3 ? 1 : month <= 6 ? 2 : month <= 9 ? 3 : 4;
        return `Quarterly Report (Q${q})`;
      }
      return "Quarterly Report";
    }
    case "8-K":
    case "8-K/A":
      return "Current Report";
    default:
      return form;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Route handler
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ symbol: string }> },
): Promise<NextResponse> {
  const { symbol } = await ctx.params;
  const sym = normalizeSymbol(symbol);

  // CIK lookup outside withCache — if the ticker isn't in SEC's registry
  // (non-US, ADR, crypto, etc.) there's nothing to fetch. The CIK map has
  // its own promise singleton so this is effectively a Map.get().
  const cik = await getCikForTicker(sym).catch((err) => {
    console.warn(`[SEC] CIK lookup failed for ${sym}:`, err);
    return null;
  });
  if (!cik) {
    return NextResponse.json(
      { error: "not_found", detail: "Symbol not in SEC registry" },
      { status: 404 },
    );
  }

  return withCache(
    `sec-filings:${sym}`,
    "SEC_FILINGS",
    async () => {
      let submissions: SubmissionsResponse;
      try {
        submissions = await fetchSec<SubmissionsResponse>(
          companySubmissionsUrl(cik),
        );
      } catch (err) {
        // SEC occasionally 404s CIKs that exist in the ticker registry but
        // have no submissions endpoint (newly-delisted, non-reporting). Map to
        // an empty array rather than propagating — the card renders "No
        // filings found" cleanly.
        if (err instanceof SecEdgarError && err.status === 404) {
          return [] as SecFilingSummary[];
        }
        throw err;
      }

      const recent = submissions.filings?.recent;
      if (!recent) return [] as SecFilingSummary[];

      const forms = recent.form ?? [];
      const filingDates = recent.filingDate ?? [];
      const reportDates = recent.reportDate ?? [];
      const accessions = recent.accessionNumber ?? [];
      const primaryDocs = recent.primaryDocument ?? [];
      const descriptions = recent.primaryDocDescription ?? [];

      const n = Math.min(
        forms.length,
        filingDates.length,
        accessions.length,
        primaryDocs.length,
      );

      // One row per slot, newest filingDate wins. ISO dates sort
      // lexicographically so string comparison is fine.
      const rows: SecFilingSummary[] = [];
      for (const slot of FORM_SLOTS) {
        let bestIdx = -1;
        let bestDate = "";
        for (let i = 0; i < n; i++) {
          const form = forms[i] ?? "";
          if (!slot.variants.includes(form)) continue;
          const date = filingDates[i] ?? "";
          if (!date || date <= bestDate) continue;
          bestIdx = i;
          bestDate = date;
        }
        if (bestIdx < 0) continue; // filer has never filed this form

        const form = forms[bestIdx] ?? slot.key;
        const accession = accessions[bestIdx] ?? "";
        const primaryDoc = primaryDocs[bestIdx] ?? "";
        const filingDate = filingDates[bestIdx] ?? "";
        const reportDate = reportDates[bestIdx] ?? "";
        if (!accession || !primaryDoc || !filingDate) continue;

        rows.push({
          form,
          filingDate,
          reportDate,
          accession,
          primaryDoc,
          description: describeFiling(
            form,
            reportDate,
            descriptions[bestIdx] ?? "",
          ),
          url: buildPrimaryDocUrl(cik, accession, primaryDoc),
        });
      }

      // Rows are already in [10-K, 10-Q, 8-K] order courtesy of FORM_SLOTS.
      return rows;
    },
    { routeName: `sec-filings/${sym}` },
  );
}
