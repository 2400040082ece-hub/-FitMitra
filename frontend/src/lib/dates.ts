export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function diffDays(a: string, b: string): number {
  const ms = parseISODate(a).getTime() - parseISODate(b).getTime();
  return Math.round(ms / 86_400_000);
}

/** Monday = 0 ... Sunday = 6 */
export function weekdayIndex(iso: string): number {
  return (parseISODate(iso).getDay() + 6) % 7;
}

export function startOfWeekISO(iso: string = todayISO()): string {
  return addDaysISO(iso, -weekdayIndex(iso));
}

export function lastNDates(n: number, endISO: string = todayISO()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(addDaysISO(endISO, -i));
  return out;
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
  return parseISODate(iso).toLocaleDateString('en-IN', opts);
}

export function formatLongDate(iso: string = todayISO()): string {
  return formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatShortWeekday(iso: string): string {
  return formatDate(iso, { weekday: 'short' });
}

export function relativeDayLabel(iso: string): string {
  const delta = diffDays(iso, todayISO());
  if (delta === 0) return 'Today';
  if (delta === -1) return 'Yesterday';
  if (delta === 1) return 'Tomorrow';
  return formatDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function daysAgoISO(days: number): string {
  return addDaysISO(todayISO(), -days);
}

export function monthYear(iso: string): string {
  return formatDate(iso, { month: 'long', year: 'numeric' });
}
