import type { ChallengeDay, RoadmapState, WalletSource, ExpenseCategory } from "@/types/roadmap";

export const TOTAL_DAYS = 365;
export const CHALLENGE_TOTAL_INR = (TOTAL_DAYS * (TOTAL_DAYS + 1)) / 2; // 66,795 INR
export const DEFAULT_TARGET_GOAL_INR = 120000; // 1.2 Lakhs INR
export const DEFAULT_ROADMAP_YEAR = 2027;

export const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function createInitialDays(): ChallengeDay[] {
  return Array.from({ length: TOTAL_DAYS }, (_, idx) => {
    const day = idx + 1;
    return {
      day,
      amount: day,
      completed: false,
      completedAt: null,
    };
  });
}

export function getDateLabelForDay(year: number, day: number): string {
  const date = new Date(Date.UTC(year, 0, day));
  const month = MONTH_NAMES[date.getUTCMonth()];
  const dayOfMonth = date.getUTCDate();
  return `${dayOfMonth} ${month}`;
}

export function getMonthIndexForDay(year: number, day: number): number {
  const date = new Date(Date.UTC(year, 0, day));
  return date.getUTCMonth(); // 0..11
}

export function getTodayDayNumber(referenceDate = new Date()): number {
  const start = new Date(referenceDate.getFullYear(), 0, 1);
  const diff = referenceDate.getTime() - start.getTime();
  const day = Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  return Math.min(Math.max(day, 1), TOTAL_DAYS);
}

export type AllocationStrategy = "exact-or-greedy" | "smallest-first" | "largest-first";

export interface AllocationSuggestion {
  selectedDays: number[];
  coveredAmount: number;
  remainder: number;
}

export function suggestDaysForAmount(
  days: ChallengeDay[],
  amount: number,
  strategy: AllocationStrategy = "exact-or-greedy"
): AllocationSuggestion {
  const cleanAmount = Math.floor(amount);
  if (cleanAmount <= 0) {
    return { selectedDays: [], coveredAmount: 0, remainder: 0 };
  }

  const unpaid = days.filter((d) => !d.completed);
  if (unpaid.length === 0) {
    return { selectedDays: [], coveredAmount: 0, remainder: cleanAmount };
  }

  // Exact single-day match first if strategy is exact-or-greedy
  if (strategy === "exact-or-greedy") {
    const exactMatch = unpaid.find((d) => d.amount === cleanAmount);
    if (exactMatch) {
      return {
        selectedDays: [exactMatch.day],
        coveredAmount: exactMatch.amount,
        remainder: 0,
      };
    }
  }

  const sorted =
    strategy === "smallest-first"
      ? [...unpaid].sort((a, b) => a.amount - b.amount)
      : [...unpaid].sort((a, b) => b.amount - a.amount);

  const selectedDays: number[] = [];
  let remaining = cleanAmount;

  for (const d of sorted) {
    if (d.amount <= remaining) {
      selectedDays.push(d.day);
      remaining -= d.amount;
    }
    if (remaining === 0) break;
  }

  selectedDays.sort((a, b) => a - b);
  return {
    selectedDays,
    coveredAmount: cleanAmount - remaining,
    remainder: remaining,
  };
}

export interface MonthlySummary {
  month: string;
  monthIndex: number;
  challengeSaved: number;
  walletSaved: number;
  totalSaved: number;
  expenses: number;
  netSaved: number;
}

export interface AnalyticsSummary {
  challengeSaved: number;
  challengeCompletedDays: number;
  challengeRemaining: number;
  challengePercent: number;
  walletSaved: number;
  walletBySource: Record<WalletSource, number>;
  totalSaved: number;
  targetGoal: number;
  goalPercent: number;
  goalRemaining: number;
  totalExpenses: number;
  expensesByCategory: Record<ExpenseCategory, number>;
  netCashflow: number;
  monthly: MonthlySummary[];
  currentStreak: number;
  longestStreak: number;
  averagePerCompletedDay: number;
  projectedAnnualTotal: number;
}

