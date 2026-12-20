import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Flame,
  Info,
  PieChart,
  SlidersHorizontal,
  TrendingDown,
} from 'lucide-react';
import {
  formatINR,
  type SavingsGoal,
  type SmartAlert,
  type Transaction,
} from '../types/finance';
import type { DashboardMetrics } from '../utils/analytics';
import { addDaysToLocalDate, formatReadableDate, getTodayString } from '../utils/dates';

interface InsightsPanelProps {
  transactions: Transaction[];
  goal: SavingsGoal;
  metrics: DashboardMetrics;
  onGoToGoals: () => void;
}

function renderAlertIcon(alert: SmartAlert) {
  if (alert.kind === 'goal') return <CalendarClock className="h-4 w-4 shrink-0" />;
  if (alert.kind === 'category') return <PieChart className="h-4 w-4 shrink-0" />;
  if (alert.kind === 'streak') return <Flame className="h-4 w-4 shrink-0" />;
  if (alert.tone === 'positive') return <CheckCircle2 className="h-4 w-4 shrink-0" />;
  if (alert.tone === 'warning' || alert.tone === 'danger') {
    return <AlertTriangle className="h-4 w-4 shrink-0" />;
  }
  return <Info className="h-4 w-4 shrink-0" />;
}

function getAlertStyles(tone: SmartAlert['tone']) {
  switch (tone) {
    case 'positive':
      return {
        surface: 'bg-emerald-500/[0.08] border-emerald-400/28',
        iconColor: 'text-emerald-400',
        label: 'On track',
      };
    case 'warning':
      return {
        surface: 'bg-amber-500/[0.09] border-amber-400/28',
        iconColor: 'text-amber-300',
        label: 'Heads up',
      };
    case 'danger':
      return {
        surface: 'bg-rose-500/[0.09] border-rose-400/32',
        iconColor: 'text-rose-400',
        label: 'Needs attention',
      };
    default:
      return {
        surface: 'bg-white/[0.035] border-white/[0.09]',
        iconColor: 'text-slate-300',
        label: 'Insight',
      };
  }
}

