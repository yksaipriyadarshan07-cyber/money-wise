import type { SavingsGoal, Transaction } from '../types/finance';
import { addDaysToLocalDate, getTodayString, isValidCalendarDate } from './dates';

export const SAMPLE_ID_PREFIX = 'sample-';

export function isSampleTransaction(tx: Transaction): boolean {
  return tx.id.startsWith(SAMPLE_ID_PREFIX);
}

const TRANSACTIONS_KEY = 'moneywise_transactions_v1';
const GOAL_KEY = 'moneywise_goal_v1';

export function createSampleGoal(): SavingsGoal {
  return {
    title: 'Headphones',
    targetAmount: 2000,
    targetDate: addDaysToLocalDate(getTodayString(), 20),
    monthlyBudget: 1200,
  };
}

export function createSampleTransactions(): Transaction[] {
  const today = getTodayString();
  const baseTime = Date.now();
  return [
    {
      id: 'sample-1',
      date: addDaysToLocalDate(today, -6),
      type: 'income',
      category: 'Pocket Money',
      amount: 1000,
      note: 'Monthly pocket money from parents',
      createdAt: baseTime - 6 * 86_400_000,
    },
    {
      id: 'sample-2',
      date: addDaysToLocalDate(today, -5),
      type: 'expense',
      category: 'Books & Study',
      amount: 130,
      note: 'Lab manual & graph notebook',
      createdAt: baseTime - 5 * 86_400_000,
    },
    {
      id: 'sample-3',
      date: addDaysToLocalDate(today, -4),
      type: 'expense',
      category: 'Food & Snacks',
      amount: 180,
      note: 'Canteen lunch & samosas with friends',
      createdAt: baseTime - 4 * 86_400_000,
    },
    {
      id: 'sample-4',
      date: addDaysToLocalDate(today, -3),
      type: 'income',
      category: 'Gift / Reward',
      amount: 300,
      note: 'Quiz competition prize money',
      createdAt: baseTime - 3 * 86_400_000,
    },
    {
      id: 'sample-5',
      date: addDaysToLocalDate(today, -2),
      type: 'expense',
      category: 'Travel',
      amount: 120,
      note: 'Metro card recharge for coaching',
      createdAt: baseTime - 2 * 86_400_000,
    },
    {
      id: 'sample-6',
      date: addDaysToLocalDate(today, -1),
      type: 'expense',
      category: 'Entertainment',
      amount: 80,
      note: 'Weekend arcade pass',
      createdAt: baseTime - 1 * 86_400_000,
    },
    {
      id: 'sample-7',
      date: today,
      type: 'income',
      category: 'Allowance',
      amount: 200,
      note: 'Helped uncle organize study desk',
      createdAt: baseTime - 3_600_000,
    },
    {
      id: 'sample-8',
      date: today,
      type: 'expense',
      category: 'Food & Snacks',
      amount: 90,
      note: 'Evening cold coffee & roll',
      createdAt: baseTime - 1_200_000,
    },
  ];
}

export function sortTransactionsNewestFirst(items: Transaction[]): Transaction[] {
  return [...items].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });
}

export function loadTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(TRANSACTIONS_KEY);
    if (!raw) {
      const sample = sortTransactionsNewestFirst(createSampleTransactions());
      saveTransactions(sample);
      return sample;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(
      (item): item is Transaction =>
        item &&
        typeof item.id === 'string' &&
        typeof item.date === 'string' &&
        isValidCalendarDate(item.date) &&
        (item.type === 'income' || item.type === 'expense') &&
        typeof item.category === 'string' &&
        typeof item.amount === 'number' &&
        Number.isFinite(item.amount) &&
        item.amount > 0,
    );
    return sortTransactionsNewestFirst(valid);
  } catch {
    return sortTransactionsNewestFirst(createSampleTransactions());
  }
}

export function saveTransactions(items: Transaction[]): void {
  try {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadGoal(): SavingsGoal {
  try {
    const raw = localStorage.getItem(GOAL_KEY);
    if (!raw) {
      const sample = createSampleGoal();
      saveGoal(sample);
      return sample;
    }
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.title === 'string' &&
      typeof parsed.targetAmount === 'number' &&
      Number.isFinite(parsed.targetAmount) &&
      typeof parsed.targetDate === 'string' &&
      isValidCalendarDate(parsed.targetDate)
    ) {
      return {
        title: parsed.title,
        targetAmount: parsed.targetAmount,
        targetDate: parsed.targetDate,
        monthlyBudget:
          typeof parsed.monthlyBudget === 'number' && Number.isFinite(parsed.monthlyBudget)
            ? parsed.monthlyBudget
            : 1200,
      };
    }
  } catch {
    // Fallback to sample goal
  }
  return createSampleGoal();
}

export function saveGoal(goal: SavingsGoal): void {
  try {
    localStorage.setItem(GOAL_KEY, JSON.stringify(goal));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
