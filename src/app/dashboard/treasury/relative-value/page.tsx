import { redirect } from "next/navigation";

/**
 * Legacy path — Relative Value lives at `/dashboard/rates/relative-value` now.
 */
export default function TreasuryRelativeValueLegacyRedirect(): never {
  redirect("/dashboard/rates/relative-value");
}
