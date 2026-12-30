import { NextRequest, NextResponse } from "next/server";
import { mutateState, readState } from "@/lib/db";
import { sendRoadmapEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const state = await readState();
    if (!state.settings.reminderEnabled || !state.settings.email) {
      return NextResponse.json({
        skipped: true,
        reason: "Reminders disabled or recipient email not set",
      });
    }

    const result = await sendRoadmapEmail(state, "reminder");
    await mutateState((latest) => ({
      ...latest,
      settings: {
        ...latest.settings,
        lastReminderSentAt: result.ok
          ? new Date().toISOString()
          : latest.settings.lastReminderSentAt,
      },
      emailLogs: [result.log, ...latest.emailLogs].slice(0, 30),
    }));

    return NextResponse.json({
      ok: result.ok,
      configured: result.configured,
      message: result.message,
    });
  } catch (error) {
    console.error("GET /api/cron/reminder error:", error);
    return NextResponse.json(
      { error: "Cron reminder failed" },
      { status: 500 }
    );
  }
}
