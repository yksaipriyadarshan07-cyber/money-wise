export type TransactionType = 'income' | 'expense';

export const INCOME_CATEGORIES = [
  'Pocket Money',
  'Allowance',
  'Gift / Reward',
  'Part-time Work',
  'Scholarship',
  'Other Income',
] as const;

export const EXPENSE_CATEGORIES = [
  'Food & Snacks',
  'Travel',
  'Books & Study',
  'Entertainment',
  'Stationery',
  'Subscriptions',
  'Other Expense',
] as const;

export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type Category = (typeof ALL_CATEGORIES)[number];

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD (local calendar date)
  type: TransactionType;
  category: Category;
  amount: number; // positive integer/decimal in ₹
  note: string;
  createdAt: number;
}

export interface SavingsGoal {
  title: string;
  targetAmount: number;
  targetDate: string; // YYYY-MM-DD
  monthlyBudget: number;
}

export interface SmartAlert {
  id: string;
  title: string;
  message: string;
  tone: 'positive' | 'warning' | 'danger' | 'neutral';
  kind: 'goal' | 'category' | 'streak' | 'budget';
}

export interface CategorySlice {
  name: string;
  value: number;
  percent: number;
  color: string;
}

export interface DailyFlowPoint {
  date: string;
  label: string;
  income: number;
  expense: number;
}

export interface MilestoneBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export const CATEGORY_COLORS: Record<string, string> = {
  'Food & Snacks': '#f59e0b',
  Travel: '#38bdf8',
  'Books & Study': '#10b981',
  Entertainment: '#a78bfa',
  Stationery: '#fb7185',
  Subscriptions: '#2dd4bf',
  'Other Expense': '#94a3b8',
  'Pocket Money': '#10b981',
  Allowance: '#34d399',
  'Gift / Reward': '#f5cb5c',
  'Part-time Work': '#38bdf8',
  Scholarship: '#818cf8',
  'Other Income': '#94a3b8',
};

export function formatINR(value: number): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
  }).format(abs);
  return `${value < 0 ? '-' : ''}₹${formatted}`;
}
