"use client";

import { useMemo, useState } from "react";
import { Calendar, Check, CheckCircle2, Filter } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import {
  CHALLENGE_TOTAL_INR,
  formatINR,
  getDateLabelForDay,
  getMonthIndexForDay,
  MONTH_NAMES,
  suggestDaysForAmount,
  type AllocationStrategy,
  type AnalyticsSummary,
} from "@/lib/challenge";
import type { ChallengeDay, RoadmapState } from "@/types/roadmap";

interface Challenge365Props {
  state: RoadmapState;
  analytics: AnalyticsSummary;
  onToggleDays: (
    days: number[],
    options?: { completed?: boolean; depositNote?: string; leftoverToWallet?: number }
  ) => Promise<void>;
  busy: boolean;
}

export function Challenge365({
  state,
  analytics,
  onToggleDays,
  busy,
}: Challenge365Props) {
  const [amountInput, setAmountInput] = useState<string>("300");
  const [strategy, setStrategy] = useState<AllocationStrategy>("exact-or-greedy");
  const [sendRemainderToWallet, setSendRemainderToWallet] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");
  const [monthFilter, setMonthFilter] = useState<number | "all">("all");

  const parsedAmount = Math.max(0, Math.floor(Number(amountInput) || 0));

  const suggestion = useMemo(
    () => suggestDaysForAmount(state.days, parsedAmount, strategy),
    [state.days, parsedAmount, strategy]
  );

  const filteredDays = useMemo(() => {
    return state.days.filter((d) => {
      if (statusFilter === "pending" && d.completed) return false;
      if (statusFilter === "completed" && !d.completed) return false;
      if (monthFilter !== "all" && getMonthIndexForDay(state.year, d.day) !== monthFilter) {
        return false;
      }
      return true;
    });
  }, [state.days, state.year, statusFilter, monthFilter]);

  const handleApplySuggestion = async () => {
    if (suggestion.selectedDays.length === 0 && suggestion.remainder <= 0) return;
    await onToggleDays(suggestion.selectedDays, {
      completed: true,
      depositNote: `Deposit ${formatINR(parsedAmount)}`,
      leftoverToWallet: sendRemainderToWallet ? suggestion.remainder : 0,
    });
  };

  return (
    <div className="space-y-5">
      {/* Deposit Box */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-[#0b1f3a] sm:text-lg">
            Quick Deposit
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {[100, 300, 500, 1000, 2000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmountInput(String(preset))}
                className={`font-mono-num rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-[0.97] ${
                  parsedAmount === preset
                    ? "border-[#0b1f3a] bg-[#0b1f3a] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:border-[#0b1f3a] hover:text-[#0b1f3a]"
                }`}
              >
                {formatINR(preset)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Amount (INR)
            </label>
            <input
              type="number"
              min={1}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="300"
              className="font-mono-num h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-[#0b1f3a] outline-none transition focus:border-[#0b1f3a]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Match Rule
            </label>
            <CustomSelect
              value={strategy}
              onChange={(val) => setStrategy(val)}
              options={[
                { value: "exact-or-greedy", label: "Exact Day Match First" },
                { value: "largest-first", label: "Largest Days First" },
                { value: "smallest-first", label: "Smallest Days First" },
              ]}
            />
          </div>

          <div className="flex items-end sm:col-span-2 lg:col-span-1">
            <button
              type="button"
              disabled={busy || (suggestion.selectedDays.length === 0 && suggestion.remainder <= 0)}
              onClick={handleApplySuggestion}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] px-4 text-sm font-semibold text-white transition hover:bg-[#15345e] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {busy ? "Saving..." : "Mark Got It"}
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs">
          <div className="font-mono-num text-slate-600">
            {suggestion.selectedDays.length > 0 ? (
              <span>
                Covers{" "}
                <strong className="text-[#0b1f3a]">
                  {suggestion.selectedDays
                    .slice(0, 5)
                    .map((d) => `Day ${d}`)
                    .join(", ")}
                  {suggestion.selectedDays.length > 5
                    ? ` +${suggestion.selectedDays.length - 5}`
                    : ""}
                </strong>{" "}
                ({formatINR(suggestion.coveredAmount)})
              </span>
            ) : (
              <span>No matching unpaid days</span>
            )}
          </div>

          {suggestion.remainder > 0 && (
            <label className="flex cursor-pointer items-center gap-2 text-slate-600">
              <input
                type="checkbox"
                checked={sendRemainderToWallet}
                onChange={(e) => setSendRemainderToWallet(e.target.checked)}
                className="accent-[#0b1f3a]"
              />
              <span>
                Move {formatINR(suggestion.remainder)} remainder to Wallet
              </span>
            </label>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <Calendar className="h-4 w-4 text-[#0b1f3a]" />
          <span className="font-mono-num font-semibold text-[#0b1f3a]">
            {analytics.challengeCompletedDays}/365
          </span>
          <span className="font-mono-num text-slate-400">
            {formatINR(analytics.challengeSaved)} / {formatINR(CHALLENGE_TOTAL_INR)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs">
            {(["all", "pending", "completed"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`rounded-md px-2.5 py-1 capitalize transition ${
                  statusFilter === f
                    ? "bg-[#0b1f3a] font-semibold text-white"
                    : "text-slate-600 hover:text-[#0b1f3a]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <CustomSelect
            size="sm"
            className="w-36"
            icon={<Filter className="h-3.5 w-3.5" />}
            value={monthFilter === "all" ? "all" : String(monthFilter)}
            onChange={(val) =>
              setMonthFilter(val === "all" ? "all" : Number(val))
            }
            options={[
              { value: "all", label: "All Months" },
              ...MONTH_NAMES.map((m, idx) => ({
                value: String(idx),
                label: m,
              })),
            ]}
          />
        </div>
      </div>

      {/* 365-Day Grid */}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
        {filteredDays.map((d: ChallengeDay) => {
          const isHighlighted = suggestion.selectedDays.includes(d.day) && !d.completed;
          return (
            <button
              key={d.day}
              type="button"
              disabled={busy}
              onClick={() => onToggleDays([d.day])}
              className={`flex flex-col items-start justify-between rounded-xl border p-2.5 text-left transition-all active:scale-[0.96] ${
                d.completed
                  ? "border-[#0b1f3a] bg-[#0b1f3a] text-white"
                  : isHighlighted
                    ? "border-[#0b1f3a] bg-[#0b1f3a]/10 text-[#0b1f3a]"
                    : "border-slate-200 bg-white text-slate-700 hover:border-[#0b1f3a]/50"
              }`}
            >
              <div className="font-mono-num flex w-full items-center justify-between text-[10px] opacity-70">
                <span>D{d.day}</span>
                {d.completed && <Check className="h-3 w-3 text-emerald-300" />}
              </div>
              <div className="font-mono-num mt-1 text-sm font-medium">₹{d.amount}</div>
              <div className="font-mono-num text-[10px] opacity-70">
                {getDateLabelForDay(state.year, d.day)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
