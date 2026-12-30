import { NextResponse } from "next/server";
import { getCurrentUserEmail } from "@/lib/auth";
import { computeAnalytics } from "@/lib/challenge";
import { getStorageMode, readState } from "@/lib/db";
import { isSmtpConfigured } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userEmail = await getCurrentUserEmail();
    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const state = await readState(userEmail);
    const analytics = computeAnalytics(state);
    return NextResponse.json({
      state,
      analytics,
      storageMode: getStorageMode(),
      smtpConfigured: isSmtpConfigured(),
      userEmail,
    });
  } catch (error) {
    console.error("GET /api/roadmap error:", error);
    return NextResponse.json(
      { error: "Failed to load roadmap data" },
      { status: 500 }
    );
  }
}
