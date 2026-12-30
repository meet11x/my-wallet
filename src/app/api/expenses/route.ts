import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserEmail } from "@/lib/auth";
import { computeAnalytics } from "@/lib/challenge";
import { mutateState } from "@/lib/db";
import type { ExpenseCategory, PaymentMode } from "@/types/roadmap";

const VALID_CATEGORIES: ExpenseCategory[] = [
  "Food & Snacks",
  "Transport",
  "Shopping",
  "Bills & Utilities",
  "Entertainment",
  "Health",
  "Other",
];

const VALID_MODES: PaymentMode[] = ["UPI", "Cash", "Card", "NetBanking"];

export async function POST(req: NextRequest) {
  try {
    const userEmail = await getCurrentUserEmail();
    if (!userEmail) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      amount?: number;
      description?: string;
      category?: ExpenseCategory;
      paymentMode?: PaymentMode;
      date?: string;
    };

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Expense amount must be greater than 0" },
        { status: 400 }
      );
    }

    const category: ExpenseCategory = VALID_CATEGORIES.includes(
      body.category as ExpenseCategory
    )
      ? (body.category as ExpenseCategory)
      : "Food & Snacks";

    const paymentMode: PaymentMode = VALID_MODES.includes(
      body.paymentMode as PaymentMode
    )
      ? (body.paymentMode as PaymentMode)
      : "UPI";

    const nowIso = new Date().toISOString();
    const entry = {
      id: crypto.randomUUID(),
      amount: Math.round(amount),
      description: (body.description || "Daily Expense").trim().slice(0, 100),
      category,
      paymentMode,
      date: body.date || nowIso.slice(0, 10),
      createdAt: nowIso,
    };

    const state = await mutateState(userEmail, (current) => ({
      ...current,
      expenses: [entry, ...current.expenses],
    }));

    return NextResponse.json({
      state,
      analytics: computeAnalytics(state),
      entry,
    });
  } catch (error) {
    console.error("POST /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to add expense" },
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
      expenses: current.expenses.filter((e) => e.id !== id),
    }));

    return NextResponse.json({
      state,
      analytics: computeAnalytics(state),
    });
  } catch (error) {
    console.error("DELETE /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to delete expense" },
      { status: 500 }
    );
  }
}
