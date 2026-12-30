"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { formatINR, type AnalyticsSummary } from "@/lib/challenge";
import type { ExpenseCategory, PaymentMode, RoadmapState } from "@/types/roadmap";

interface ExpenseTrackerProps {
  state: RoadmapState;
  analytics: AnalyticsSummary;
  onAddExpense: (payload: {
    amount: number;
    description: string;
    category: ExpenseCategory;
    paymentMode: PaymentMode;
    date: string;
  }) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  busy: boolean;
}

const CATEGORIES: ExpenseCategory[] = [
  "Food & Snacks",
  "Transport",
  "Shopping",
  "Bills & Utilities",
  "Entertainment",
  "Health",
  "Other",
];

const MODES: PaymentMode[] = ["UPI", "Cash", "Card", "NetBanking"];

export function ExpenseTracker({
  state,
  analytics,
  onAddExpense,
  onDeleteExpense,
  busy,
}: ExpenseTrackerProps) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Food & Snacks");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;

    await onAddExpense({
      amount: num,
      description: description.trim() || category,
      category,
      paymentMode,
      date,
    });

    setAmount("");
    setDescription("");
  };

  const applyPreset = (amt: number, desc: string, cat: ExpenseCategory) => {
    setAmount(String(amt));
    setDescription(desc);
    setCategory(cat);
  };

  return (
    <div className="space-y-5">
      {/* Add Expense Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6"
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-[#0b1f3a] sm:text-lg">
            Add Expense
          </h2>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset(30, "Snacks", "Food & Snacks")}
              className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-[#0b1f3a] hover:text-[#0b1f3a]"
            >
              ₹30 Snacks
            </button>
            <button
              type="button"
              onClick={() => applyPreset(50, "Tea / Coffee", "Food & Snacks")}
              className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-[#0b1f3a] hover:text-[#0b1f3a]"
            >
              ₹50 Chai
            </button>
            <button
              type="button"
              onClick={() => applyPreset(100, "Auto / Metro", "Transport")}
              className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-[#0b1f3a] hover:text-[#0b1f3a]"
            >
              ₹100 Travel
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Amount (INR)
            </label>
            <input
              type="number"
              required
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="30"
              className="font-mono-num h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-[#0b1f3a] outline-none focus:border-[#0b1f3a]"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Snacks"
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-[#0b1f3a]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Category
            </label>
            <CustomSelect
              value={category}
              onChange={(val) => setCategory(val)}
              options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Mode & Date
            </label>
            <div className="flex gap-2">
              <CustomSelect
                className="w-28 shrink-0"
                value={paymentMode}
                onChange={(val) => setPaymentMode(val)}
                options={MODES.map((m) => ({ value: m, label: m }))}
              />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="font-mono-num h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-[#0b1f3a]"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-500">
            Total{" "}
            <span className="font-mono-num font-semibold text-rose-700">
              {formatINR(analytics.totalExpenses)}
            </span>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] px-5 text-sm font-semibold text-white transition hover:bg-[#15345e] active:scale-[0.98] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {busy ? "Saving..." : "Add Expense"}
          </button>
        </div>
      </form>

      {/* Expense List */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6">
        <h3 className="mb-4 text-sm font-bold text-[#0b1f3a] sm:text-base">
          History ({state.expenses.length})
        </h3>

        {state.expenses.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
            No expenses yet
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {state.expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#0b1f3a]">
                      {exp.description}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {exp.category}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                      {exp.paymentMode}
                    </span>
                  </div>
                  <div className="font-mono-num mt-0.5 text-xs text-slate-400">
                    {exp.date}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-sm font-medium text-rose-700 sm:text-base">
                    -{formatINR(exp.amount)}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDeleteExpense(exp.id)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
