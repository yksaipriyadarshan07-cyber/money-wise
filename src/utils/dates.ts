export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayString(): string {
  return toLocalDateString(new Date());
}

export function parseLocalDate(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, m - 1, d);
  dt.setHours(0, 0, 0, 0);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function isValidCalendarDate(dateStr: string): boolean {
  return parseLocalDate(dateStr) !== null;
}

export function addDaysToLocalDate(dateStr: string, days: number): string {
  const dt = parseLocalDate(dateStr) ?? new Date();
  const copy = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + days);
  return toLocalDateString(copy);
}

/**
 * Difference in full calendar days: (toStr - fromStr)
 */
export function diffCalendarDays(fromStr: string, toStr: string): number {
  const a = parseLocalDate(fromStr);
  const b = parseLocalDate(toStr);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

export function formatReadableDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  const today = getTodayString();
  if (dateStr === today) return 'Today';
  if (dateStr === addDaysToLocalDate(today, -1)) return 'Yesterday';
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: dt.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

export function formatFullDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatShortWeekday(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  if (dateStr === getTodayString()) return 'Today';
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
  });
}

/**
 * "This week" = last 7 days, including today and the 6 days before it.
 */
export function getLastSevenDayStrings(): string[] {
  const today = getTodayString();
  const result: string[] = [];
  for (let i = 6; i >= 0; i--) {
    result.push(addDaysToLocalDate(today, -i));
  }
  return result;
}
