"use client";

/**
 * Cross-page bond state — `useBondState`
 *
 * The rates / fixed-income narrative spine. Lets the user follow ONE bond
 * (5%, 10y, semi-annual, YTM 4.5%) through Pricer → YTM Solver → Duration →
 * Yield Curve without re-typing inputs. State lives in the URL so links are
 * deep-linkable and shareable, with a `localStorage` mirror for pages that
 * don't expose the params (e.g. clicking a sidebar entry to jump pages).
 *
 * Wire pattern per page:
 *   const { bond, setBond, hrefFor } = useBondState();
 *   const [coupon, setCoupon] = useState(bond.couponRate * 100);
 *   ...
 *   <Button onClick={() => setBond({ couponRate: cr, faceValue: fv, ... })}>
 *     Calculate
 *   </Button>
 *   <Link href={hrefFor("/dashboard/bonds/ytm")}>Solve YTM →</Link>
 */
import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

// ── Types ─────────────────────────────────────────────────────────────────────

export type BondFrequency = 1 | 2 | 4;

export interface SharedBond {
  /** Annual coupon rate as a decimal (5% → 0.05). */
  couponRate: number;
  /** Face value in dollars (1000). */
  faceValue: number;
  /** Maturity in years (10). */
  maturityYears: number;
  /** Coupon payment frequency per year. */
  frequency: BondFrequency;
  /** Yield to maturity as a decimal, optional — set by Pricer/YTM solver. */
  ytm?: number;
  /** Market price (dirty) in dollars, optional — set by YTM Solver. */
  marketPrice?: number;
  /** Provenance — manual entry vs. pulled from a real Treasury security. */
  source?: "manual" | "treasury";
  /** CUSIP if the bond was pulled from a real Treasury security. */
  cusip?: string;
}

/** Default bond used when nothing is in URL or localStorage — a 5%, 10y, SA bond at YTM 4.5%. */
export const DEFAULT_BOND: SharedBond = {
  couponRate: 0.05,
  faceValue: 1000,
  maturityYears: 10,
  frequency: 2,
  ytm: 0.045,
  source: "manual",
};

const STORAGE_KEY = "meridian:bond";

// ── Encode / decode ───────────────────────────────────────────────────────────

/**
 * Convert a SharedBond to a URLSearchParams-compatible record. Coupon and YTM
 * are stored as percent (5 not 0.05) so URLs read naturally.
 */
export function bondToQuery(bond: SharedBond): Record<string, string> {
  const out: Record<string, string> = {
    coupon: (bond.couponRate * 100).toString(),
    face: bond.faceValue.toString(),
    maturity: bond.maturityYears.toString(),
    freq: bond.frequency.toString(),
  };
  if (bond.ytm !== undefined) out.ytm = (bond.ytm * 100).toString();
  if (bond.marketPrice !== undefined) out.price = bond.marketPrice.toString();
  if (bond.source && bond.source !== "manual") out.source = bond.source;
  if (bond.cusip) out.cusip = bond.cusip;
  return out;
}

/** Build a query string (no leading `?`) for a bond — handy for Link hrefs. */
export function bondQueryString(bond: SharedBond): string {
  return new URLSearchParams(bondToQuery(bond)).toString();
}

/** Convert a SharedBond into an href string for a target dashboard path. */
export function bondHref(targetPath: string, bond: SharedBond): string {
  const qs = bondQueryString(bond);
  return qs ? `${targetPath}?${qs}` : targetPath;
}

/**
 * Decode a SharedBond from a `URLSearchParams`-like accessor. Returns
 * `undefined` when nothing usable is present so the caller can fall back to
 * localStorage / defaults.
 */
