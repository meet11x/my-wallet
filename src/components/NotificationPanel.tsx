"use client";

import { useState } from "react";
import { Bell, Mail, Save, Send } from "lucide-react";
import type { RoadmapState } from "@/types/roadmap";

interface NotificationPanelProps {
  state: RoadmapState;
  smtpConfigured: boolean;
  storageMode: "mongodb" | "local-json";
  onSaveSettings: (payload: {
    email: string;
    reminderEnabled: boolean;
    sendOnMilestone: boolean;
    targetGoal: number;
    year: number;
  }) => Promise<void>;
  onSendEmail: (type: "reminder" | "savings" | "milestone" | "test") => Promise<{
    ok: boolean;
    message: string;
  }>;
  busy: boolean;
}

export function NotificationPanel({
  state,
  smtpConfigured,
  onSaveSettings,
  onSendEmail,
  busy,
}: NotificationPanelProps) {
  const [email, setEmail] = useState(state.settings.email);
  const [reminderEnabled, setReminderEnabled] = useState(state.settings.reminderEnabled);
  const [sendOnMilestone, setSendOnMilestone] = useState(state.settings.sendOnMilestone);
  const [targetGoal, setTargetGoal] = useState(String(state.targetGoal));
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings({
      email: email.trim(),
      reminderEnabled,
      sendOnMilestone,
      targetGoal: Math.max(1000, Number(targetGoal) || 120000),
      year: state.year,
    });
    setFeedback({ ok: true, text: "Settings saved." });
  };

  const triggerEmail = async (type: "reminder" | "savings" | "milestone" | "test") => {
    if (email.trim() !== state.settings.email) {
      await onSaveSettings({
        email: email.trim(),
        reminderEnabled,
        sendOnMilestone,
        targetGoal: Math.max(1000, Number(targetGoal) || 120000),
        year: state.year,
      });
    }
    const res = await onSendEmail(type);
    setFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0b1f3a] sm:text-lg">
            Notifications & Goal
          </h2>
          <span
            className={`font-mono-num rounded-md px-2.5 py-1 text-[11px] font-medium ${
              smtpConfigured
                ? "bg-emerald-50 text-[#0d7a5f]"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            {smtpConfigured ? "SMTP Ready" : "SMTP Not Configured"}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-800 outline-none focus:border-[#0b1f3a]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Annual Target (INR)
            </label>
            <input
              type="number"
              min={1000}
              value={targetGoal}
              onChange={(e) => setTargetGoal(e.target.value)}
              className="font-mono-num h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-[#0b1f3a] outline-none focus:border-[#0b1f3a]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 text-xs text-slate-600 sm:flex-row sm:gap-6 sm:text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              className="accent-[#0b1f3a]"
            />
            <span>Daily Reminder (8:30 PM IST)</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={sendOnMilestone}
              onChange={(e) => setSendOnMilestone(e.target.checked)}
              className="accent-[#0b1f3a]"
            />
            <span>Milestone Alerts</span>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0b1f3a] px-4 text-xs font-semibold text-white transition hover:bg-[#15345e] active:scale-[0.98] disabled:opacity-50 sm:text-sm"
          >
            <Save className="h-4 w-4" />
            Save
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => triggerEmail("test")}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0b1f3a] transition hover:border-[#0b1f3a] active:scale-[0.98] sm:text-sm"
          >
            <Send className="h-4 w-4" />
            Test Email
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => triggerEmail("reminder")}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0b1f3a] transition hover:border-[#0b1f3a] active:scale-[0.98] sm:text-sm"
          >
            <Bell className="h-4 w-4" />
            Send Reminder
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => triggerEmail("savings")}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0b1f3a] transition hover:border-[#0b1f3a] active:scale-[0.98] sm:text-sm"
          >
            <Mail className="h-4 w-4" />
            Send Summary
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              feedback.ok
                ? "border-emerald-200 bg-emerald-50 text-[#0d7a5f]"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {feedback.text}
          </div>
        )}
      </form>

      {/* Email Logs */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6">
        <h3 className="mb-3 text-sm font-bold text-[#0b1f3a] sm:text-base">
          Email Log ({state.emailLogs.length})
        </h3>
        {state.emailLogs.length === 0 ? (
          <p className="text-xs text-slate-400">No emails sent yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {state.emailLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-1 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-semibold text-[#0b1f3a]">{log.subject}</span>
                  <div className="font-mono-num text-slate-400">
                    {log.recipient} · {new Date(log.sentAt).toLocaleString()}
                  </div>
                  {log.error && <div className="text-amber-700">{log.error}</div>}
                </div>
                <span
                  className={`font-mono-num self-start rounded px-2 py-0.5 text-[11px] font-medium uppercase ${
                    log.status === "sent"
                      ? "bg-emerald-50 text-[#0d7a5f]"
                      : log.status === "preview"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
