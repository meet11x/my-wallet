import { NextResponse } from "next/server";
import { computeAnalytics } from "@/lib/challenge";
import { getStorageMode, readState } from "@/lib/db";
import { isSmtpConfigured } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await readState();
    const analytics = computeAnalytics(state);
    return NextResponse.json({
      state,
      analytics,
      storageMode: getStorageMode(),
      smtpConfigured: isSmtpConfigured(),
    });
  } catch (error) {
    console.error("GET /api/roadmap error:", error);
    return NextResponse.json(
      { error: "Failed to load roadmap data" },
      { status: 500 }
    );
  }
}
