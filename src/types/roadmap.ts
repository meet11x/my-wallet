export type WalletSource = "SIP" | "Cash" | "FD/RD" | "Bonus" | "Other";

export type ExpenseCategory =
  | "Food & Snacks"
  | "Transport"
  | "Shopping"
  | "Bills & Utilities"
  | "Entertainment"
  | "Health"
  | "Other";

export type PaymentMode = "UPI" | "Cash" | "Card" | "NetBanking";

export interface ChallengeDay {
  day: number; // 1 to 365
  amount: number; // 1 to 365 INR
  completed: boolean;
  completedAt: string | null;
  depositNote?: string;
}

export interface WalletSaving {
  id: string;
  amount: number;
  source: WalletSource;
  title: string;
  date: string; // YYYY-MM-DD
  bankMarked: boolean;
  note?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  amount: number;
  description: string;
  category: ExpenseCategory;
  paymentMode: PaymentMode;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface NotificationSettings {
  email: string;
  reminderEnabled: boolean;
  sendOnMilestone: boolean;
  targetGoal: number; // Default 120000 (1.2 Lakhs)
  year: number; // Default 2027
  lastReminderSentAt: string | null;
}

export interface EmailLog {
  id: string;
  type: "reminder" | "savings" | "milestone" | "test";
  recipient: string;
  subject: string;
  status: "sent" | "failed" | "preview";
  error?: string;
  sentAt: string;
}

export interface RoadmapState {
  year: number;
  targetGoal: number;
  days: ChallengeDay[];
  walletSavings: WalletSaving[];
  expenses: Expense[];
  settings: NotificationSettings;
  emailLogs: EmailLog[];
}
