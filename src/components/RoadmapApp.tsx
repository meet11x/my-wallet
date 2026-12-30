"use client";

import { useState } from "react";
import {
  BarChart3,
  CalendarDays,
  LogOut,
  Mail,
  Receipt,
  Wallet,
} from "lucide-react";
import { AnalyticsCharts } from "@/components/AnalyticsCharts";
import { Challenge365 } from "@/components/Challenge365";
import { ExpenseTracker } from "@/components/ExpenseTracker";
import { NotificationPanel } from "@/components/NotificationPanel";
import { SavingsWallet } from "@/components/SavingsWallet";
import {
  CHALLENGE_TOTAL_INR,
  formatINR,
  type AnalyticsSummary,
} from "@/lib/challenge";
import type {
  ExpenseCategory,
  PaymentMode,
  RoadmapState,
  WalletSource,
} from "@/types/roadmap";

type TabId = "overview" | "challenge" | "wallet" | "expenses" | "notifications";

interface RoadmapAppProps {
  userEmail: string;
  initialState: RoadmapState;
  initialAnalytics: AnalyticsSummary;
  storageMode: "mongodb" | "local-json";
  smtpConfigured: boolean;
}

export function RoadmapApp({
  userEmail,
  initialState,
  initialAnalytics,
  storageMode,
  smtpConfigured,
}: RoadmapAppProps) {
  const [state, setState] = useState<RoadmapState>(initialState);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(initialAnalytics);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [busy, setBusy] = useState(false);

  const handleToggleDays = async (
    days: number[],
    options?: { completed?: boolean; depositNote?: string; leftoverToWallet?: number }
  ) => {
    setBusy(true);
    try {
      const res = await fetch("/api/challenge/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days, ...options }),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        setAnalytics(data.analytics);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddSaving = async (payload: {
    amount: number;
    source: WalletSource;
    title: string;
    date: string;
    bankMarked: boolean;
    note?: string;
  }) => {
    setBusy(true);
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        setAnalytics(data.analytics);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBankMarked = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/wallet", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        setAnalytics(data.analytics);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSaving = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/wallet?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        setAnalytics(data.analytics);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddExpense = async (payload: {
    amount: number;
    description: string;
    category: ExpenseCategory;
    paymentMode: PaymentMode;
    date: string;
  }) => {
    setBusy(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        setAnalytics(data.analytics);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/expenses?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        setAnalytics(data.analytics);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (payload: {
    email: string;
    reminderEnabled: boolean;
    sendOnMilestone: boolean;
    targetGoal: number;
    year: number;
  }) => {
    setBusy(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        setAnalytics(data.analytics);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendEmail = async (
    type: "reminder" | "savings" | "milestone" | "test"
  ): Promise<{ ok: boolean; message: string }> => {
    setBusy(true);
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      const data = await res.json();
      if (data.state) {
        setState(data.state);
      }
      return { ok: Boolean(data.ok), message: data.message || "Done" };
    } finally {
      setBusy(false);
    }
  };

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Dashboard", icon: <BarChart3 className="h-4 w-4" /> },
    {
      id: "challenge",
      label: "365-Day Plan",
      icon: <CalendarDays className="h-4 w-4" />,
    },
    { id: "wallet", label: "Wallet", icon: <Wallet className="h-4 w-4" /> },
    { id: "expenses", label: "Expenses", icon: <Receipt className="h-4 w-4" /> },
    {
      id: "notifications",
      label: "Settings",
      icon: <Mail className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0b1f3a]">
      {/* Top Header */}
      <header className="bg-[#0b1f3a] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-bold tracking-tight text-white ring-1 ring-white/20">
              MW
            </div>
            <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              My Wallet
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs ring-1 ring-white/15 sm:flex">
              <span className="text-slate-300">Goal Left</span>
              <span className="font-mono-num font-semibold text-white">
                {formatINR(analytics.goalRemaining)}
              </span>
            </div>
            <span className="hidden max-w-[160px] truncate text-xs text-slate-300 md:inline">
              {userEmail}
            </span>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.reload();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/15 transition hover:bg-white/20 active:scale-[0.98]"
              title={`Signed in as ${userEmail}`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
        {/* Summary Strip */}
        <section className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="card-hover rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Total Saved</span>
              <span className="font-mono-num font-semibold text-[#0b1f3a]">
                {analytics.goalPercent}%
              </span>
            </div>
            <div className="font-mono-num mt-2 text-xl font-medium tracking-tight text-[#0b1f3a] sm:text-2xl">
              {formatINR(analytics.totalSaved)}
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#0b1f3a] transition-all duration-500"
                style={{ width: `${Math.min(100, analytics.goalPercent)}%` }}
              />
            </div>
            <div className="font-mono-num mt-2 text-[11px] text-slate-400">
              Target {formatINR(analytics.targetGoal)}
            </div>
          </div>

          <div className="card-hover rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>365-Day Plan</span>
              <span className="font-mono-num font-semibold text-[#0d7a5f]">
                {analytics.challengeCompletedDays}/365
              </span>
            </div>
            <div className="font-mono-num mt-2 text-xl font-medium tracking-tight text-[#0b1f3a] sm:text-2xl">
              {formatINR(analytics.challengeSaved)}
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#0d7a5f] transition-all duration-500"
                style={{ width: `${Math.min(100, analytics.challengePercent)}%` }}
              />
            </div>
            <div className="font-mono-num mt-2 text-[11px] text-slate-400">
              Pool {formatINR(CHALLENGE_TOTAL_INR)}
            </div>
          </div>

          <div className="card-hover rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>SIP & Cash</span>
              <span className="font-mono-num text-slate-400">
                {state.walletSavings.length}
              </span>
            </div>
            <div className="font-mono-num mt-2 text-xl font-medium tracking-tight text-[#0b1f3a] sm:text-2xl">
              {formatINR(analytics.walletSaved)}
            </div>
            <div className="font-mono-num mt-3 truncate text-[11px] text-slate-400">
              SIP {formatINR(analytics.walletBySource.SIP)} · Cash{" "}
              {formatINR(analytics.walletBySource.Cash)}
            </div>
          </div>

          <div className="card-hover rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Expenses</span>
              <span className="font-mono-num text-rose-600">
                {state.expenses.length}
              </span>
            </div>
            <div className="font-mono-num mt-2 text-xl font-medium tracking-tight text-rose-700 sm:text-2xl">
              {formatINR(analytics.totalExpenses)}
            </div>
            <div className="font-mono-num mt-3 truncate text-[11px] text-slate-400">
              Net{" "}
              <span
                className={
                  analytics.netCashflow >= 0
                    ? "font-medium text-[#0d7a5f]"
                    : "font-medium text-rose-700"
                }
              >
                {formatINR(analytics.netCashflow)}
              </span>
            </div>
          </div>
        </section>

        {/* Navigation Tabs */}
        <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 pb-px">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${
                  active
                    ? "border-[#0b1f3a] text-[#0b1f3a]"
                    : "border-transparent text-slate-500 hover:text-[#0b1f3a]"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Active View */}
        <main key={activeTab} className="animate-panel">
          {activeTab === "overview" && (
            <AnalyticsCharts state={state} analytics={analytics} />
          )}
          {activeTab === "challenge" && (
            <Challenge365
              state={state}
              analytics={analytics}
              onToggleDays={handleToggleDays}
              busy={busy}
            />
          )}
          {activeTab === "wallet" && (
            <SavingsWallet
              state={state}
              analytics={analytics}
              onAddSaving={handleAddSaving}
              onToggleBankMarked={handleToggleBankMarked}
              onDeleteSaving={handleDeleteSaving}
              busy={busy}
            />
          )}
          {activeTab === "expenses" && (
            <ExpenseTracker
              state={state}
              analytics={analytics}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              busy={busy}
            />
          )}
          {activeTab === "notifications" && (
            <NotificationPanel
              state={state}
              smtpConfigured={smtpConfigured}
              storageMode={storageMode}
              onSaveSettings={handleSaveSettings}
              onSendEmail={handleSendEmail}
              busy={busy}
            />
          )}
        </main>
      </div>
    </div>
  );
}
