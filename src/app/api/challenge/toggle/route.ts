import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserEmail } from "@/lib/auth";
import { computeAnalytics } from "@/lib/challenge";
import { mutateState } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const userEmail = await getCurrentUserEmail();
    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      days?: number[];
      completed?: boolean;
      depositNote?: string;
      leftoverToWallet?: number;
    };

    const dayList = Array.isArray(body.days)
      ? body.days.filter((d) => Number.isInteger(d) && d >= 1 && d <= 365)
      : [];

    if (
      dayList.length === 0 &&
      !(body.leftoverToWallet && body.leftoverToWallet > 0)
    ) {
      return NextResponse.json(
        { error: "Provide at least one valid day (1-365)" },
        { status: 400 }
      );
    }

    const daySet = new Set(dayList);
    const nowIso = new Date().toISOString();
    const todayDate = nowIso.slice(0, 10);

    const state = await mutateState(userEmail, (current) => {
      const days = current.days.map((d) => {
        if (!daySet.has(d.day)) return d;
        const nextCompleted =
          typeof body.completed === "boolean" ? body.completed : !d.completed;
        return {
          ...d,
          completed: nextCompleted,
          completedAt: nextCompleted ? nowIso : null,
          depositNote: nextCompleted
            ? body.depositNote || d.depositNote
            : undefined,
        };
      });

      const walletSavings = [...current.walletSavings];
      if (body.leftoverToWallet && body.leftoverToWallet > 0) {
        walletSavings.unshift({
          id: crypto.randomUUID(),
          amount: Math.round(body.leftoverToWallet),
          source: "Other",
          title: "365-Day Deposit Remainder",
          date: todayDate,
          bankMarked: true,
          note: body.depositNote || "Remainder from flexible deposit",
          createdAt: nowIso,
        });
      }

      return { ...current, days, walletSavings };
    });

    return NextResponse.json({
      state,
      analytics: computeAnalytics(state),
    });
  } catch (error) {
    console.error("POST /api/challenge/toggle error:", error);
    return NextResponse.json(
      { error: "Failed to update challenge days" },
      { status: 500 }
    );
  }
}
