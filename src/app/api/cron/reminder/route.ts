import { NextRequest, NextResponse } from "next/server";
import { listAllUserStates, mutateState } from "@/lib/db";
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
    const allUsers = await listAllUserStates();
    const summary: Array<{ email: string; ok: boolean; message: string }> = [];

    for (const { userEmail, state } of allUsers) {
      const recipient = state.settings.email || userEmail;
      if (!state.settings.reminderEnabled || !recipient) {
        continue;
      }

      const result = await sendRoadmapEmail(state, "reminder", recipient);
      await mutateState(userEmail, (latest) => ({
        ...latest,
        settings: {
          ...latest.settings,
          lastReminderSentAt: result.ok
            ? new Date().toISOString()
            : latest.settings.lastReminderSentAt,
        },
        emailLogs: [result.log, ...latest.emailLogs].slice(0, 30),
      }));

      summary.push({
        email: recipient,
        ok: result.ok,
        message: result.message,
      });
    }

    return NextResponse.json({
      processed: summary.length,
      results: summary,
    });
  } catch (error) {
    console.error("GET /api/cron/reminder error:", error);
    return NextResponse.json(
      { error: "Cron reminder failed" },
      { status: 500 }
    );
  }
}
