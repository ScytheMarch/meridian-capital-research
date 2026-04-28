import { redirect } from "next/navigation";

/**
 * Legacy path — T-Bill Analytics lives at `/dashboard/rates/bills` now.
 */
export default function TreasuryBillsLegacyRedirect(): never {
  redirect("/dashboard/rates/bills");
}