function decodeFromParams(
  get: (key: string) => string | null
): Partial<SharedBond> | undefined {
  const couponPct = get("coupon");
  const face = get("face");
  const maturity = get("maturity");
  if (couponPct === null && face === null && maturity === null) return undefined;

  const partial: Partial<SharedBond> = {};
  const cp = parseFloat(couponPct ?? "");
  if (!Number.isNaN(cp)) partial.couponRate = cp / 100;
  const fv = parseFloat(face ?? "");
  if (!Number.isNaN(fv)) partial.faceValue = fv;
  const mt = parseFloat(maturity ?? "");
  if (!Number.isNaN(mt)) partial.maturityYears = mt;
  const fq = parseInt(get("freq") ?? "", 10);
  if (fq === 1 || fq === 2 || fq === 4) partial.frequency = fq;
  const yp = parseFloat(get("ytm") ?? "");
  if (!Number.isNaN(yp)) partial.ytm = yp / 100;
  const mp = parseFloat(get("price") ?? "");
  if (!Number.isNaN(mp)) partial.marketPrice = mp;
  const src = get("source");
  if (src === "treasury") partial.source = "treasury";
  const cusip = get("cusip");
  if (cusip) partial.cusip = cusip;
  return partial;
}

/** Persist the latest bond to localStorage (best-effort, swallows errors). */
function writeStorage(bond: SharedBond): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bond));
  } catch {
    /* quota exceeded / disabled — ignore */
  }
}

/** Read the most-recently-used bond from localStorage. */
function readStorage(): Partial<SharedBond> | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as Partial<SharedBond>;
  } catch {
    /* ignore parse error */
  }
  return undefined;
}

function mergeBond(
  ...sources: (Partial<SharedBond> | undefined)[]
): SharedBond {
  let merged: SharedBond = { ...DEFAULT_BOND };
  for (const src of sources) {
    if (!src) continue;
    merged = { ...merged, ...src };
  }
  return merged;
}

// ── The hook ──────────────────────────────────────────────────────────────────

export interface UseBondStateReturn {
  /** Current bond (URL-derived if present, else localStorage, else default). */
  bond: SharedBond;
  /**
   * Update the bond. Writes back to the URL via router.replace so the same
   * page's render remains shareable, and mirrors to localStorage so it
   * survives sidebar navigation.
   */
  setBond: (updater: Partial<SharedBond> | ((prev: SharedBond) => SharedBond)) => void;
  /** Reset to DEFAULT_BOND and clear the URL params. */
  resetBond: () => void;
  /** Build an href that carries the current bond as query params. */
  hrefFor: (path: string) => string;
}

export function useBondState(): UseBondStateReturn {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Decode from URL once per render. URL is the source of truth when it has
  // values; otherwise fall back to localStorage; otherwise to DEFAULT_BOND.
  const bond = React.useMemo<SharedBond>(() => {
    const fromUrl = decodeFromParams((k) => params.get(k));
    if (fromUrl) return mergeBond(fromUrl);
    const fromStorage = readStorage();
    if (fromStorage) return mergeBond(fromStorage);
    return { ...DEFAULT_BOND };
  }, [params]);

  // Mirror to localStorage every time the bond changes so the workflow strip
  // can read it on pages that don't carry the params in their URL.
  React.useEffect(() => {
    writeStorage(bond);
  }, [bond]);

  const setBond = React.useCallback<UseBondStateReturn["setBond"]>(
    (updater) => {
      const next =
        typeof updater === "function"
          ? (updater as (prev: SharedBond) => SharedBond)(bond)
          : { ...bond, ...updater };

      writeStorage(next);

      // Push the new bond to the URL so links / refresh preserve it. Use
      // replace (not push) so the back button doesn't get spammed with
      // every keystroke.
      const nextParams = new URLSearchParams(bondToQuery(next));
      // Preserve any unrelated query params (e.g. `symbol=`) the page also uses.
      params.forEach((value, key) => {
        if (
          ![
            "coupon",
            "face",
            "maturity",
            "freq",
            "ytm",
            "price",
            "source",
            "cusip",
          ].includes(key)
        ) {
          nextParams.set(key, value);
        }
      });
      router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
    },
    [bond, router, pathname, params]
  );

  const resetBond = React.useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
    }
    // Clear the bond keys but keep other query params.
    const nextParams = new URLSearchParams();
    params.forEach((value, key) => {
      if (
        ![
          "coupon",
          "face",
          "maturity",
          "freq",
          "ytm",
          "price",
          "source",
          "cusip",
        ].includes(key)
      ) {
        nextParams.set(key, value);
      }
    });
    const qs = nextParams.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [router, pathname, params]);

  const hrefFor = React.useCallback(
    (path: string) => bondHref(path, bond),
    [bond]
  );

  return { bond, setBond, resetBond, hrefFor };
}
