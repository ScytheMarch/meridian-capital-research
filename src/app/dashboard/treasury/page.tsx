import { redirect } from "next/navigation";

/**
 * Legacy path — the Treasury Monitor lives at `/dashboard/rates` now.
 * Kept as a redirect so existing bookmarks, research-article links, and any
 * external references don't 404.
 */
export default function TreasuryLegacyRedirect(): never {
  redirect("/dashboard/rates");
}
