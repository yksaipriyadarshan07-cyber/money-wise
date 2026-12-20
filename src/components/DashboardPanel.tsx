import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownLeft, ArrowUpRight, CalendarClock, Wallet } from 'lucide-react';
import { formatINR, type SavingsGoal } from '../types/finance';
import type { DashboardMetrics } from '../utils/analytics';
import { ChartsPanel } from './ChartsPanel';

interface DashboardPanelProps {
  goal: SavingsGoal;
  metrics: DashboardMetrics;
  transactionCount: number;
  onAddFirst: () => void;
}

export function DashboardPanel({
  goal,
  metrics,
  transactionCount,
  onAddFirst,
}: DashboardPanelProps) {
  // Compute running 7-day net flow trend for area chart
  let runningNet = 0;
  const netTrend = metrics.weeklyFlow.map((pt) => {
    runningNet += pt.income - pt.expense;
    return {
      label: pt.label,
      net: runningNet,
      income: pt.income,
      expense: pt.expense,
    };
  });

  const saveRate =
    metrics.totalIn > 0
      ? Math.max(0, Math.round(((metrics.totalIn - metrics.totalOut) / metrics.totalIn) * 100))
      : 0;

  return (
    <div className="space-y-6 mw-page-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400">Your money vibe in full detail</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
            Dashboard &amp; Analytics
          </h1>
        </div>
        <div className="text-xs text-slate-400 font-mono tabular-nums">
          Savings rate:{' '}
          <span className="text-emerald-300 font-semibold">{saveRate}%</span> of money received
        </div>
      </div>

      {/* 4 KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="mw-panel mw-panel-interactive rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Money Received</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatINR(metrics.totalIn)}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Last 7d: <span className="text-emerald-300 font-mono">{formatINR(metrics.weekIn)}</span>
          </p>
        </div>

        <div className="mw-panel mw-panel-interactive rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Money Spent</span>
            <ArrowUpRight className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatINR(metrics.totalOut)}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Last 7d: <span className="text-amber-300 font-mono">{formatINR(metrics.weekOut)}</span>
          </p>
        </div>

        <div className="mw-panel mw-panel-interactive rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Current Balance</span>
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
            {transactionCount} total {transactionCount === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="mw-panel mw-panel-interactive rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Goal Pace</span>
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
            {metrics.goalPercent}% of {goal.title}
          </p>
        </div>
      </section>

      {/* Primary Charts */}
      <ChartsPanel
        categoryBreakdown={metrics.categoryBreakdown}
        weeklyFlow={metrics.weeklyFlow}
        totalOut={metrics.totalOut}
        weekIn={metrics.weekIn}
        weekOut={metrics.weekOut}
        onAddFirst={onAddFirst}
      />

      {/* 7-Day Net Savings Momentum Area Chart */}
      <section className="mw-panel mw-panel-interactive rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">7-Day Net Flow Curve</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Cumulative pocket flow across the last 7 days (money in minus money out)
            </p>
          </div>
          <span
            className={`font-mono text-sm font-semibold tabular-nums ${
              runningNet >= 0 ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            Net {runningNet >= 0 ? '+' : ''}
            {formatINR(runningNet)}
          </span>
        </div>

        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={netTrend} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="mwNetGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                tickFormatter={(v) => `₹${v}`}
              />
              <Tooltip
                formatter={(val: unknown) => [formatINR(Number(val)), 'Cumulative Net']}
                contentStyle={{
                  backgroundColor: '#0c1320',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f1f5f9',
                  boxShadow: '0 12px 30px rgba(0,0,0,0.6)',
                }}
                itemStyle={{ fontFamily: 'JetBrains Mono, monospace', color: '#34d399' }}
              />
              <Area
                type="monotone"
                dataKey="net"
                stroke="#34d399"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#mwNetGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
