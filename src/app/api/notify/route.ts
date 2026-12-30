import { NextRequest, NextResponse } from "next/server";
import { mutateState, readState } from "@/lib/db";
import { type EmailKind, sendRoadmapEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      type?: EmailKind;
      email?: string;
      note?: string;
    };

    const kind: EmailKind =
      body.type && ["reminder", "savings", "milestone", "test"].includes(body.type)
        ? body.type
        : "test";

    const current = await readState();
    const result = await sendRoadmapEmail(current, kind, body.email, body.note);

    const state = await mutateState((latest) => ({
      ...latest,
      settings: {
        ...latest.settings,
        lastReminderSentAt:
          result.ok && kind === "reminder"
            ? new Date().toISOString()
            : latest.settings.lastReminderSentAt,
      },
      emailLogs: [result.log, ...latest.emailLogs].slice(0, 30),
    }));

    return NextResponse.json({
      ok: result.ok,
      configured: result.configured,
      message: result.message,
      state,
    });
  } catch (error) {
    console.error("POST /api/notify error:", error);
    return NextResponse.json(
      { error: "Failed to process email notification" },
      { status: 500 }
    );
  }
}
