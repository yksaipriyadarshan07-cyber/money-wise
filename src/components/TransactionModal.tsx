import { type FormEvent, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import {
  type Category,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Transaction,
  type TransactionType,
} from '../types/finance';
import { diffCalendarDays, getTodayString, isValidCalendarDate } from '../utils/dates';

interface TransactionModalProps {
  open: boolean;
  editing: Transaction | null;
  onClose: () => void;
  onSave: (entry: Omit<Transaction, 'id' | 'createdAt'>, existingId?: string) => void;
}

interface FieldErrors {
  date?: string;
  category?: string;
  amount?: string;
  note?: string;
}

export function TransactionModal({ open, editing, onClose, onSave }: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [date, setDate] = useState<string>(getTodayString());
  const [category, setCategory] = useState<Category>(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setType(editing.type);
      setDate(editing.date);
      setCategory(editing.category);
      setAmount(String(editing.amount));
      setNote(editing.note);
    } else {
      setType('expense');
      setDate(getTodayString());
      setCategory(EXPENSE_CATEGORIES[0]);
      setAmount('');
      setNote('');
    }
    setErrors({});
  }, [open, editing]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const availableCategories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const list = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!(list as readonly string[]).includes(category)) {
      setCategory(list[0]);
    }
    setErrors((prev) => ({ ...prev, category: undefined }));
  };

  const validate = (): boolean => {
    const nextErrors: FieldErrors = {};

    const trimmedDate = date.trim();
    if (!trimmedDate) {
      nextErrors.date = 'Please choose a valid date.';
    } else if (!isValidCalendarDate(trimmedDate)) {
      nextErrors.date = 'That calendar date does not exist.';
    } else {
      const year = Number(trimmedDate.slice(0, 4));
      if (year < 2000 || year > 2100) {
        nextErrors.date = 'Please enter a year between 2000 and 2100.';
      } else if (diffCalendarDays(getTodayString(), trimmedDate) > 366) {
        nextErrors.date = 'That date is too far in the future.';
      }
    }

    if (!category || !(availableCategories as readonly string[]).includes(category)) {
      nextErrors.category = 'Please select a valid category.';
    }

    const trimmedAmount = amount.trim();
    const numeric = Number(trimmedAmount);
    if (!trimmedAmount) {
      nextErrors.amount = 'Enter an amount in rupees (₹).';
    } else if (!Number.isFinite(numeric) || Number.isNaN(numeric)) {
      nextErrors.amount = 'Amount must be a valid number.';
    } else if (numeric <= 0) {
      nextErrors.amount = 'Amount must be greater than ₹0.';
    } else if (numeric > 10_000_000) {
      nextErrors.amount = 'Amount seems too large (max ₹1,00,00,000).';
    }

    if (note.trim().length > 100) {
      nextErrors.note = 'Keep the note under 100 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const cleanAmount = Math.round(Number(amount.trim()) * 100) / 100;
    onSave(
      {
        date: date.trim(),
        type,
        category,
        amount: cleanAmount,
        note: note.trim(),
      },
      editing?.id,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#03050a]/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mw-panel-solid w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.08]">
          <div>
            <h2 id="tx-modal-title" className="font-display text-xl font-semibold text-white">
              {editing ? 'Edit Entry' : 'Add Entry'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {editing ? 'Changes recalculate totals, charts, and alerts immediately.' : 'Log pocket money received or an expense spent.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          {/* Money In / Out segmented toggle */}
          <div>
            <span className="block text-xs font-medium text-slate-300 mb-2">Money In / Out</span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#070b12]/80 border border-white/[0.08]">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  type === 'expense'
                    ? 'bg-rose-500/18 text-rose-200 border border-rose-500/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <ArrowUpRight className="h-4 w-4" />
                Money Out
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  type === 'income'
                    ? 'bg-emerald-500/18 text-emerald-200 border border-emerald-500/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <ArrowDownLeft className="h-4 w-4" />
                Money In
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-amount" className="block text-xs font-medium text-slate-300 mb-1.5">
                Amount (₹) <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-amber-300/90">
                  ₹
                </span>
                <input
                  id="tx-amount"
                  type="number"
                  step="any"
                  min="0"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (errors.amount) setErrors((p) => ({ ...p, amount: undefined }));
                  }}
                  placeholder="150"
                  className="mw-input w-full rounded-xl pl-8 pr-3.5 py-2.5 text-sm font-mono tabular-nums"
                  aria-invalid={Boolean(errors.amount)}
                />
              </div>
              {errors.amount && (
                <p className="mt-1.5 text-xs text-rose-400" role="alert">
                  {errors.amount}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-xs font-medium text-slate-300 mb-1.5">
                Date <span className="text-rose-400">*</span>
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                min="2000-01-01"
                max="2100-12-31"
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((p) => ({ ...p, date: undefined }));
                }}
                className="mw-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums"
                aria-invalid={Boolean(errors.date)}
              />
              {errors.date && (
                <p className="mt-1.5 text-xs text-rose-400" role="alert">
                  {errors.date}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="tx-category" className="block text-xs font-medium text-slate-300 mb-1.5">
              Category <span className="text-rose-400">*</span>
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as Category);
                if (errors.category) setErrors((p) => ({ ...p, category: undefined }));
              }}
              className="mw-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat} className="bg-[#0d1420] text-slate-100">
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.category}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="tx-note" className="block text-xs font-medium text-slate-300">
                Note <span className="text-slate-500 font-normal">(optional)</span>
              </label>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                {note.length}/100
              </span>
            </div>
            <input
              id="tx-note"
              type="text"
              maxLength={100}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (errors.note) setErrors((p) => ({ ...p, note: undefined }));
              }}
              placeholder={type === 'income' ? 'e.g. Monthly pocket money' : 'e.g. Canteen snacks after class'}
              className="mw-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {errors.note && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.note}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                type === 'income'
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  : 'bg-[#d4af37] text-slate-950 hover:bg-[#e5c152]'
              }`}
            >
              {editing ? 'Save Changes' : type === 'income' ? 'Log Money In' : 'Log Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
