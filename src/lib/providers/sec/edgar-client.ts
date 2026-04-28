/**
 * SEC EDGAR HTTP client.
 *
 * SEC's public JSON APIs (`data.sec.gov`, `www.sec.gov/files/*.json`) are free
 * and keyless but require a descriptive `User-Agent` header identifying the
 * caller — otherwise SEC returns 403. See:
 *   https://www.sec.gov/os/accessing-edgar-data
 *
 * Configure via the `SEC_EDGAR_USER_AGENT` env var. Defaults to a generic
 * identifier that works for this project's educational use.
 *
 * Rate limits: 10 requests/second per IP. We don't enforce client-side — our
 * 24-hour cache on companyfacts blobs keeps us orders of magnitude below that.
 */

// SEC rejects User-Agents that look like placeholders (`example.com`,
// `test`, etc.) with 403. Use a real contact address as the default so the
// client works out-of-the-box on hosts (Render, Vercel) where the
// SEC_EDGAR_USER_AGENT env var hasn't been configured yet.
const DEFAULT_USER_AGENT =
  "Cash Cosby (Meridian Capital Research student project) cosbycash@icloud.com";

function getUserAgent(): string {
  return process.env.SEC_EDGAR_USER_AGENT ?? DEFAULT_USER_AGENT;
}

export class SecEdgarError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "SecEdgarError";
  }
}

/**
 * GET a JSON endpoint from SEC. Adds the required User-Agent header, converts
 * non-2xx responses into thrown `SecEdgarError`s. 404s are thrown with status
 * 404 so callers can distinguish "not found" from "upstream failed".
 */
export async function fetchSec<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": getUserAgent(),
      Accept: "application/json",
    },
    // SEC is public; no credentials needed.
    cache: "no-store",
  });

  if (!res.ok) {
    let body = "";
    try {
      body = await res.text();
    } catch {
      /* swallow */
    }
    throw new SecEdgarError(
      `SEC ${res.status} ${res.statusText} for ${url}${body ? ` — ${body.slice(0, 200)}` : ""}`,
      res.status,
    );
  }

  return (await res.json()) as T;
}

/** Build the companyfacts URL for a 10-digit padded CIK. */
export function companyFactsUrl(paddedCik: string): string {
  return `https://data.sec.gov/api/xbrl/companyfacts/CIK${paddedCik}.json`;
}

/**
 * Build the company submissions URL for a 10-digit padded CIK.
 *
 * The submissions blob contains entity metadata plus a `filings.recent` array
 * holding the last ~40 filings (parallel arrays keyed by form, date, accession,
 * primary document). Older filings live in paginated `filings.files[]` objects
 * which this app does not consume.
 */
export function companySubmissionsUrl(paddedCik: string): string {
  return `https://data.sec.gov/submissions/CIK${paddedCik}.json`;
}