export function computeAnalytics(state: RoadmapState): AnalyticsSummary {
  const completedDays = state.days.filter((d) => d.completed);
  const challengeSaved = completedDays.reduce((sum, d) => sum + d.amount, 0);
  const challengeCompletedDays = completedDays.length;
  const challengeRemaining = CHALLENGE_TOTAL_INR - challengeSaved;
  const challengePercent = Math.round((challengeSaved / CHALLENGE_TOTAL_INR) * 1000) / 10;

  const walletBySource: Record<WalletSource, number> = {
    SIP: 0,
    Cash: 0,
    "FD/RD": 0,
    Bonus: 0,
    Other: 0,
  };

  let walletSaved = 0;
  for (const item of state.walletSavings) {
    walletSaved += item.amount;
    walletBySource[item.source] = (walletBySource[item.source] || 0) + item.amount;
  }

  const totalSaved = challengeSaved + walletSaved;
  const targetGoal = state.targetGoal || DEFAULT_TARGET_GOAL_INR;
  const goalPercent = Math.min(100, Math.round((totalSaved / targetGoal) * 1000) / 10);
  const goalRemaining = Math.max(0, targetGoal - totalSaved);

  const expensesByCategory: Record<ExpenseCategory, number> = {
    "Food & Snacks": 0,
    Transport: 0,
    Shopping: 0,
    "Bills & Utilities": 0,
    Entertainment: 0,
    Health: 0,
    Other: 0,
  };

  let totalExpenses = 0;
  for (const exp of state.expenses) {
    totalExpenses += exp.amount;
    expensesByCategory[exp.category] = (expensesByCategory[exp.category] || 0) + exp.amount;
  }

  const monthly: MonthlySummary[] = MONTH_NAMES.map((month, idx) => ({
    month,
    monthIndex: idx,
    challengeSaved: 0,
    walletSaved: 0,
    totalSaved: 0,
    expenses: 0,
    netSaved: 0,
  }));

  for (const d of completedDays) {
    const mIdx = getMonthIndexForDay(state.year, d.day);
    monthly[mIdx].challengeSaved += d.amount;
  }

  for (const w of state.walletSavings) {
    const mIdx = new Date(w.date).getMonth();
    if (!Number.isNaN(mIdx) && monthly[mIdx]) {
      monthly[mIdx].walletSaved += w.amount;
    }
  }

  for (const exp of state.expenses) {
    const mIdx = new Date(exp.date).getMonth();
    if (!Number.isNaN(mIdx) && monthly[mIdx]) {
      monthly[mIdx].expenses += exp.amount;
    }
  }

  for (const m of monthly) {
    m.totalSaved = m.challengeSaved + m.walletSaved;
    m.netSaved = m.totalSaved - m.expenses;
  }

  // Consecutive completed challenge days streak
  let longestStreak = 0;
  let running = 0;
  let currentStreak = 0;
  for (const d of state.days) {
    if (d.completed) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }
  // Current streak from highest completed block
  for (let i = state.days.length - 1; i >= 0; i--) {
    if (state.days[i].completed) {
      currentStreak += 1;
    } else if (currentStreak > 0) {
      break;
    }
  }

  const averagePerCompletedDay =
    challengeCompletedDays > 0 ? Math.round(challengeSaved / challengeCompletedDays) : 0;

  const activeMonths = monthly.filter((m) => m.totalSaved > 0).length;
  const projectedAnnualTotal =
    activeMonths > 0 ? Math.round((totalSaved / activeMonths) * 12) : totalSaved;

  return {
    challengeSaved,
    challengeCompletedDays,
    challengeRemaining,
    challengePercent,
    walletSaved,
    walletBySource,
    totalSaved,
    targetGoal,
    goalPercent,
    goalRemaining,
    totalExpenses,
    expensesByCategory,
    netCashflow: totalSaved - totalExpenses,
    monthly,
    currentStreak,
    longestStreak,
    averagePerCompletedDay,
    projectedAnnualTotal,
  };
}
