import { type FormEvent, useEffect, useState } from 'react';
import { Award, Check, RefreshCw, Target, Trash2 } from 'lucide-react';
import { formatINR, type MilestoneBadge, type SavingsGoal } from '../types/finance';
import { formatFullDate, isValidCalendarDate } from '../utils/dates';

interface GoalsPanelProps {
  goal: SavingsGoal;
  goalSaved: number;
  goalRemaining: number;
  goalPercent: number;
  daysRemaining: number;
  dailyNeeded: number;
  monthOut: number;
  budgetPercent: number;
  milestones: MilestoneBadge[];
  onSaveGoal: (next: SavingsGoal) => void;
  onResetSample: () => void;
  onClearSample: () => void;
  onClearAll: () => void;
  sampleCount: number;
}

interface GoalErrors {
  title?: string;
  targetAmount?: string;
  targetDate?: string;
  monthlyBudget?: string;
}

export function GoalsPanel({
  goal,
  goalSaved,
  goalRemaining,
  goalPercent,
  daysRemaining,
  dailyNeeded,
  monthOut,
  budgetPercent,
  milestones,
  onSaveGoal,
  onResetSample,
  onClearSample,
  onClearAll,
  sampleCount,
}: GoalsPanelProps) {
  const [title, setTitle] = useState(goal.title);
  const [targetAmount, setTargetAmount] = useState(String(goal.targetAmount));
  const [targetDate, setTargetDate] = useState(goal.targetDate);
  const [monthlyBudget, setMonthlyBudget] = useState(String(goal.monthlyBudget || ''));
  const [errors, setErrors] = useState<GoalErrors>({});
  const [savedToast, setSavedToast] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setTitle(goal.title);
    setTargetAmount(String(goal.targetAmount));
    setTargetDate(goal.targetDate);
    setMonthlyBudget(goal.monthlyBudget > 0 ? String(goal.monthlyBudget) : '');
  }, [goal]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: GoalErrors = {};

    if (!title.trim()) {
      nextErrors.title = 'Give your savings goal a name.';
    } else if (title.trim().length > 48) {
      nextErrors.title = 'Keep the goal title under 48 characters.';
    }

    const amt = Number(targetAmount.trim());
    if (!targetAmount.trim() || !Number.isFinite(amt) || amt <= 0) {
      nextErrors.targetAmount = 'Enter a target amount greater than ₹0.';
    } else if (amt > 10_000_000) {
      nextErrors.targetAmount = 'Target amount is too large.';
    }

    if (!targetDate.trim() || !isValidCalendarDate(targetDate.trim())) {
      nextErrors.targetDate = 'Choose a valid target calendar date.';
    }

    const bTrim = monthlyBudget.trim();
    const bVal = bTrim === '' ? 0 : Number(bTrim);
    if (bTrim !== '' && (!Number.isFinite(bVal) || bVal < 0)) {
      nextErrors.monthlyBudget = 'Monthly budget cannot be negative.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSaveGoal({
      title: title.trim(),
      targetAmount: Math.round(amt * 100) / 100,
      targetDate: targetDate.trim(),
      monthlyBudget: Math.round(bVal * 100) / 100,
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2400);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Goal Form */}
        <section className="mw-panel rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Savings Goal &amp; Budget</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Set what you are saving for and your target date. Daily pace updates automatically.
              </p>
            </div>
            <Target className="h-5 w-5 text-[#d4af37] shrink-0" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="goal-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                Goal Name <span className="text-rose-400">*</span>
              </label>
              <input
                id="goal-title"
                type="text"
                maxLength={48}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
                }}
                placeholder="e.g. Headphones, New Bicycle, Trip Fund"
                className="mw-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-rose-400" role="alert">
                  {errors.title}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="goal-amount" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Amount (₹) <span className="text-rose-400">*</span>
                </label>
                <input
                  id="goal-amount"
                  type="number"
                  step="any"
                  min="1"
                  value={targetAmount}
                  onChange={(e) => {
                    setTargetAmount(e.target.value);
                    if (errors.targetAmount) setErrors((p) => ({ ...p, targetAmount: undefined }));
                  }}
                  className="mw-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                {errors.targetAmount && (
                  <p className="mt-1 text-xs text-rose-400" role="alert">
                    {errors.targetAmount}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="goal-date" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Date <span className="text-rose-400">*</span>
                </label>
                <input
                  id="goal-date"
                  type="date"
                  value={targetDate}
                  onChange={(e) => {
                    setTargetDate(e.target.value);
                    if (errors.targetDate) setErrors((p) => ({ ...p, targetDate: undefined }));
                  }}
                  className="mw-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                {errors.targetDate && (
                  <p className="mt-1 text-xs text-rose-400" role="alert">
                    {errors.targetDate}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="goal-budget" className="block text-xs font-medium text-slate-300 mb-1.5">
                Monthly Spending Budget (₹) <span className="text-slate-500 font-normal">(optional bonus)</span>
              </label>
              <input
                id="goal-budget"
                type="number"
                step="any"
                min="0"
                value={monthlyBudget}
                onChange={(e) => {
                  setMonthlyBudget(e.target.value);
                  if (errors.monthlyBudget) setErrors((p) => ({ ...p, monthlyBudget: undefined }));
                }}
                placeholder="e.g. 1200"
                className="mw-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums"
              />
              {errors.monthlyBudget && (
                <p className="mt-1 text-xs text-rose-400" role="alert">
                  {errors.monthlyBudget}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
              >
                {savedToast ? <Check className="h-4 w-4" /> : null}
                {savedToast ? 'Goal Saved' : 'Update Goal'}
              </button>
              <span className="text-xs text-slate-500">
                Stored locally in this browser. No login needed.
              </span>
            </div>
          </form>
        </section>

        {/* Live Projection Summary */}
        <section className="mw-panel rounded-2xl p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-400">Active Target</p>
              <h3 className="font-display text-2xl font-semibold text-white mt-0.5">{goal.title}</h3>
              <p className="text-xs text-slate-400 mt-1">
                Due {formatFullDate(goal.targetDate)}
                {' · '}
                {daysRemaining > 0
                  ? `${daysRemaining} days left`
                  : daysRemaining === 0
                    ? 'Due today'
                    : `${Math.abs(daysRemaining)} days past target`}
              </p>
            </div>

            <div>
              <div className="flex items-end justify-between text-xs mb-2">
                <span className="text-slate-300">
                  Saved <span className="font-mono text-emerald-300 font-medium tabular-nums">{formatINR(goalSaved)}</span>
                </span>
                <span className="font-mono text-slate-300 tabular-nums">
                  {goalPercent}% of {formatINR(goal.targetAmount)}
                </span>
              </div>
              <div className="h-3 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-[#d4af37] transition-all duration-300"
                  style={{ width: `${goalPercent}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/[0.07]">
              <div>
                <p className="text-xs text-slate-400">Still Needed</p>
                <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                  {formatINR(goalRemaining)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Save Per Day</p>
                <p className="font-mono text-lg font-semibold text-amber-300 tabular-nums mt-0.5">
                  {goalRemaining === 0 ? 'Done' : daysRemaining > 0 ? `${formatINR(dailyNeeded)}/day` : 'Update date'}
                </p>
              </div>
            </div>

            {goal.monthlyBudget > 0 && (
              <div className="pt-3 border-t border-white/[0.07]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-300">Monthly Spending Budget</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {formatINR(monthOut)} / {formatINR(goal.monthlyBudget)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      budgetPercent > 100
                        ? 'bg-rose-500'
                        : budgetPercent >= 75
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, budgetPercent)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
            <p className="text-xs text-slate-400">
              Sample Data Controls · {sampleCount > 0 ? `${sampleCount} sample entries loaded` : 'No sample entries loaded'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onResetSample}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-emerald-200 bg-emerald-500/12 border border-emerald-400/25 hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Load Sample Data
              </button>

              <button
                type="button"
                onClick={onClearSample}
                disabled={sampleCount === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-amber-200 bg-amber-500/10 border border-amber-400/25 hover:bg-amber-500/18 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Sample Data
              </button>

              {confirmClear ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-medium bg-rose-500 text-white hover:bg-rose-400 transition-colors"
                  >
                    Confirm Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2 rounded-lg text-xs text-slate-300 bg-white/[0.06]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/18 transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All Entries
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Savings Milestones (Bonus) */}
      <section className="mw-panel rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Savings Milestones</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Earned automatically from your logged history and goal progress
            </p>
          </div>
          <Award className="h-5 w-5 text-[#d4af37]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl p-4 border transition-colors ${
                m.unlocked
                  ? 'bg-emerald-500/[0.09] border-emerald-400/35'
                  : 'bg-white/[0.02] border-white/[0.07] opacity-65'
              }`}
            >
              <p className={`text-sm font-semibold ${m.unlocked ? 'text-emerald-200' : 'text-slate-300'}`}>
                {m.title}
              </p>
              <p className="text-xs text-slate-400 mt-1">{m.description}</p>
              <p className={`text-[11px] font-medium mt-2.5 ${m.unlocked ? 'text-emerald-400' : 'text-slate-500'}`}>
                {m.unlocked ? 'Unlocked' : 'In progress'}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
