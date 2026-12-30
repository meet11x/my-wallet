import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserEmail } from "@/lib/auth";
import { computeAnalytics } from "@/lib/challenge";
import { mutateState } from "@/lib/db";
import type { WalletSource } from "@/types/roadmap";

const VALID_SOURCES: WalletSource[] = ["SIP", "Cash", "FD/RD", "Bonus", "Other"];

export async function POST(req: NextRequest) {
  try {
    const userEmail = await getCurrentUserEmail();
    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      amount?: number;
      source?: WalletSource;
      title?: string;
      date?: string;
      bankMarked?: boolean;
      note?: string;
    };

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }

    const source: WalletSource = VALID_SOURCES.includes(
      body.source as WalletSource
    )
      ? (body.source as WalletSource)
      : "SIP";

    const nowIso = new Date().toISOString();
    const entry = {
      id: crypto.randomUUID(),
      amount: Math.round(amount),
      source,
      title: (body.title || `${source} Saving`).trim().slice(0, 80),
      date: body.date || nowIso.slice(0, 10),
      bankMarked: body.bankMarked ?? true,
      note: body.note?.trim().slice(0, 200),
      createdAt: nowIso,
    };

    const state = await mutateState(userEmail, (current) => ({
      ...current,
      walletSavings: [entry, ...current.walletSavings],
    }));

    return NextResponse.json({
      state,
      analytics: computeAnalytics(state),
      entry,
    });
  } catch (error) {
    console.error("POST /api/wallet error:", error);
    return NextResponse.json(
      { error: "Failed to add wallet saving" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const userEmail = await getCurrentUserEmail();
    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as { id?: string; bankMarked?: boolean };
    if (!body.id) {
      return NextResponse.json({ error: "Missing entry id" }, { status: 400 });
    }

    const state = await mutateState(userEmail, (current) => ({
      ...current,
      walletSavings: current.walletSavings.map((w) =>
        w.id === body.id
          ? {
              ...w,
              bankMarked:
                typeof body.bankMarked === "boolean"
                  ? body.bankMarked
                  : !w.bankMarked,
            }
          : w
      ),
    }));

    return NextResponse.json({
      state,
      analytics: computeAnalytics(state),
    });
  } catch (error) {
    console.error("PATCH /api/wallet error:", error);
    return NextResponse.json(
      { error: "Failed to update wallet saving" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const userEmail = await getCurrentUserEmail();
    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    const state = await mutateState(userEmail, (current) => ({
      ...current,
      walletSavings: current.walletSavings.filter((w) => w.id !== id),
    }));

    return NextResponse.json({
      state,
      analytics: computeAnalytics(state),
    });
  } catch (error) {
    console.error("DELETE /api/wallet error:", error);
    return NextResponse.json(
      { error: "Failed to delete wallet saving" },
      { status: 500 }
    );
  }
}
