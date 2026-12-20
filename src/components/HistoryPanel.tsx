import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_COLORS,
  formatINR,
  type Transaction,
} from '../types/finance';
import {
  addDaysToLocalDate,
  formatReadableDate,
  getTodayString,
} from '../utils/dates';

interface HistoryPanelProps {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onAddNew: () => void;
  compact?: boolean;
  onViewAll?: () => void;
}

type TypeFilter = 'all' | 'income' | 'expense';
type DatePreset = 'all' | 'week' | 'month' | 'custom';

export function HistoryPanel({
  transactions,
  onEdit,
  onDelete,
  onAddNew,
  compact = false,
  onViewAll,
}: HistoryPanelProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const applyPreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const today = getTodayString();
    if (preset === 'all') {
      setFromDate('');
      setToDate('');
    } else if (preset === 'week') {
      // "This week" = last 7 days including today and the 6 days before it
      setFromDate(addDaysToLocalDate(today, -6));
      setToDate(today);
    } else if (preset === 'month') {
      setFromDate(`${today.slice(0, 7)}-01`);
      setToDate(today);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (fromDate && tx.date < fromDate) return false;
      if (toDate && tx.date > toDate) return false;
      if (q) {
        const hay = `${tx.note} ${tx.category} ${tx.date} ${tx.amount}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, query, typeFilter, categoryFilter, fromDate, toDate]);

  const displayed = compact ? filtered.slice(0, 6) : filtered;
  const hasActiveFilters =
    query.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    fromDate !== '' ||
    toDate !== '';

  const filteredTotals = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') inc += tx.amount;
      else exp += tx.amount;
    }
    return { inc, exp };
  }, [filtered]);

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
  };

  const exportCsv = () => {
    const header = ['Date', 'Type', 'Category', 'Amount (INR)', 'Note'];
    const rows = filtered.map((tx) => [
      tx.date,
      tx.type === 'income' ? 'Money In' : 'Money Out',
      `"${tx.category.replace(/"/g, '""')}"`,
      tx.amount.toString(),
      `"${tx.note.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `moneywise-history-${getTodayString()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="mw-panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            {compact ? 'Recent History' : 'Saved History'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
            {hasActiveFilters ? ` matching filters` : ' · newest first · saved in browser'}
            {filtered.length > 0 && (
              <>
                {' · '}
                <span className="text-emerald-300 font-mono">+{formatINR(filteredTotals.inc)}</span>
                {' / '}
                <span className="text-amber-300 font-mono">-{formatINR(filteredTotals.exp)}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!compact && filtered.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}
          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
            >
              View all &amp; filter →
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="space-y-3 mb-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search box */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search note, category, or amount..."
              aria-label="Search transactions"
              className="mw-input w-full rounded-xl pl-9 pr-3 py-2 text-sm"
            />
          </div>

          {/* Category filter */}
          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="mw-input w-full rounded-xl px-3 py-2 text-sm"
            >
              <option value="all" className="bg-[#0d1420] text-slate-100">
                All categories
              </option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-[#0d1420] text-slate-100">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Type segmented filter */}
          <div className="md:col-span-3 flex items-center gap-1 p-1 rounded-xl bg-[#070b12]/80 border border-white/[0.08]">
            {(['all', 'income', 'expense'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === t
                    ? 'bg-white/[0.12] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t === 'all' ? 'All' : t === 'income' ? 'In' : 'Out'}
              </button>
            ))}
          </div>
        </div>

        {/* Date range controls */}
        {!compact && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070b12]/70 border border-white/[0.07]">
              {(
                [
                  { id: 'all', label: 'All time' },
                  { id: 'week', label: 'This week (7d)' },
                  { id: 'month', label: 'This month' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    datePreset === p.id
                      ? 'bg-amber-400/18 text-amber-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={fromDate}
                aria-label="From date"
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setDatePreset('custom');
                }}
                className="mw-input rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
              />
              <span className="text-xs text-slate-500">to</span>
              <input
                type="date"
                value={toDate}
                aria-label="To date"
                onChange={(e) => {
                  setToDate(e.target.value);
                  setDatePreset('custom');
                }}
                className="mw-input rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                Clear filters
              </button>
            )}
          </div>
        )}
        {!compact && fromDate && toDate && fromDate > toDate && (
          <p className="text-xs text-amber-300" role="alert">
            Start date is after end date — adjust the range to see matching records.
          </p>
        )}
      </div>

      {/* Empty States */}
      {displayed.length === 0 ? (
        <div className="py-12 px-4 text-center border-t border-white/[0.06]">
          <p className="text-sm font-medium text-slate-200">
            {transactions.length === 0 ? 'No records saved yet' : 'No entries match your filters'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {transactions.length === 0
              ? 'Log your first pocket money received or expense to get started.'
              : 'Try clearing your search or widening the selected date range.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.08] hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onAddNew}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#d4af37] text-slate-950 hover:bg-[#e5c152] transition-colors whitespace-nowrap shrink-0"
              >
                Add First Entry
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto border-t border-white/[0.07]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[11px] font-medium text-slate-400 border-b border-white/[0.07]">
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Note</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {displayed.map((tx) => {
                  const isConfirming = confirmDeleteId === tx.id;
                  const color = CATEGORY_COLORS[tx.category] ?? '#94a3b8';
                  return (
                    <tr
                      key={tx.id}
                      className="group hover:bg-white/[0.025] transition-colors"
                    >
                      <td className="py-3 pr-4 whitespace-nowrap font-mono text-xs text-slate-300 tabular-nums">
                        {formatReadableDate(tx.date)}
                        <span className="block text-[11px] text-slate-500">{tx.date}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-slate-200">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span className="font-medium">{tx.category}</span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {tx.type === 'income' ? 'Money In' : 'Money Out'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300 max-w-[260px] truncate">
                        {tx.note || <span className="text-slate-600">—</span>}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                          tx.type === 'income' ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatINR(tx.amount)}
                      </td>
                      <td className="py-3 pl-4 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(tx.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-500 text-white hover:bg-rose-400 transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded-md text-xs text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(tx)}
                              aria-label={`Edit ${tx.category} entry`}
                              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              aria-label={`Delete ${tx.category} entry`}
                              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/12 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Rows (touch-friendly >= 44px controls) */}
          <div className="md:hidden divide-y divide-white/[0.06] border-t border-white/[0.07]">
            {displayed.map((tx) => {
              const isConfirming = confirmDeleteId === tx.id;
              return (
                <div key={tx.id} className="py-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                          tx.type === 'income'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {tx.type === 'income' ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{tx.category}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {formatReadableDate(tx.date)} · {tx.date}
                        </p>
                        {tx.note && (
                          <p className="text-xs text-slate-300 mt-1 line-clamp-2">{tx.note}</p>
                        )}
                      </div>
                    </div>
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                        tx.type === 'income' ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pl-10">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-3 rounded-lg text-xs text-slate-300 bg-white/[0.06]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(tx.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[38px] px-3 rounded-lg text-xs font-medium bg-rose-500 text-white"
                        >
                          Confirm Delete
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs text-slate-300 bg-white/[0.05] hover:bg-white/[0.1]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(tx.id)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs text-rose-300 bg-rose-500/10 hover:bg-rose-500/18"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
