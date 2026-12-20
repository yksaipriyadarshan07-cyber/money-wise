import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Database,
  Flame,
  Info,
  PieChart,
  Plus,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react';
import { CustomCursor } from './components/CustomCursor';
import { DashboardPanel } from './components/DashboardPanel';
import { GlassSpotlightTracker } from './components/GlassSpotlightTracker';
import { GoalsPanel } from './components/GoalsPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { InsightsPanel } from './components/InsightsPanel';
import { MoneyCoach } from './components/MoneyCoach';
import { MoneyWiseLogo } from './components/MoneyWiseLogo';
import { MoneyWiseScene, type ScenePage } from './components/MoneyWiseScene';
import { TransactionModal } from './components/TransactionModal';
import {
  formatINR,
  type SavingsGoal,
  type SmartAlert,
  type Transaction,
} from './types/finance';
import { computeDashboardMetrics } from './utils/analytics';
import { formatFullDate } from './utils/dates';
import {
  createSampleGoal,
  createSampleTransactions,
  isSampleTransaction,
  loadGoal,
  loadTransactions,
  saveGoal,
  saveTransactions,
  sortTransactionsNewestFirst,
} from './utils/storage';

type TabKey = ScenePage;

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

function getAlertStyles(tone: SmartAlert['tone']): {
  surface: string;
  iconColor: string;
  label: string;
} {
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

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [goal, setGoal] = useState<SavingsGoal>(() => loadGoal());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveGoal(goal);
  }, [goal]);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const metrics = useMemo(
    () => computeDashboardMetrics(transactions, goal),
    [transactions, goal],
  );

  const navigateTo = (tab: TabKey) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAddModal = () => {
    setEditingTx(null);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setModalOpen(true);
  };

  const handleSaveEntry = (
    entry: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string,
  ) => {
    if (existingId) {
      setTransactions((prev) =>
        sortTransactionsNewestFirst(
          prev.map((item) =>
            item.id === existingId ? { ...item, ...entry } : item,
          ),
        ),
      );
      showToast('Entry updated');
    } else {
      const created: Transaction = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: Date.now(),
        ...entry,
      };
      setTransactions((prev) => sortTransactionsNewestFirst([created, ...prev]));
      showToast(entry.type === 'income' ? 'Pocket money logged' : 'Expense logged');
    }
  };

  const handleDeleteEntry = (id: string) => {
    setTransactions((prev) => prev.filter((item) => item.id !== id));
    showToast('Entry deleted');
  };

  const handleSaveGoal = (nextGoal: SavingsGoal) => {
    setGoal(nextGoal);
    showToast('Goal locked in');
  };

  const sampleCount = useMemo(
    () => transactions.filter(isSampleTransaction).length,
    [transactions],
  );

  const handleLoadSampleData = () => {
    const freshSample = createSampleTransactions();
    setTransactions((prev) => {
      const userEntries = prev.filter((item) => !isSampleTransaction(item));
      return sortTransactionsNewestFirst([...userEntries, ...freshSample]);
    });
    if (transactions.length === 0 || goal.targetAmount <= 0) {
      setGoal(createSampleGoal());
    }
    showToast('Sample data loaded (8 entries)');
  };

  const handleClearSampleData = () => {
    const remaining = transactions.filter((item) => !isSampleTransaction(item));
    const removedCount = transactions.length - remaining.length;
    if (removedCount === 0) {
      showToast('No sample data to clear');
      return;
    }
    setTransactions(remaining);
    showToast(`Cleared ${removedCount} sample ${removedCount === 1 ? 'entry' : 'entries'}`);
  };

  const handleClearAll = () => {
    setTransactions([]);
    showToast('All entries cleared');
  };

  const navItems: { id: TabKey; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'history', label: 'History' },
    { id: 'goals', label: 'Goals' },
    { id: 'insights', label: 'Insights' },
  ];

  // Quick Gen-Z status line derived strictly from real balance & goal progress
  const vibeLine =
    metrics.goalRemaining === 0 && goal.targetAmount > 0
      ? `Main character energy — ${goal.title} funded`
      : metrics.balance < 0
        ? 'Balance dipped below zero — slow down spending'
        : metrics.goalPercent >= 50
          ? `Over halfway to ${goal.title} — keep it locked`
          : `Stacking up for ${goal.title} · zero logins, all yours`;

  return (
    <div className="relative min-h-screen text-slate-100">
      {/* Interactive Three.js 3D Moving Background with Page-Aware Lighting, Bloom & Shadows */}
      <MoneyWiseScene activePage={activeTab} />

      {/* Subtle readability gradient scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(circle at 50% 28%, rgba(6, 9, 17, 0.24) 0%, rgba(6, 9, 17, 0.62) 72%, rgba(6, 9, 17, 0.84) 100%)',
        }}
      />

      {/* Mouse-tracking glass spotlight sheen + custom magnetic cursor */}
      <GlassSpotlightTracker />
      <CustomCursor />

      {/* Foreground App Shell */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Top Bar Contract: [Logo wordmark] — [5 single-line nav links] — [1 primary action] */}
        <header className="sticky top-0 z-30 border-b border-white/[0.09] bg-[#060911]/90">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('overview');
              }}
              aria-label="MoneyWise home"
              className="whitespace-nowrap shrink-0"
            >
              <MoneyWiseLogo size={30} />
            </a>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 lg:gap-7">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 -bottom-[17px] h-[2px] rounded-full bg-gradient-to-r from-[#e4be52] to-[#10b981] transition-opacity duration-200 ${
                        active ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={openAddModal}
              className="mw-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Plus className="h-4 w-4" />
              Add Entry
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main id="top" className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-6 pb-24">
          {/* Mobile 5-Page Scrollable Tab Strip (stays inside workspace, keeps header slim) */}
          <div className="md:hidden flex items-center gap-1.5 p-1 rounded-xl bg-[#0a101d]/92 border border-white/[0.09] overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex-1 min-w-[74px] py-2.5 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'bg-[#e4be52]/18 text-amber-200 border border-[#e4be52]/32'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* PAGE 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6 mw-page-enter">
              <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 py-1">
                <div className="space-y-3 max-w-2xl">
                  <div className="space-y-1.5">
                    <p className="text-xs text-slate-400">{vibeLine}</p>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold tracking-tight text-white [text-wrap:balance] leading-[1.08]">
                      Your balance is{' '}
                      <span
                        className={`font-mono tabular-nums ${
                          metrics.balance < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {formatINR(metrics.balance)}
                      </span>
                    </h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={handleLoadSampleData}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-200 bg-emerald-500/14 border border-emerald-400/30 hover:bg-emerald-500/22 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                    >
                      <Database className="h-3.5 w-3.5" />
                      Load Sample Data
                    </button>
                    <button
                      type="button"
                      onClick={handleClearSampleData}
                      disabled={sampleCount === 0}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-200 bg-amber-500/12 border border-amber-400/30 hover:bg-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Clear Sample Data
                    </button>
                  </div>
                </div>

                {/* Clickable Goal Card */}
                <button
                  type="button"
                  onClick={() => navigateTo('goals')}
                  className="mw-panel mw-panel-interactive text-left rounded-2xl px-5 py-4 sm:min-w-[310px] shrink-0"
                >
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="text-slate-200 font-semibold inline-flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 text-[#e4be52]" />
                      {goal.title}
                    </span>
                    <span className="font-mono text-amber-300 tabular-nums font-semibold">
                      {metrics.goalPercent}%
                    </span>
                  </div>
                  <div className="mt-2.5 h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-[#e4be52] transition-all duration-300"
                      style={{ width: `${metrics.goalPercent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400 font-mono tabular-nums">
                    {formatINR(metrics.goalSaved)} of {formatINR(goal.targetAmount)} · due{' '}
                    {formatFullDate(goal.targetDate)}
                  </p>
                </button>
              </section>

              {/* 4-Column Full-Width KPI Strip */}
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="mw-panel mw-panel-interactive rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Money In</span>
                    <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                    {formatINR(metrics.totalIn)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400 tabular-nums">
                    This week: <span className="text-emerald-300 font-mono">{formatINR(metrics.weekIn)}</span>
                  </p>
                </div>

                <div className="mw-panel mw-panel-interactive rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Money Out</span>
                    <ArrowUpRight className="h-4 w-4 text-amber-300" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                    {formatINR(metrics.totalOut)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400 tabular-nums">
                    This week: <span className="text-amber-300 font-mono">{formatINR(metrics.weekOut)}</span>
                  </p>
                </div>

                <div className="mw-panel mw-panel-interactive rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Saved So Far</span>
                    <Wallet className="h-4 w-4 text-[#e4be52]" />
                  </div>
                  <p
                    className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
                      metrics.balance < 0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {formatINR(metrics.balance)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400 tabular-nums">
                    {transactions.length} saved {transactions.length === 1 ? 'entry' : 'entries'}
                  </p>
                </div>

                <div className="mw-panel mw-panel-interactive rounded-2xl p-5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Daily Goal Target</span>
                    <CalendarClock className="h-4 w-4 text-cyan-400" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold text-amber-300 tabular-nums">
                    {metrics.goalRemaining === 0
                      ? 'Reached'
                      : metrics.daysRemaining > 0
                        ? `${formatINR(metrics.dailyNeeded)}/day`
                        : 'Overdue'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400 tabular-nums">
                    {metrics.goalRemaining === 0
                      ? `${goal.title} funded`
                      : `${formatINR(metrics.goalRemaining)} left · ${
                          metrics.daysRemaining >= 0
                            ? `${metrics.daysRemaining}d left`
                            : 'reset date'
                        }`}
                  </p>
                </div>
              </section>

              {/* Smart Alerts Preview (F6) */}
              <section aria-label="Smart alerts" className="mw-panel rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">Smart Alerts</h2>
                    <p className="text-xs text-slate-400">Real-time check-ins calculated from your logs</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('insights')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    All insights <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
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
                          <p className="mt-1 text-sm text-slate-200 leading-relaxed">
                            {alert.message}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Quick Page Navigation Cards */}
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => navigateTo('dashboard')}
                  className="mw-panel mw-panel-interactive text-left rounded-2xl p-5 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-display text-base font-semibold text-white">Open Dashboard</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Category donut, 7-day bars &amp; net flow curve
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-cyan-400 shrink-0 mt-1" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('insights')}
                  className="mw-panel mw-panel-interactive text-left rounded-2xl p-5 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-display text-base font-semibold text-white">Cutback Simulator</p>
                    <p className="text-xs text-slate-400 mt-1">
                      14-day spend streak &amp; what-if savings math
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-emerald-400 shrink-0 mt-1" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('goals')}
                  className="mw-panel mw-panel-interactive text-left rounded-2xl p-5 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-display text-base font-semibold text-white">Edit Goal &amp; Badges</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Update target, monthly budget &amp; milestones
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-amber-300 shrink-0 mt-1" />
                </button>
              </section>

              {/* Recent History Preview */}
              <HistoryPanel
                transactions={transactions}
                onEdit={openEditModal}
                onDelete={handleDeleteEntry}
                onAddNew={openAddModal}
                compact
                onViewAll={() => navigateTo('history')}
              />
            </div>
          )}

          {/* PAGE 2: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <DashboardPanel
              goal={goal}
              metrics={metrics}
              transactionCount={transactions.length}
              onAddFirst={openAddModal}
            />
          )}

          {/* PAGE 3: HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-5 mw-page-enter">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400">Every rupee logged, newest first</p>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
                    Transaction History
                  </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLoadSampleData}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-200 bg-emerald-500/14 border border-emerald-400/30 hover:bg-emerald-500/22 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                  >
                    <Database className="h-3.5 w-3.5" />
                    Load Sample Data
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSampleData}
                    disabled={sampleCount === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-200 bg-amber-500/12 border border-amber-400/30 hover:bg-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Sample Data
                  </button>
                </div>
              </div>
              <HistoryPanel
                transactions={transactions}
                onEdit={openEditModal}
                onDelete={handleDeleteEntry}
                onAddNew={openAddModal}
              />
            </div>
          )}

          {/* PAGE 4: GOALS */}
          {activeTab === 'goals' && (
            <div className="space-y-5 mw-page-enter">
              <div>
                <p className="text-xs text-slate-400">Lock in what you&apos;re saving for</p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
                  Goals &amp; Milestones
                </h1>
              </div>
              <GoalsPanel
                goal={goal}
                goalSaved={metrics.goalSaved}
                goalRemaining={metrics.goalRemaining}
                goalPercent={metrics.goalPercent}
                daysRemaining={metrics.daysRemaining}
                dailyNeeded={metrics.dailyNeeded}
                monthOut={metrics.monthOut}
                budgetPercent={metrics.budgetPercent}
                milestones={metrics.milestones}
                onSaveGoal={handleSaveGoal}
                onResetSample={handleLoadSampleData}
                onClearSample={handleClearSampleData}
                onClearAll={handleClearAll}
                sampleCount={sampleCount}
              />
            </div>
          )}

          {/* PAGE 5: INSIGHTS */}
          {activeTab === 'insights' && (
            <InsightsPanel
              transactions={transactions}
              goal={goal}
              metrics={metrics}
              onGoToGoals={() => navigateTo('goals')}
            />
          )}
        </main>

        {/* Minimal Quiet Footer */}
        <footer className="border-t border-white/[0.06] bg-[#060911]/75 py-5 px-4 sm:px-6 lg:px-8 mt-6">
          <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>MoneyWise · Built for students · Zero logins, zero API keys</p>
            <p>All records stay private in your browser storage. Sample data is fictional.</p>
          </div>
        </footer>
      </div>

      {/* Zero-API-Key Offline Money Coach Chatbot */}
      <MoneyCoach transactions={transactions} goal={goal} metrics={metrics} />

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={modalOpen}
        editing={editingTx}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveEntry}
      />

      {/* Non-blocking Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 sm:right-6 z-50 mw-panel-solid rounded-xl px-4 py-3 text-sm font-medium text-emerald-200 border border-emerald-400/35 shadow-xl mw-page-enter"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
