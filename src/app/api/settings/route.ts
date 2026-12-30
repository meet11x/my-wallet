import { NextRequest, NextResponse } from "next/server";
import { computeAnalytics } from "@/lib/challenge";
import { mutateState } from "@/lib/db";

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      reminderEnabled?: boolean;
      sendOnMilestone?: boolean;
      targetGoal?: number;
      year?: number;
    };

    const state = await mutateState((current) => {
      const nextTarget =
        body.targetGoal && body.targetGoal >= 1000
          ? Math.round(body.targetGoal)
          : current.targetGoal;
      const nextYear =
        body.year && body.year >= 2025 && body.year <= 2035
          ? Math.round(body.year)
          : current.year;

      return {
        ...current,
        targetGoal: nextTarget,
        year: nextYear,
        settings: {
          ...current.settings,
          email:
            typeof body.email === "string"
              ? body.email.trim()
              : current.settings.email,
          reminderEnabled:
            typeof body.reminderEnabled === "boolean"
              ? body.reminderEnabled
              : current.settings.reminderEnabled,
          sendOnMilestone:
            typeof body.sendOnMilestone === "boolean"
              ? body.sendOnMilestone
              : current.settings.sendOnMilestone,
          targetGoal: nextTarget,
          year: nextYear,
        },
      };
    });

    return NextResponse.json({
      state,
      analytics: computeAnalytics(state),
    });
  } catch (error) {
    console.error("PUT /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to save settings" },
      { status: 500 }
    );
  }
}
