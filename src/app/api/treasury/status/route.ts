/**
 * GET /api/treasury/status
 *
 * Returns the current data feed status without fetching new data.
 * Useful for UI status indicators and pre-release countdowns.
 */

import { NextResponse } from "next/server";
import { createTreasuryProvider } from "@/lib/providers/treasury";

const provider = createTreasuryProvider();

export async function GET(): Promise<NextResponse> {
  try {
    const status = await provider.getStatus();

    return NextResponse.json(status, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    console.error("[API] /treasury/status error:", error);
    return NextResponse.json(
      { error: "Failed to fetch feed status" },
      { status: 500 }
    );
  }
}
