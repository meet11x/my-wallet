import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserEmail } from "@/lib/auth";
import { mutateState, readState } from "@/lib/db";
import { type EmailKind, sendRoadmapEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const userEmail = await getCurrentUserEmail();
    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      type?: EmailKind;
      email?: string;
      note?: string;
    };

    const kind: EmailKind =
      body.type &&
      ["reminder", "savings", "milestone", "test"].includes(body.type)
        ? body.type
        : "test";

    const current = await readState(userEmail);
    const recipient = body.email || current.settings.email || userEmail;
    const result = await sendRoadmapEmail(
      current,
      kind,
      recipient,
      body.note
    );

    const state = await mutateState(userEmail, (latest) => ({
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
