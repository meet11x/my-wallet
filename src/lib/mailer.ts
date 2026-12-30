import nodemailer from "nodemailer";
import { computeAnalytics, formatINR, getTodayDayNumber } from "@/lib/challenge";
import type { EmailLog, RoadmapState } from "@/types/roadmap";

export type EmailKind = "reminder" | "savings" | "milestone" | "test";

export interface SendEmailResult {
  ok: boolean;
  configured: boolean;
  log: EmailLog;
  message: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

function buildEmailContent(state: RoadmapState, kind: EmailKind, customNote?: string) {
  const stats = computeAnalytics(state);
  const todayDay = getTodayDayNumber();
  const todayChallenge = state.days.find((d) => d.day === todayDay);

  const subjectMap: Record<EmailKind, string> = {
    reminder: `Daily Savings Reminder: Day ${todayDay} (${formatINR(todayDay)}) | ${stats.goalPercent}% of Goal`,
    savings: `Savings Logged: Total Saved ${formatINR(stats.totalSaved)} (${stats.goalPercent}%)`,
    milestone: `Milestone Reached: ${stats.goalPercent}% of Your ${formatINR(stats.targetGoal)} Roadmap`,
    test: `My Roadmap Test Email | ${formatINR(stats.totalSaved)} Saved`,
  };

  const subject = subjectMap[kind];

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b;">
      <div style="background: linear-gradient(135deg, #059669, #0284c7); padding: 24px 28px;">
        <h1 style="margin: 0; font-size: 22px; color: #ffffff;">My Roadmap ${state.year}</h1>
        <p style="margin: 6px 0 0; font-size: 14px; color: #e2e8f0;">
          ${kind === "reminder" ? "Daily 365-Day Savings Check-In" : "Your Savings & Goal Update"}
        </p>
      </div>

      <div style="padding: 24px 28px;">
        ${
          customNote
            ? `<div style="background: #1e293b; border-left: 4px solid #10b981; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px; font-size: 14px; color: #e2e8f0;">${customNote}</div>`
            : ""
        }

        <div style="background: #1e293b; border-radius: 12px; padding: 18px; margin-bottom: 18px;">
          <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8;">Annual Goal Progress</div>
          <div style="font-size: 28px; font-weight: 700; color: #10b981; margin: 6px 0;">
            ${formatINR(stats.totalSaved)} <span style="font-size: 15px; color: #94a3b8; font-weight: 400;">/ ${formatINR(stats.targetGoal)}</span>
          </div>
          <div style="background: #0f172a; border-radius: 999px; height: 10px; overflow: hidden; margin-top: 8px;">
            <div style="background: #10b981; width: ${Math.min(100, stats.goalPercent)}%; height: 100%;"></div>
          </div>
          <div style="font-size: 13px; color: #cbd5e1; margin-top: 8px;">
            <strong>${stats.goalPercent}%</strong> achieved &bull; <strong>${formatINR(stats.goalRemaining)}</strong> remaining
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px;">
          <tr>
            <td style="background: #1e293b; padding: 14px; border-radius: 10px; width: 48%;">
              <div style="font-size: 12px; color: #94a3b8;">365-Day Challenge</div>
              <div style="font-size: 18px; font-weight: 700; color: #38bdf8; margin-top: 4px;">${formatINR(stats.challengeSaved)}</div>
              <div style="font-size: 12px; color: #cbd5e1;">${stats.challengeCompletedDays} / 365 days done</div>
            </td>
            <td style="width: 4%;"></td>
            <td style="background: #1e293b; padding: 14px; border-radius: 10px; width: 48%;">
              <div style="font-size: 12px; color: #94a3b8;">Savings Wallet (SIP/Cash)</div>
              <div style="font-size: 18px; font-weight: 700; color: #a78bfa; margin-top: 4px;">${formatINR(stats.walletSaved)}</div>
              <div style="font-size: 12px; color: #cbd5e1;">Expenses: ${formatINR(stats.totalExpenses)}</div>
            </td>
          </tr>
        </table>

        <div style="background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 14px; font-size: 14px; color: #e2e8f0;">
          <strong>Today (Day ${todayDay}):</strong>
          ${
            todayChallenge?.completed
              ? `Already marked saved (${formatINR(todayDay)}).`
              : `Suggested saving is <strong>${formatINR(todayDay)}</strong>, or add any amount to cover matching days in your dashboard.`
          }
        </div>
      </div>

      <div style="padding: 16px 28px; background: #020617; font-size: 12px; color: #64748b; text-align: center;">
        Sent via My Roadmap &bull; Nodemailer
      </div>
    </div>
  `;

  const text = `My Roadmap ${state.year} (${kind.toUpperCase()})
Total Saved: ${formatINR(stats.totalSaved)} / ${formatINR(stats.targetGoal)} (${stats.goalPercent}%)
365-Day Challenge: ${formatINR(stats.challengeSaved)} (${stats.challengeCompletedDays}/365 days)
Wallet Savings (SIP/Cash/etc): ${formatINR(stats.walletSaved)}
Total Expenses: ${formatINR(stats.totalExpenses)}
Today (Day ${todayDay}): ${todayChallenge?.completed ? "Completed" : `Suggested ${formatINR(todayDay)}`}
${customNote ? `\nNote: ${customNote}` : ""}`;

  return { subject, html, text };
}

export async function sendRoadmapEmail(
  state: RoadmapState,
  kind: EmailKind,
  recipientOverride?: string,
  customNote?: string
): Promise<SendEmailResult> {
  const recipient = (recipientOverride || state.settings.email || "").trim();
  const { subject, html, text } = buildEmailContent(state, kind, customNote);

  if (!recipient) {
    const log: EmailLog = {
      id: crypto.randomUUID(),
      type: kind,
      recipient: "(none)",
      subject,
      status: "failed",
      error: "No recipient email configured",
      sentAt: new Date().toISOString(),
    };
    return {
      ok: false,
      configured: isSmtpConfigured(),
      log,
      message: "Please enter your email address in Notification Settings first.",
    };
  }

  if (!isSmtpConfigured()) {
    const log: EmailLog = {
      id: crypto.randomUUID(),
      type: kind,
      recipient,
      subject,
      status: "preview",
      error: "SMTP environment variables not configured",
      sentAt: new Date().toISOString(),
    };
    return {
      ok: false,
      configured: false,
      log,
      message:
        "SMTP is not configured yet. Add SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS to .env.local (or Vercel Environment Variables) to send real emails.",
    };
  }

  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === "true" || port === 465;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: recipient,
      subject,
      text,
      html,
    });

    const log: EmailLog = {
      id: crypto.randomUUID(),
      type: kind,
      recipient,
      subject,
      status: "sent",
      sentAt: new Date().toISOString(),
    };
    return {
      ok: true,
      configured: true,
      log,
      message: `Email sent successfully to ${recipient}`,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown SMTP error";
    const log: EmailLog = {
      id: crypto.randomUUID(),
      type: kind,
      recipient,
      subject,
      status: "failed",
      error: errorMessage,
      sentAt: new Date().toISOString(),
    };
    return {
      ok: false,
      configured: true,
      log,
      message: `Failed to send email: ${errorMessage}`,
    };
  }
}
