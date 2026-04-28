import { redirect } from "next/navigation";

/**
 * Bare valuation path. The sidebar used to point here for "DCF", which 404'd
 * because the actual model lives at `/dashboard/valuation/dcf`. The sidebar
 * is fixed; this redirect catches any stale bookmarks or old internal links.
 */
export default function ValuationLegacyRedirect(): never {
  redirect("/dashboard/valuation/dcf");
}
