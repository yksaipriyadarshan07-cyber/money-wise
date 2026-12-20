import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { type CategorySlice, type DailyFlowPoint, formatINR } from '../types/finance';

interface ChartsPanelProps {
  categoryBreakdown: CategorySlice[];
  weeklyFlow: DailyFlowPoint[];
  totalOut: number;
  weekIn: number;
  weekOut: number;
  onAddFirst: () => void;
}

export function ChartsPanel({
  categoryBreakdown,
  weeklyFlow,
  totalOut,
  weekIn,
  weekOut,
  onAddFirst,
}: ChartsPanelProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Spending by Category Donut Chart */}
      <section className="mw-panel mw-panel-interactive rounded-2xl p-5 sm:p-6 lg:col-span-5 flex flex-col">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Spending by Category</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Share of recorded expenses ({formatINR(totalOut)})
            </p>
          </div>
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center px-4">
            <p className="text-sm text-slate-300 font-medium">No expenses recorded yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[240px]">
              Add an expense to see how your pocket money splits across categories.
            </p>
            <button
              type="button"
              onClick={onAddFirst}
              className="mt-4 px-4 py-2 rounded-lg text-xs font-semibold bg-[#d4af37] text-slate-950 hover:bg-[#e5c152] transition-colors whitespace-nowrap shrink-0"
            >
              Log First Expense
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-5">
            <div className="relative h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={2.5}
                    stroke="rgba(7, 11, 18, 0.9)"
                    strokeWidth={2}
                  >
                    {categoryBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: unknown, name: unknown) => [formatINR(Number(val)), String(name)]}
                    contentStyle={{
                      backgroundColor: '#0c1320',
                      border: '1px solid rgba(255,255,255,0.14)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#f1f5f9',
                      boxShadow: '0 12px 30px rgba(0,0,0,0.6)',
                    }}
                    itemStyle={{ color: '#f1f5f9', fontFamily: 'JetBrains Mono, monospace' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] text-slate-400">Total Spent</span>
                <span className="font-mono text-lg font-semibold text-white tabular-nums">
                  {formatINR(totalOut)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-1 border-t border-white/[0.07]">
              {categoryBreakdown.slice(0, 5).map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-slate-200 truncate">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                      <span className="text-slate-400">{item.percent}%</span>
                      <span className="text-slate-100 font-medium">{formatINR(item.value)}</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Last 7 Days Income vs Expense Flow */}
      <section className="mw-panel mw-panel-interactive rounded-2xl p-5 sm:p-6 lg:col-span-7 flex flex-col">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">This Week Cash Flow</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Last 7 days including today
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-300">
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              In <span className="font-mono text-emerald-300 tabular-nums">{formatINR(weekIn)}</span>
            </span>
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
              Out <span className="font-mono text-amber-300 tabular-nums">{formatINR(weekOut)}</span>
            </span>
          </div>
        </div>

        <div className="flex-1 min-h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyFlow} margin={{ top: 10, right: 8, left: -12, bottom: 0 }} barGap={4}>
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
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                formatter={(val: unknown, name: unknown) => [
                  formatINR(Number(val)),
                  name === 'income' ? 'Money In' : 'Money Out',
                ]}
                contentStyle={{
                  backgroundColor: '#0c1320',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f1f5f9',
                  boxShadow: '0 12px 30px rgba(0,0,0,0.6)',
                }}
                labelStyle={{ color: '#cbd5e1', marginBottom: 4, fontWeight: 600 }}
                itemStyle={{ fontFamily: 'JetBrains Mono, monospace' }}
              />
              <Bar dataKey="income" name="income" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={26} />
              <Bar dataKey="expense" name="expense" fill="#f59e0b" radius={[5, 5, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
