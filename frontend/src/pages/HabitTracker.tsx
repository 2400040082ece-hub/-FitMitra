import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  CupSoda,
  Droplets,
  Flame,
  Footprints,
  Info,
  Moon,
  PersonStanding,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, ProgressBar, ProgressRing } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { computeAnalytics, habitWeekMatrix } from '../lib/analytics';
import { formatDate, formatLongDate, todayISO } from '../lib/dates';
import { cn, pct } from '../lib/utils';
import type { Habit } from '../types';

const HABIT_ICONS: Record<string, LucideIcon> = {
  droplet: Droplets,
  footprints: Footprints,
  moon: Moon,
  stretch: PersonStanding,
  cup: CupSoda,
  check: CheckCircle2,
};

const ICON_OPTIONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'droplet', label: 'Water', icon: Droplets },
  { id: 'footprints', label: 'Walk', icon: Footprints },
  { id: 'moon', label: 'Sleep', icon: Moon },
  { id: 'stretch', label: 'Mobility', icon: PersonStanding },
  { id: 'cup', label: 'Drink', icon: CupSoda },
  { id: 'check', label: 'Other', icon: CheckCircle2 },
];

export function HabitTracker() {
  const { data, t, toggleHabit, addHabit, deleteHabit } = useApp();
  const { toast } = useToast();
  const today = todayISO();
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('check');
  const [targetPerWeek, setTargetPerWeek] = useState(7);
  const [formError, setFormError] = useState('');
  const [habitToDelete, setHabitToDelete] = useState<Habit | null>(null);

  const analytics = useMemo(() => computeAnalytics(data, 14, today), [data, today]);
  const matrix = useMemo(() => habitWeekMatrix(data.habits, data, today), [data, today]);
  const activeHabits = data.habits.filter((habit) => habit.is_active);
  const doneToday = activeHabits.filter((habit) => data.habitLogs.some((log) => log.habit_id === habit.id && log.date === today)).length;
  const todayPct = pct(doneToday, activeHabits.length);
  const bestStreak = matrix.rows.reduce((best, row) => Math.max(best, row.streak), 0);
  const missed = analytics.habits.missed;

  const openAdd = () => {
    setName('');
    setIcon('check');
    setTargetPerWeek(7);
    setFormError('');
    setAddOpen(true);
  };

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = name.trim();
    if (clean.length < 2) {
      setFormError('Give the habit a short name (at least 2 characters).');
      return;
    }
    if (data.habits.some((habit) => habit.name.toLowerCase() === clean.toLowerCase())) {
      setFormError('You already have a habit with this name.');
      return;
    }
    const created = addHabit(clean, icon, targetPerWeek);
    if (!created) {
      setFormError('Could not add the habit. Please try again.');
      return;
    }
    setAddOpen(false);
    toast(`“${clean}” added. Tick it today to start a streak.`, 'success');
  };

  const confirmDelete = () => {
    if (!habitToDelete) return;
    deleteHabit(habitToDelete.id);
    toast(`“${habitToDelete.name}” deleted along with its history.`, 'info');
    setHabitToDelete(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.habits.title}
        subtitle={t.habits.subtitle}
        eyebrow="Tiny actions, repeated"
        actions={
          <Button onClick={openAdd} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            {t.habits.addHabit}
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-5 p-5">
          <ProgressRing value={doneToday} max={Math.max(activeHabits.length, 1)} size={92} stroke={8} tone="violet" label="Today's habits">
            <span className="font-display text-xl font-extrabold text-white">{todayPct}%</span>
            <span className="text-[9px] text-slate-500">{doneToday}/{activeHabits.length}</span>
          </ProgressRing>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-violet-300">{t.common.today}</p>
            <h2 className="mt-1.5 text-xl font-bold">{doneToday === activeHabits.length && activeHabits.length > 0 ? 'All done — lovely.' : doneToday > 0 ? 'A good start.' : 'Pick one small win.'}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{formatLongDate(today)}</p>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">Best current streak</p>
            <Flame className="h-4 w-4 text-amber-300" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-4xl font-extrabold text-white">{bestStreak} <span className="text-sm font-semibold text-slate-500">day{bestStreak === 1 ? '' : 's'}</span></p>
          <p className="mt-1 text-xs text-slate-500">{bestStreak > 0 ? 'Keep the chain alive today.' : 'Complete a habit today to start a chain.'}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-400">14-day completion</p>
            <TrendingUp className="h-4 w-4 text-brand-300" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-4xl font-extrabold text-white">{analytics.habits.completionPct}<span className="text-lg text-slate-500">%</span></p>
          <ProgressBar className="mt-2" value={analytics.habits.completionPct} max={100} tone="brand" />
          <p className="mt-2 text-xs text-slate-500">{analytics.habits.completed} of {analytics.habits.possible} possible ticks</p>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Today's habits */}
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-300">{t.habits.todayView}</p>
              <h2 className="mt-1.5 text-xl font-bold">{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            </div>
            <Badge tone="violet">{activeHabits.length} active</Badge>
          </div>

          {activeHabits.length === 0 ? (
            <div className="mt-5">
              <EmptyState icon={<Target className="h-5 w-5" aria-hidden="true" />} title="No habits yet" body="Add one tiny habit you can do today — a glass of water, a 10-minute walk, or lights out by 11." action={<Button onClick={openAdd} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Add your first habit</Button>} />
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {matrix.rows.map(({ habit, cells, streak }) => {
                const Icon = HABIT_ICONS[habit.icon] ?? CheckCircle2;
                const done = cells.find((cell) => cell.date === today)?.done ?? false;
                return (
                  <div key={habit.id} className={cn('flex flex-col gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center', done ? 'border-brand-400/25 bg-brand-400/[0.06]' : 'border-white/[0.07] bg-white/[0.025]')}>
                    <button
                      type="button"
                      onClick={() => toggleHabit(habit.id, today)}
                      aria-pressed={done}
                      className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition', done ? 'bg-brand-400 text-navy-950' : 'bg-white/[0.05] text-slate-400 hover:bg-white/[0.1] hover:text-white')}
                      aria-label={`${done ? 'Mark as not done' : 'Mark as done'}: ${habit.name}`}
                    >
                      {done ? <Check className="h-5 w-5" aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-sm font-semibold', done ? 'text-brand-100' : 'text-slate-200')}>{habit.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">Target {habit.target_per_week}× per week · {streak > 0 ? `${streak}-day streak` : 'no streak yet'}</p>
                      <div className="mt-2 flex gap-1.5" aria-hidden="true">
                        {cells.map((cell) => (
                          <span key={cell.date} title={`${cell.date}: ${cell.done ? 'done' : 'not done'}`} className={cn('h-2 w-5 rounded-full', cell.done ? 'bg-brand-400' : 'bg-white/[0.08]')} />
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                      <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold', done ? 'bg-brand-400/15 text-brand-300' : 'bg-white/[0.05] text-slate-500')}>
                        {done ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <Circle className="h-3 w-3" aria-hidden="true" />}
                        {done ? 'Done today' : 'Not yet'}
                      </span>
                      {!habit.is_builtin && (
                        <button type="button" onClick={() => setHabitToDelete(habit)} className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300" aria-label={`Delete ${habit.name}`}>
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-slate-500">A habit counts for the day when you tick it. You can also back-fill yesterday or earlier this week from the grid on the right.</p>
          </div>
        </Card>

        {/* Weekly grid + insights */}
        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">{t.habits.weekView}</p>
                <h2 className="mt-1.5 text-lg font-bold">Your habit grid</h2>
              </div>
              <Badge tone="slate">{formatDate(matrix.dates[0], { day: 'numeric', month: 'short' })} – {formatDate(matrix.dates[6], { day: 'numeric', month: 'short' })}</Badge>
            </div>
            {matrix.rows.length > 0 ? (
              <div className="no-scrollbar mt-4 overflow-x-auto">
                <table className="w-full min-w-[380px] border-separate border-spacing-y-1.5 text-left">
                  <thead>
                    <tr>
                      <th className="pb-1 pr-2 text-[10px] font-semibold uppercase tracking-wider text-slate-600">Habit</th>
                      {matrix.dates.map((date) => (
                        <th key={date} className={cn('pb-1 text-center text-[10px] font-semibold uppercase tracking-wider', date === today ? 'text-brand-300' : 'text-slate-600')}>
                          {formatDate(date, { weekday: 'narrow' })}
                          <span className="mt-0.5 block text-[9px] font-medium text-slate-600">{formatDate(date, { day: 'numeric' })}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.rows.map(({ habit, cells }) => (
                      <tr key={habit.id}>
                        <td className="max-w-[130px] pr-2">
                          <span className="block truncate text-[11px] font-medium text-slate-300">{habit.name}</span>
                        </td>
                        {cells.map((cell) => (
                          <td key={cell.date} className="text-center">
                            <button
                              type="button"
                              onClick={() => toggleHabit(habit.id, cell.date)}
                              aria-pressed={cell.done}
                              aria-label={`${habit.name} on ${cell.date}: ${cell.done ? 'done' : 'not done'}`}
                              className={cn('mx-auto flex h-8 w-8 items-center justify-center rounded-lg border transition', cell.done ? 'border-brand-400/40 bg-brand-400 text-navy-950' : 'border-white/[0.08] bg-white/[0.025] text-transparent hover:border-brand-400/30 hover:bg-brand-400/[0.08]')}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">Add a habit to see your weekly grid.</p>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-bold text-white">Habits that slip most</p>
                <p className="text-[11px] text-slate-500">Last 14 days · below 75%</p>
              </div>
            </div>
            {missed.length > 0 ? (
              <div className="mt-4 space-y-3">
                {missed.slice(0, 3).map((habit) => (
                  <div key={habit.habitId}>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-slate-300">{habit.name}</span>
                      <span className="shrink-0 font-semibold text-amber-300">{habit.completionPct}%</span>
                    </div>
                    <ProgressBar className="mt-1.5" value={habit.completionPct} max={100} tone="amber" />
                  </div>
                ))}
                <p className="text-[11px] leading-relaxed text-slate-500">Shrink the habit that slips most to a two-minute version and attach it to something you already do.</p>
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-slate-400">No habit is below 75% over the last 14 days. Keep the routine exactly as it is.</p>
            )}
            <Link to="/app/ask?q=How%20do%20I%20stay%20consistent%3F" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-300 hover:text-brand-200">
              Ask FitMitra for a habit plan <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Card>

          <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-slate-500">Aim for “mostly”, not “perfect”. Two missed days do not erase a good week — the next tick is what matters.</p>
          </div>
        </aside>
      </div>

      {/* Add habit modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add a habit" description="Keep it small enough to do on your worst day.">
        <form onSubmit={handleAdd} className="space-y-5">
          <Input label="Habit name" placeholder="e.g. 5-minute stretch before bed" value={name} onChange={(event) => { setName(event.target.value); setFormError(''); }} error={formError} maxLength={80} autoFocus required />
          <div>
            <p className="label-base">Pick an icon</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {ICON_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = icon === option.id;
                return (
                  <button key={option.id} type="button" onClick={() => setIcon(option.id)} aria-pressed={selected} className={cn('flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[10px] font-semibold transition', selected ? 'border-brand-400/50 bg-brand-400/10 text-brand-200' : 'border-white/[0.08] bg-white/[0.025] text-slate-500 hover:text-slate-200')}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="card-soft p-4">
            <div className="flex items-baseline justify-between">
              <label htmlFor="target-range" className="text-sm font-semibold text-white">Target per week</label>
              <span className="font-display text-2xl font-bold text-brand-300">{targetPerWeek}<span className="text-xs font-semibold text-slate-500"> / 7 days</span></span>
            </div>
            <input id="target-range" type="range" min={1} max={7} step={1} value={targetPerWeek} onChange={(event) => setTargetPerWeek(Number(event.target.value))} className="mt-3 w-full" />
            <div className="mt-1 flex justify-between text-[10px] text-slate-600">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => <span key={day}>{day}</span>)}
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Add habit</Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={Boolean(habitToDelete)} onClose={() => setHabitToDelete(null)} title="Delete this habit?" description={habitToDelete ? `“${habitToDelete.name}” and its tick history will be removed from this browser. Built-in habits cannot be deleted.` : ''} size="sm">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => setHabitToDelete(null)}>Keep habit</Button>
          <Button type="button" variant="danger" onClick={confirmDelete} leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}>Delete habit</Button>
        </div>
      </Modal>
    </div>
  );
}
