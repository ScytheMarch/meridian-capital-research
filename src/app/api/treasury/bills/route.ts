/**
 * GET /api/treasury/bills
 *
 * Returns Treasury Bills with bill-specific analytics
 * (bank discount yield, bond equivalent yield, money market yield).
 */

import { NextResponse } from "next/server";
import { createTreasuryProvider } from "@/lib/providers/treasury";

const provider = createTreasuryProvider();

export async function GET(): Promise<NextResponse> {
  try {
    const envelope = await provider.getBills();

    return NextResponse.json(envelope, {
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
      },
    });
  } catch (error) {
    console.error("[API] /treasury/bills error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Treasury bills" },
      { status: 500 }
    );
  }
}
