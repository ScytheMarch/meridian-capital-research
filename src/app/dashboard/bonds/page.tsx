import { redirect } from "next/navigation";

/**
 * Legacy hub path. The fixed-income tools used to live here as a tile menu,
 * but the Bond Pipeline workflow strip on each calculator page now does the
 * same job inline. Redirect bookmarks straight to the Bond Pricer — the
 * natural starting point for the rates narrative.
 */
export default function BondsHubLegacyRedirect(): never {
  redirect("/dashboard/bonds/pricer");
}
