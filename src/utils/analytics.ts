import {
  CATEGORY_COLORS,
  type CategorySlice,
  type DailyFlowPoint,
  formatINR,
  type MilestoneBadge,
  type SavingsGoal,
  type SmartAlert,
  type Transaction,
} from '../types/finance';
import {
  addDaysToLocalDate,
  diffCalendarDays,
  formatShortWeekday,
  getLastSevenDayStrings,
  getTodayString,
} from './dates';

export interface DashboardMetrics {
  totalIn: number;
  totalOut: number;
  balance: number;
  weekIn: number;
  weekOut: number;
  monthOut: number;
  goalSaved: number;
  goalRemaining: number;
  goalPercent: number;
  daysRemaining: number;
  dailyNeeded: number;
  budgetPercent: number;
  noSpendStreak: number;
  daysSinceLastEntry: number | null;
  categoryBreakdown: CategorySlice[];
  weeklyFlow: DailyFlowPoint[];
  alerts: SmartAlert[];
  milestones: MilestoneBadge[];
}

export function computeDashboardMetrics(
  transactions: Transaction[],
  goal: SavingsGoal,
): DashboardMetrics {
  const today = getTodayString();
  const currentMonthPrefix = today.slice(0, 7); // YYYY-MM
  const sevenDays = getLastSevenDayStrings();
  const sevenDaySet = new Set(sevenDays);

  let totalIn = 0;
  let totalOut = 0;
  let weekIn = 0;
  let weekOut = 0;
  let monthOut = 0;

  const expenseByCategory = new Map<string, number>();
  const flowMap = new Map<string, { income: number; expense: number }>();
  const expenseDates = new Set<string>();
  let latestEntryDate: string | null = null;

  for (const d of sevenDays) {
    flowMap.set(d, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    if (!latestEntryDate || tx.date > latestEntryDate) {
      latestEntryDate = tx.date;
    }

    if (tx.type === 'income') {
      totalIn += tx.amount;
      if (sevenDaySet.has(tx.date)) {
        weekIn += tx.amount;
        const point = flowMap.get(tx.date);
        if (point) point.income += tx.amount;
      }
    } else {
      totalOut += tx.amount;
      expenseByCategory.set(tx.category, (expenseByCategory.get(tx.category) ?? 0) + tx.amount);
      expenseDates.add(tx.date);

      if (sevenDaySet.has(tx.date)) {
        weekOut += tx.amount;
        const point = flowMap.get(tx.date);
        if (point) point.expense += tx.amount;
      }

      if (tx.date.startsWith(currentMonthPrefix)) {
        monthOut += tx.amount;
      }
    }
  }

  const balance = totalIn - totalOut;
  const goalSaved = Math.max(0, balance);
  const safeTarget = Math.max(0, goal.targetAmount);
  const goalRemaining = Math.max(0, safeTarget - goalSaved);
  const goalPercent = safeTarget > 0 ? Math.min(100, Math.round((goalSaved / safeTarget) * 100)) : 0;

  const daysRemaining = diffCalendarDays(today, goal.targetDate);
  const dailyNeeded =
    goalRemaining > 0 && daysRemaining > 0 ? Math.ceil(goalRemaining / daysRemaining) : 0;

  // Spending by category breakdown sorted largest first
  const categoryBreakdown: CategorySlice[] = Array.from(expenseByCategory.entries())
    .map(([name, value]) => ({
      name,
      value,
      percent: totalOut > 0 ? Math.round((value / totalOut) * 100) : 0,
      color: CATEGORY_COLORS[name] ?? '#94a3b8',
    }))
    .sort((a, b) => b.value - a.value);

  const weeklyFlow: DailyFlowPoint[] = sevenDays.map((d) => {
    const bucket = flowMap.get(d) ?? { income: 0, expense: 0 };
    return {
      date: d,
      label: formatShortWeekday(d),
      income: bucket.income,
      expense: bucket.expense,
    };
  });

  // Compute current no-spend streak ending today (only meaningful if there are any entries)
  let noSpendStreak = 0;
  if (transactions.length > 0) {
    for (let i = 0; i < 60; i++) {
      const checkDate = addDaysToLocalDate(today, -i);
      if (expenseDates.has(checkDate)) break;
      noSpendStreak++;
    }
  }

  const daysSinceLastEntry = latestEntryDate ? Math.max(0, diffCalendarDays(latestEntryDate, today)) : null;

  const budgetPercent =
    goal.monthlyBudget > 0 ? Math.round((monthOut / goal.monthlyBudget) * 100) : 0;

  // ---- Smart Alerts (Dynamic, Date-Aware & Category-Share Aware) ----
  const alerts: SmartAlert[] = [];

  // 1. Goal Daily Savings Target Alert (date-based)
  if (safeTarget > 0) {
    if (goalRemaining === 0) {
      alerts.push({
        id: 'goal-reached',
        kind: 'goal',
        tone: 'positive',
        title: 'Goal Achieved',
        message: `You have reached your ${formatINR(safeTarget)} goal for ${goal.title}!`,
      });
    } else if (daysRemaining < 0) {
      alerts.push({
        id: 'goal-overdue',
        kind: 'goal',
        tone: 'danger',
        title: 'Target Date Passed',
        message: `${goal.title} is still ${formatINR(goalRemaining)} short. Update your target date to reset your daily plan.`,
      });
    } else if (daysRemaining === 0) {
      alerts.push({
        id: 'goal-today',
        kind: 'goal',
        tone: 'warning',
        title: 'Target Date Is Today',
        message: `Save ${formatINR(goalRemaining)} today to reach your ${goal.title} goal on time.`,
      });
    } else {
      alerts.push({
        id: 'goal-daily',
        kind: 'goal',
        tone: dailyNeeded > 150 ? 'warning' : 'positive',
        title: 'Daily Savings Pace',
        message: `Save ${formatINR(dailyNeeded)} a day to reach your goal in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}.`,
      });
    }
  } else {
    alerts.push({
      id: 'goal-unset',
      kind: 'goal',
      tone: 'neutral',
      title: 'Set a Savings Goal',
      message: 'Choose a target amount and date in Goals to unlock your daily savings plan.',
    });
  }

  // 2. Top Spending Category Share Alert
  if (categoryBreakdown.length > 0 && totalOut > 0) {
    const top = categoryBreakdown[0];
    const verb =
      top.name === 'Food & Snacks' ||
      top.name === 'Books & Study' ||
      top.name === 'Subscriptions'
        ? 'are'
        : 'is';
    alerts.push({
      id: 'top-category',
      kind: 'category',
      tone: top.percent >= 40 ? 'warning' : 'neutral',
      title: 'Top Spending Category',
      message: `${top.name} ${verb} ${top.percent}% of your spending (${formatINR(top.value)} of ${formatINR(totalOut)}).`,
    });
  } else {
    alerts.push({
      id: 'top-category-empty',
      kind: 'category',
      tone: 'neutral',
      title: 'Category Breakdown Ready',
      message: 'Log your first expense to see which category takes the largest share of your pocket money.',
    });
  }

  // 3. Date-Based Activity / No-Spend Streak Alert
  if (daysSinceLastEntry !== null && daysSinceLastEntry >= 3) {
    alerts.push({
      id: 'inactive-period',
      kind: 'streak',
      tone: 'warning',
      title: 'Check-In Reminder',
      message: `No entries logged in the last ${daysSinceLastEntry} days. Record recent pocket money or snacks to stay accurate.`,
    });
  } else if (noSpendStreak >= 2) {
    alerts.push({
      id: 'no-spend-streak',
      kind: 'streak',
      tone: 'positive',
      title: 'No-Spend Streak',
      message: `Nice discipline — you are on a ${noSpendStreak}-day streak with zero expenses logged.`,
    });
  } else {
    alerts.push({
      id: 'week-summary',
      kind: 'streak',
      tone: weekOut > weekIn && weekOut > 0 ? 'warning' : 'neutral',
      title: 'Last 7 Days',
      message: `This week you received ${formatINR(weekIn)} and spent ${formatINR(weekOut)}.`,
    });
  }

  // 4. Optional Monthly Budget Guard Alert
  if (goal.monthlyBudget > 0) {
    if (monthOut > goal.monthlyBudget) {
      alerts.push({
        id: 'budget-over',
        kind: 'budget',
        tone: 'danger',
        title: 'Monthly Budget Exceeded',
        message: `You have spent ${formatINR(monthOut)} this month, ${formatINR(monthOut - goal.monthlyBudget)} over your ${formatINR(goal.monthlyBudget)} budget.`,
      });
    } else if (budgetPercent >= 75) {
      alerts.push({
        id: 'budget-warn',
        kind: 'budget',
        tone: 'warning',
        title: 'Budget Nearing Limit',
        message: `You have used ${budgetPercent}% of your ${formatINR(goal.monthlyBudget)} monthly budget. ${formatINR(goal.monthlyBudget - monthOut)} left.`,
      });
    } else {
      alerts.push({
        id: 'budget-ok',
        kind: 'budget',
        tone: 'positive',
        title: 'Budget On Track',
        message: `${formatINR(goal.monthlyBudget - monthOut)} remaining in your monthly budget (${budgetPercent}% used so far).`,
      });
    }
  }

  // ---- Bonus: Savings Milestones & Badges ----
  const milestones: MilestoneBadge[] = [
    {
      id: 'first-log',
      title: 'First Step',
      description: 'Log your first transaction',
      unlocked: transactions.length >= 1,
    },
    {
      id: 'quarter-goal',
      title: 'Momentum',
      description: 'Save 25% of your goal',
      unlocked: goalPercent >= 25,
    },
    {
      id: 'half-goal',
      title: 'Halfway There',
      description: 'Reach 50% of your target',
      unlocked: goalPercent >= 50,
    },
    {
      id: 'budget-keeper',
      title: 'Budget Keeper',
      description: 'Stay under monthly budget',
      unlocked: goal.monthlyBudget > 0 && monthOut > 0 && monthOut <= goal.monthlyBudget,
    },
    {
      id: 'goal-crusher',
      title: 'Goal Crusher',
      description: 'Hit 100% of your savings goal',
      unlocked: goalPercent >= 100 && safeTarget > 0,
    },
  ];

  return {
    totalIn,
    totalOut,
    balance,
    weekIn,
    weekOut,
    monthOut,
    goalSaved,
    goalRemaining,
    goalPercent,
    daysRemaining,
    dailyNeeded,
    budgetPercent,
    noSpendStreak,
    daysSinceLastEntry,
    categoryBreakdown,
    weeklyFlow,
    alerts,
    milestones,
  };
}
