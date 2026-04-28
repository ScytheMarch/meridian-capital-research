import { redirect } from "next/navigation";

/**
 * Legacy path — the Yield Curve Visualizer lives at `/dashboard/rates/curve`
 * now, which merges par/spot/forward overlays with the live bootstrap
 * walk-through that used to be on `/dashboard/bonds/live-breakdown`.
 */
export default function BondsYieldCurveLegacyRedirect(): never {
  redirect("/dashboard/rates/curve");
}
