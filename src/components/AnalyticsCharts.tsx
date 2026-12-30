"use client";

import { useState } from "react";
import {
  Award,
  CheckCircle2,
  Download,
  Flame,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  CHALLENGE_TOTAL_INR,
  formatINR,
  type AnalyticsSummary,
} from "@/lib/challenge";
import type { RoadmapState } from "@/types/roadmap";

interface AnalyticsChartsProps {
  state: RoadmapState;
  analytics: AnalyticsSummary;
}

export function AnalyticsCharts({ state, analytics }: AnalyticsChartsProps) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const maxMonthlyValue = Math.max(
    1000,
    ...analytics.monthly.map((m) => Math.max(m.totalSaved, m.expenses))
  );

  const milestones = [
    {
      label: "First Step",
      desc: "Complete 1 day",
      achieved: analytics.challengeCompletedDays >= 1,
    },
    {
      label: "7-Day Streak",
      desc: "7 days in a row",
      achieved: analytics.longestStreak >= 7,
    },
    {
      label: "30-Day Streak",
      desc: "30 days in a row",
      achieved: analytics.longestStreak >= 30,
    },
    {
      label: "25,000 Saved",
      desc: "Quarter-lakh mark",
      achieved: analytics.totalSaved >= 25000,
    },
    {
      label: "66,795 Master",
      desc: "Full 365-day total",
      achieved: analytics.challengeSaved >= CHALLENGE_TOTAL_INR,
    },
    {
      label: "1.2L Goal",
      desc: "Annual target hit",
      achieved: analytics.totalSaved >= analytics.targetGoal,
    },
  ];

  const handleExportCsv = () => {
    const rows = [
      ["Type", "Date", "Title/Description", "Category/Source", "Amount (INR)", "Status"],
      ...state.days
        .filter((d) => d.completed)
        .map((d) => [
          "365-Challenge",
          d.completedAt ? d.completedAt.slice(0, 10) : `${state.year}`,
          `Day ${d.day}`,
          "365-Day Challenge",
          String(d.amount),
          "Completed",
        ]),
      ...state.walletSavings.map((w) => [
        "Wallet Saving",
        w.date,
        w.title,
        w.source,
        String(w.amount),
        w.bankMarked ? "Bank Marked" : "Pending Bank",
      ]),
      ...state.expenses.map((e) => [
        "Expense",
        e.date,
        e.description,
        e.category,
        String(e.amount),
        e.paymentMode,
      ]),
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `my-roadmap-${state.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const expenseCategories = Object.entries(analytics.expensesByCategory).sort(
    (a, b) => b[1] - a[1]
  );

  const walletSources = Object.entries(analytics.walletBySource).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="space-y-5">
      {/* Pace Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0f294a]">
            <TrendingUp className="h-4 w-4" />
            <span>Annual Projection</span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Projected annual savings at current pace:{" "}
            <span className="font-mono-num font-semibold text-[#0f294a]">
              {formatINR(analytics.projectedAnnualTotal)}
            </span>{" "}
            against{" "}
            <span className="font-mono-num font-semibold text-[#0d7a5f]">
              {formatINR(analytics.targetGoal)}
            </span>{" "}
            target.
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-[#0f294a] transition hover:border-[#0f294a] hover:bg-slate-100 active:scale-[0.98] sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Monthly Cashflow Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0b1f3a] sm:text-lg">
              Monthly Cashflow
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0f294a]" />
              Saved
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" />
              Expenses
            </span>
          </div>
        </div>

        <div className="relative flex h-56 items-end gap-1.5 pt-6 sm:gap-3">
          {analytics.monthly.map((m) => {
            const savedHeight = Math.round((m.totalSaved / maxMonthlyValue) * 100);
            const expHeight = Math.round((m.expenses / maxMonthlyValue) * 100);
            const isHovered = hoveredMonth === m.monthIndex;

            return (
              <div
                key={m.month}
                onMouseEnter={() => setHoveredMonth(m.monthIndex)}
                onMouseLeave={() => setHoveredMonth(null)}
                onClick={() =>
                  setHoveredMonth(isHovered ? null : m.monthIndex)
                }
                className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
              >
                {isHovered && (
                  <div className="pointer-events-none absolute -top-2 z-20 w-44 -translate-y-full rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
                    <div className="font-semibold text-[#0f294a]">
                      {m.month} {state.year}
                    </div>
                    <div className="font-mono-num mt-1.5 flex justify-between text-[#0d7a5f]">
                      <span>Saved:</span>
                      <span>{formatINR(m.totalSaved)}</span>
                    </div>
                    <div className="font-mono-num flex justify-between text-slate-500">
                      <span>Challenge:</span>
                      <span>{formatINR(m.challengeSaved)}</span>
                    </div>
                    <div className="font-mono-num flex justify-between text-slate-500">
                      <span>Wallet:</span>
                      <span>{formatINR(m.walletSaved)}</span>
                    </div>
                    <div className="font-mono-num mt-1 flex justify-between text-rose-700">
                      <span>Expenses:</span>
                      <span>{formatINR(m.expenses)}</span>
                    </div>
                  </div>
                )}

                <div className="flex h-40 w-full items-end justify-center gap-0.5 sm:gap-1">
                  <div
                    style={{
                      height: `${Math.max(savedHeight, m.totalSaved > 0 ? 4 : 0)}%`,
                    }}
                    className="w-2 rounded-t-sm bg-[#0f294a] transition-all duration-300 group-hover:bg-[#1b467a] sm:w-3.5"
                  />
                  <div
                    style={{
                      height: `${Math.max(expHeight, m.expenses > 0 ? 4 : 0)}%`,
                    }}
                    className="w-2 rounded-t-sm bg-rose-600 transition-all duration-300 group-hover:bg-rose-500 sm:w-3.5"
                  />
                </div>
                <span className="font-mono-num mt-2 text-[10px] font-medium text-slate-500 group-hover:text-[#0f294a] sm:text-[11px]">
                  {m.month}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Breakdown Cards */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#0f294a] sm:text-base">
              <Wallet className="h-4 w-4" />
              Savings Sources
            </h3>
            <span className="font-mono-num text-xs font-semibold text-slate-600">
              {formatINR(analytics.totalSaved)}
            </span>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-medium text-slate-700">365-Day Plan</span>
                <span className="font-mono-num font-semibold text-[#0f294a]">
                  {formatINR(analytics.challengeSaved)} / {formatINR(CHALLENGE_TOTAL_INR)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#0f294a] transition-all duration-500"
                  style={{ width: `${Math.min(100, analytics.challengePercent)}%` }}
                />
              </div>
            </div>

            {walletSources.map(([source, amt]) => {
              const pct =
                analytics.totalSaved > 0
                  ? Math.round((amt / analytics.totalSaved) * 100)
                  : 0;
              return (
                <div key={source}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      Wallet: {source}
                    </span>
                    <span className="font-mono-num font-semibold text-[#0d7a5f]">
                      {formatINR(amt)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0d7a5f] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#0f294a] sm:text-base">
              <Receipt className="h-4 w-4 text-rose-700" />
              Expense Categories
            </h3>
            <span className="font-mono-num text-xs font-semibold text-slate-600">
              {formatINR(analytics.totalExpenses)}
            </span>
          </div>

          <div className="space-y-3.5">
            {expenseCategories.map(([cat, amt]) => {
              const pct =
                analytics.totalExpenses > 0
                  ? Math.round((amt / analytics.totalExpenses) * 100)
                  : 0;
              return (
                <div key={cat}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{cat}</span>
                    <span className="font-mono-num font-semibold text-rose-700">
                      {formatINR(amt)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-rose-600 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Milestones & Streaks */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#0f294a] sm:text-base">
            <Award className="h-4 w-4" />
            Milestones and Streaks
          </h3>
          <span className="font-mono-num inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-[#0f294a]">
            <Flame className="h-3.5 w-3.5 text-amber-600" />
            Longest Streak: {analytics.longestStreak} days
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {milestones.map((m) => (
            <div
              key={m.label}
              className={`rounded-xl border p-3.5 transition ${
                m.achieved
                  ? "border-[#0f294a]/30 bg-[#0f294a]/5"
                  : "border-slate-200 bg-slate-50 opacity-65"
              }`}
            >
              <div className="flex items-center justify-between">
                <CheckCircle2
                  className={`h-4 w-4 ${
                    m.achieved ? "text-[#0d7a5f]" : "text-slate-400"
                  }`}
                />
                <span className="font-mono-num text-[10px] font-semibold uppercase text-slate-500">
                  {m.achieved ? "Done" : "Pending"}
                </span>
              </div>
              <div className="mt-2 text-xs font-bold text-[#0f294a] sm:text-sm">
                {m.label}
              </div>
              <div className="text-[11px] text-slate-500">{m.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
