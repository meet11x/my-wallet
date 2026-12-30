"use client";

import { useState } from "react";
import { CheckCircle2, Landmark, Plus, Trash2 } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { formatINR, type AnalyticsSummary } from "@/lib/challenge";
import type { RoadmapState, WalletSource } from "@/types/roadmap";

interface SavingsWalletProps {
  state: RoadmapState;
  analytics: AnalyticsSummary;
  onAddSaving: (payload: {
    amount: number;
    source: WalletSource;
    title: string;
    date: string;
    bankMarked: boolean;
    note?: string;
  }) => Promise<void>;
  onToggleBankMarked: (id: string) => Promise<void>;
  onDeleteSaving: (id: string) => Promise<void>;
  busy: boolean;
}

const SOURCES: WalletSource[] = ["SIP", "Cash", "FD/RD", "Bonus", "Other"];

export function SavingsWallet({
  state,
  analytics,
  onAddSaving,
  onToggleBankMarked,
  onDeleteSaving,
  busy,
}: SavingsWalletProps) {
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState<WalletSource>("SIP");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bankMarked, setBankMarked] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;

    await onAddSaving({
      amount: num,
      source,
      title: title.trim() || `${source} Saving`,
      date,
      bankMarked,
    });

    setAmount("");
    setTitle("");
  };

  const applyPreset = (
    presetAmt: number,
    presetSource: WalletSource,
    presetTitle: string
  ) => {
    setAmount(String(presetAmt));
    setSource(presetSource);
    setTitle(presetTitle);
  };

  return (
    <div className="space-y-5">
      {/* Source Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {SOURCES.map((src) => (
          <div
            key={src}
            className="card-hover rounded-xl border border-slate-200/90 bg-white p-4"
          >
            <div className="text-xs font-medium text-slate-500">{src}</div>
            <div className="font-mono-num mt-1 text-base font-medium text-[#0b1f3a] sm:text-lg">
              {formatINR(analytics.walletBySource[src] || 0)}
            </div>
          </div>
        ))}
      </div>

      {/* Add Wallet Saving Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6"
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-[#0b1f3a] sm:text-lg">
            Add Saving
          </h2>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset(2000, "SIP", "Monthly SIP")}
              className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-[#0b1f3a] hover:text-[#0b1f3a]"
            >
              + ₹2,000 SIP
            </button>
            <button
              type="button"
              onClick={() => applyPreset(5000, "SIP", "Index SIP")}
              className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-[#0b1f3a] hover:text-[#0b1f3a]"
            >
              + ₹5,000 SIP
            </button>
            <button
              type="button"
              onClick={() => applyPreset(500, "Cash", "Cash Deposit")}
              className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-[#0b1f3a] hover:text-[#0b1f3a]"
            >
              + ₹500 Cash
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
              placeholder="5000"
              className="font-mono-num h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-[#0b1f3a] outline-none focus:border-[#0b1f3a]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Type
            </label>
            <CustomSelect
              value={source}
              onChange={(val) => setSource(val)}
              options={SOURCES.map((s) => ({ value: s, label: s }))}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nifty 50 SIP"
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-[#0b1f3a]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="font-mono-num h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-[#0b1f3a]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={bankMarked}
              onChange={(e) => setBankMarked(e.target.checked)}
              className="accent-[#0b1f3a]"
            />
            <span>Mark bank transfer as Got It</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] px-5 text-sm font-semibold text-white transition hover:bg-[#15345e] active:scale-[0.98] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {busy ? "Adding..." : "Add to Wallet"}
          </button>
        </div>
      </form>

      {/* Wallet Ledger */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6">
        <h3 className="mb-4 text-sm font-bold text-[#0b1f3a] sm:text-base">
          History ({state.walletSavings.length})
        </h3>

        {state.walletSavings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
            No entries yet
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {state.walletSavings.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-slate-100 p-2 text-[#0b1f3a]">
                    <Landmark className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#0b1f3a]">
                        {item.title}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.source}
                      </span>
                    </div>
                    <div className="font-mono-num text-xs text-slate-400">
                      {item.date}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="font-mono-num text-sm font-medium text-[#0d7a5f] sm:text-base">
                    +{formatINR(item.amount)}
                  </span>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onToggleBankMarked(item.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-[0.97] ${
                      item.bankMarked
                        ? "border-emerald-200 bg-emerald-50 text-[#0d7a5f]"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {item.bankMarked ? "Got It" : "Pending"}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDeleteSaving(item.id)}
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
