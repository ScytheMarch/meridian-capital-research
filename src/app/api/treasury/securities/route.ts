/**
 * GET /api/treasury/securities
 *
 * Returns all Treasury securities with pricing and analytics.
 */

import { NextResponse } from "next/server";
import { createTreasuryProvider } from "@/lib/providers/treasury";

const provider = createTreasuryProvider();

export async function GET(): Promise<NextResponse> {
  try {
    const envelope = await provider.getSecurities();

    return NextResponse.json(envelope, {
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
      },
    });
  } catch (error) {
    console.error("[API] /treasury/securities error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Treasury securities" },
      { status: 500 }
    );
  }
}
