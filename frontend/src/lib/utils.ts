export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function formatINR(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function titleCase(value: string): string {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Local prototype only: this is NOT production password security. Day 2 moves auth to the backend. */
export function hashPassword(password: string): string {
  let hash = 5381;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash * 33) ^ password.charCodeAt(i);
  }
  return `local-demo-${(hash >>> 0).toString(16)}`;
}

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function pct(value: number, total: number): number {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

export function safePct(value: number, total: number): number {
  if (!total) return 0;
  return Math.min(100, Math.round((value / total) * 100));
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function goalLabel(goal: string): string {
  return (
    {
      lose_fat: 'Lose fat',
      build_muscle: 'Build muscle',
      maintain: 'Maintain',
      improve_endurance: 'Endurance',
      general_fitness: 'General fitness',
    } as Record<string, string>
  )[goal] ?? 'Fitness';
}

export function dietLabel(diet: string): string {
  return (
    {
      vegetarian: 'Vegetarian',
      non_vegetarian: 'Non-vegetarian',
      vegan: 'Vegan',
      eggetarian: 'Eggetarian',
    } as Record<string, string>
  )[diet] ?? diet;
}

export function levelLabel(level: string): string {
  return titleCase(level);
}