export function InsightsPanel({
  transactions,
  goal,
  metrics,
  onGoToGoals,
}: InsightsPanelProps) {
  const [cutPercent, setCutPercent] = useState(25);

  const habitStats = useMemo(() => {
    const today = getTodayString();
    const expenseDayTotals = new Map<string, number>();
    let biggestExpense: Transaction | null = null;
    let weekendTotal = 0;
    let weekdayTotal = 0;

    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      expenseDayTotals.set(tx.date, (expenseDayTotals.get(tx.date) ?? 0) + tx.amount);
      if (!biggestExpense || tx.amount > biggestExpense.amount) {
        biggestExpense = tx;
      }
      const [y, m, d] = tx.date.split('-').map(Number);
      const dayOfWeek = new Date(y, m - 1, d).getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) weekendTotal += tx.amount;
      else weekdayTotal += tx.amount;
    }

    // Build 14-day spend vs no-spend heatmap strip
    const fourteenDays = Array.from({ length: 14 }, (_, idx) => {
      const dateStr = addDaysToLocalDate(today, idx - 13);
      const spent = expenseDayTotals.get(dateStr) ?? 0;
      return {
        date: dateStr,
        dayNum: Number(dateStr.slice(8, 10)),
        spent,
        isToday: dateStr === today,
      };
    });

    const activeDaysCount = Math.max(1, expenseDayTotals.size);
    const avgActiveSpend = metrics.totalOut / activeDaysCount;
    const avgWeeklyDaily = metrics.weekOut / 7;

    return {
      fourteenDays,
      biggestExpense,
      weekendTotal,
      weekdayTotal,
      avgActiveSpend,
      avgWeeklyDaily,
    };
  }, [transactions, metrics.totalOut, metrics.weekOut]);

  const topCat = metrics.categoryBreakdown[0];
  const monthlyCutSaving = topCat ? Math.round((topCat.value * cutPercent) / 100) : 0;
  const newRemaining = Math.max(0, metrics.goalRemaining - monthlyCutSaving);
  const newDailyNeeded =
    metrics.daysRemaining > 0 && newRemaining > 0
      ? Math.ceil(newRemaining / metrics.daysRemaining)
      : 0;

  return (
    <div className="space-y-6 mw-page-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400">Live signals from your pocket money habits</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
            Insights &amp; Smart Alerts
          </h1>
        </div>
        <button
          type="button"
          onClick={onGoToGoals}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-100 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] transition-colors whitespace-nowrap shrink-0"
        >
          Adjust Goal →
        </button>
      </div>

      {/* All Smart Alerts Grid */}
      <section className="mw-panel rounded-2xl p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-white mb-4">Active Smart Alerts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {metrics.alerts.map((alert) => {
            const style = getAlertStyles(alert.tone);
            return (
              <div
                key={alert.id}
                className={`rounded-xl border p-4 flex items-start gap-3 ${style.surface}`}
              >
                <div className={`mt-0.5 ${style.iconColor}`}>{renderAlertIcon(alert)}</div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-white">{alert.title}</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className={style.iconColor}>{style.label}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-200 leading-relaxed">{alert.message}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two-Column Habit Signals + Cutback Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Category Cutback What-If Simulator */}
        <section className="mw-panel mw-panel-interactive rounded-2xl p-5 sm:p-6 lg:col-span-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Smart Cutback Simulator
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {topCat
                  ? `See what happens if you trim ${topCat.name} spending.`
                  : 'Add an expense to simulate category savings.'}
              </p>
            </div>
            <SlidersHorizontal className="h-5 w-5 text-[#e4be52] shrink-0" />
          </div>

          {topCat ? (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">
                    Trim <span className="font-semibold text-white">{topCat.name}</span> by
                  </span>
                  <span className="font-mono text-sm font-semibold text-amber-300 tabular-nums">
                    {cutPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={75}
                  step={5}
                  value={cutPercent}
                  onChange={(e) => setCutPercent(Number(e.target.value))}
                  aria-label="Trim top spending category percentage"
                  className="mw-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                  <span>5%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/[0.08]">
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5">
                  <p className="text-[11px] text-slate-400">Extra Saved</p>
                  <p className="font-mono text-xl font-semibold text-emerald-400 tabular-nums mt-1">
                    {formatINR(monthlyCutSaving)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5">
                  <p className="text-[11px] text-slate-400">New Goal Gap</p>
                  <p className="font-mono text-xl font-semibold text-white tabular-nums mt-1">
                    {formatINR(newRemaining)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5">
                  <p className="text-[11px] text-slate-400">New Daily Pace</p>
                  <p className="font-mono text-xl font-semibold text-amber-300 tabular-nums mt-1">
                    {newRemaining === 0
                      ? 'Done'
                      : metrics.daysRemaining > 0
                        ? `${formatINR(newDailyNeeded)}/d`
                        : '—'}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 py-6 text-center">
              Log your first expense to unlock interactive cutback math.
            </p>
          )}
        </section>

        {/* Spending Vibe Metrics */}
        <section className="mw-panel mw-panel-interactive rounded-2xl p-5 sm:p-6 lg:col-span-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Spending Snapshot</h2>
              <p className="text-xs text-slate-400 mt-0.5">Quick breakdown of your habits</p>
            </div>
            <TrendingDown className="h-5 w-5 text-emerald-400 shrink-0" />
          </div>

          <div className="divide-y divide-white/[0.07] text-sm">
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-slate-400">Avg. spend (last 7 days)</span>
              <span className="font-mono text-white font-medium tabular-nums">
                {formatINR(Math.round(habitStats.avgWeeklyDaily))}/day
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-slate-400">Biggest single spend</span>
              <span className="font-mono text-amber-300 font-medium tabular-nums">
                {habitStats.biggestExpense
                  ? `${formatINR(habitStats.biggestExpense.amount)} (${habitStats.biggestExpense.category})`
                  : '—'}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-slate-400">Weekday vs Weekend</span>
              <span className="font-mono text-slate-200 font-medium tabular-nums">
                {formatINR(habitStats.weekdayTotal)} / {formatINR(habitStats.weekendTotal)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-slate-400">Current no-spend streak</span>
              <span className="font-mono text-emerald-400 font-medium tabular-nums">
                {metrics.noSpendStreak} {metrics.noSpendStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* 14-Day No-Spend Streak Calendar Strip */}
      <section className="mw-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">14-Day Spend Rhythm</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Emerald days = zero expenses logged (no-spend era)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/40 border border-emerald-400/50" />
              No spend
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500/35 border border-amber-400/50" />
              Spent
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 lg:grid-cols-14 gap-2">
          {habitStats.fourteenDays.map((day) => {
            const hasSpend = day.spent > 0;
            return (
              <div
                key={day.date}
                title={`${formatReadableDate(day.date)} (${day.date}): ${
                  hasSpend ? formatINR(day.spent) : 'No spend'
                }`}
                className={`rounded-xl p-2 text-center border transition-transform hover:-translate-y-0.5 ${
                  hasSpend
                    ? 'bg-amber-500/18 border-amber-400/35 text-amber-200'
                    : 'bg-emerald-500/16 border-emerald-400/35 text-emerald-200'
                } ${day.isToday ? 'ring-1 ring-[#e4be52]' : ''}`}
              >
                <p className="font-mono text-xs font-semibold tabular-nums">{day.dayNum}</p>
                <p className="text-[10px] opacity-85 truncate font-mono mt-0.5">
                  {hasSpend ? `₹${Math.round(day.spent)}` : '₹0'}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
