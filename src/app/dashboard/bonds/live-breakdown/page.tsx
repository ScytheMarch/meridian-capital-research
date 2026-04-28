import { redirect } from "next/navigation";

/**
 * Legacy path — the live bootstrap walk-through is now folded into the
 * `/dashboard/rates/curve` page as a collapsible section, so the unified
 * Yield Curve view has the full pedagogical derivation one click away.
 * Redirecting with the `#bootstrap` hash scrolls straight to that section.
 */
export default function LiveBreakdownLegacyRedirect(): never {
  redirect("/dashboard/rates/curve#bootstrap");
}
