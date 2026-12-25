import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  History,
  Home,
  Info,
  Moon,
  PersonStanding,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, PageHeader, Segmented, Textarea } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { addDaysISO, formatDate, todayISO, weekdayIndex } from '../lib/dates';
import { cn, formatNumber, sleep } from '../lib/utils';

function typeIcon(type: 'workout' | 'rest' | 'mobility') {
  if (type === 'rest') return Moon;
  if (type === 'mobility') return PersonStanding;
  return Dumbbell;
}

export function WorkoutPlanner() {
  const { workoutPlan: plan, profile, data, t, logWorkout, regenerateWorkoutPlan } = useApp();
  const { toast } = useToast();
  const today = todayISO();
  const [selectedDayIndex, setSelectedDayIndex] = useState(() => weekdayIndex(today));
  const [expandedId, setExpandedId] = useState<string | null>(() => plan?.days[weekdayIndex(today)]?.exercises[0]?.id ?? null);
  const [logOpen, setLogOpen] = useState(false);
  const [logDuration, setLogDuration] = useState('');
  const [logNotes, setLogNotes] = useState('');
  const [regenerateOpen, setRegenerateOpen] = useState(false);
  const [placeChoice, setPlaceChoice] = useState<'home' | 'gym'>('gym');
  const [regenerating, setRegenerating] = useState(false);

  const selectedDay = plan?.days[selectedDayIndex] ?? plan?.days[0] ?? null;
  const selectedDate = plan && selectedDay ? addDaysISO(plan.week_start, selectedDay.day_index) : today;
  const selectedLog = data.exerciseLogs.find((log) => log.date === selectedDate && log.plan_day_index === selectedDay?.day_index);
  const isFuture = selectedDate > today;
  const recentLogs = useMemo(() => [...data.exerciseLogs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6), [data.exerciseLogs]);

  if (!plan || !profile || !selectedDay) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-bold">No workout plan yet</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">Complete onboarding and FitMitra will build your first week.</p>
        <Link to="/onboarding" className="mt-5 inline-block">
          <Button>Continue onboarding</Button>
        </Link>
      </Card>
    );
  }

  const selectDay = (index: number) => {
    setSelectedDayIndex(index);
    const day = plan.days[index];
    setExpandedId(day?.exercises[0]?.id ?? null);
  };

  const openLogModal = () => {
    setLogDuration(String(selectedDay.estimated_minutes));
    setLogNotes('');
    setLogOpen(true);
  };

  const handleLogSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const duration = Number(logDuration);
    if (!Number.isFinite(duration) || duration < 1 || duration > 300) {
      toast('Enter a duration between 1 and 300 minutes.', 'error');
      return;
    }
    if (selectedLog) {
      toast('This session is already logged.', 'info');
      setLogOpen(false);
      return;
    }
    logWorkout({
      date: selectedDate,
      workout_name: selectedDay.title,
      duration_minutes: Math.round(duration),
      calories_burned: Math.round((selectedDay.calories_burn * duration) / Math.max(selectedDay.estimated_minutes, 1)),
      plan_day_index: selectedDay.day_index,
      notes: logNotes,
    });
    toast(`${selectedDay.title} logged for ${formatDate(selectedDate, { weekday: 'short', day: 'numeric', month: 'short' })}.`, 'success');
    setLogOpen(false);
  };

  const openRegenerate = () => {
    setPlaceChoice(plan.place);
    setRegenerateOpen(true);
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    await sleep(650);
    const next = regenerateWorkoutPlan(placeChoice);
    setRegenerating(false);
    setRegenerateOpen(false);
    if (next) {
      const todayIndex = weekdayIndex(today);
      setSelectedDayIndex(todayIndex);
      setExpandedId(next.days[todayIndex]?.exercises[0]?.id ?? null);
      toast(`New ${placeChoice === 'home' ? 'home' : 'gym'} plan generated for this week.`, 'success');
    }
  };

  const DayIcon = typeIcon(selectedDay.type);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.workout.title}
        subtitle={t.workout.subtitle}
        eyebrow="Your training week"
        actions={
          <>
            <Badge tone={plan.place === 'home' ? 'sky' : 'brand'} dot>{plan.place === 'home' ? 'Home plan' : 'Gym plan'}</Badge>
            <Button variant="secondary" onClick={openRegenerate} leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
              {t.workout.regenerate}
            </Button>
          </>
        }
      />

      {/* Week strip */}
      <Card className="p-3 sm:p-4">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {plan.days.map((day) => {
            const date = addDaysISO(plan.week_start, day.day_index);
            const Icon = typeIcon(day.type);
            const active = day.day_index === selectedDayIndex;
            const isToday = date === today;
            const done = data.exerciseLogs.some((log) => log.date === date && log.plan_day_index === day.day_index);
            return (
              <button
                key={day.day_index}
                type="button"
                onClick={() => selectDay(day.day_index)}
                aria-pressed={active}
                className={cn(
                  'relative flex min-w-[118px] flex-1 flex-col items-start gap-2 rounded-2xl border p-3 text-left transition duration-200 sm:min-w-[130px]',
                  active ? 'border-brand-400/45 bg-brand-400/[0.1] shadow-[0_0_0_1px_rgba(52,211,153,0.12)]' : 'border-white/[0.07] bg-white/[0.025] hover:border-white/15 hover:bg-white/[0.05]',
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className={cn('text-[10px] font-bold uppercase tracking-[0.14em]', active ? 'text-brand-300' : 'text-slate-500')}>{day.weekday.slice(0, 3)}</span>
                  {isToday ? <span className="rounded-full bg-brand-400 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-navy-950">Today</span> : done ? <CheckCircle2 className="h-3.5 w-3.5 text-brand-400" aria-label="Completed" /> : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', active ? 'bg-brand-400 text-navy-950' : 'bg-white/[0.05] text-slate-400')}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className={cn('truncate text-xs font-semibold', active ? 'text-white' : 'text-slate-300')}>{day.type === 'rest' ? 'Recovery' : day.title}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{formatDate(date, { day: 'numeric', month: 'short' })} · {day.estimated_minutes} min</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Day detail */}
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="border-b border-white/[0.07] p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', selectedDay.type === 'workout' ? 'bg-brand-400/10 text-brand-300' : 'bg-sky-400/10 text-sky-300')}>
                    <DayIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">
                      {formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}
                      {selectedDate === today ? ' · Today' : ''}
                    </p>
                    <h2 className="mt-1.5 text-2xl font-bold sm:text-3xl">{selectedDay.title}</h2>
                    <p className="mt-1 text-sm text-slate-400">{selectedDay.focus}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                  <Badge tone={selectedDay.type === 'workout' ? 'brand' : 'sky'} dot>{selectedDay.type === 'workout' ? 'Strength & movement' : selectedDay.type === 'mobility' ? 'Mobility day' : 'Active recovery'}</Badge>
                  {selectedLog && <Badge tone="brand"><Check className="h-3 w-3" aria-hidden="true" /> Logged</Badge>}
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Badge tone="slate"><Clock className="h-3 w-3" aria-hidden="true" /> {selectedDay.estimated_minutes} min</Badge>
                <Badge tone="slate"><Flame className="h-3 w-3" aria-hidden="true" /> ~{selectedDay.calories_burn} kcal</Badge>
                <Badge tone="slate"><Dumbbell className="h-3 w-3" aria-hidden="true" /> {selectedDay.exercises.length} movements</Badge>
                <Badge tone="slate"><CalendarDays className="h-3 w-3" aria-hidden="true" /> Week of {formatDate(plan.week_start, { day: 'numeric', month: 'short' })}</Badge>
              </div>
              <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-brand-400/15 bg-brand-400/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2.5 text-xs leading-relaxed text-brand-100/80">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
                  {selectedDay.coach_tip}
                </p>
                {selectedLog ? (
                  <Button variant="outline" size="sm" disabled leftIcon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}>Completed</Button>
                ) : isFuture ? (
                  <Button variant="secondary" size="sm" disabled leftIcon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}>Scheduled</Button>
                ) : (
                  <Button size="sm" onClick={openLogModal} leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}>{t.workout.logWorkout}</Button>
                )}
              </div>
            </div>

            <div className="space-y-6 p-5 sm:p-6">
              {selectedDay.warmup.length > 0 && (
                <section>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400/10 text-amber-300"><Timer className="h-3.5 w-3.5" aria-hidden="true" /></span>
                    {t.workout.warmup}
                  </h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {selectedDay.warmup.map((item) => (
                      <li key={item} className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5 text-xs leading-relaxed text-slate-300">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-400" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-white">{selectedDay.type === 'workout' ? 'Exercises' : 'Gentle movement'}</h3>
                  <span className="text-[11px] text-slate-500">Tap an exercise for instructions and alternatives</span>
                </div>
                <div className="mt-3 space-y-3">
                  {selectedDay.exercises.map((exercise, index) => {
                    const expanded = expandedId === exercise.id;
                    const panelId = `exercise-panel-${exercise.id}`;
                    return (
                      <div key={exercise.id} className={cn('rounded-2xl border transition duration-200', expanded ? 'border-brand-400/25 bg-brand-400/[0.035]' : 'border-white/[0.07] bg-white/[0.025]')}>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : exercise.id)}
                          aria-expanded={expanded}
                          aria-controls={panelId}
                          className="flex w-full items-center gap-3.5 p-4 text-left"
                        >
                          <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold', expanded ? 'bg-brand-400 text-navy-950' : 'bg-white/[0.05] text-slate-400')}>
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-white">{exercise.name}</span>
                            <span className="mt-0.5 block truncate text-[11px] text-slate-500">{exercise.muscle_group} · {exercise.equipment === 'bodyweight' ? 'bodyweight' : exercise.equipment}</span>
                          </span>
                          <span className="hidden shrink-0 text-right sm:block">
                            <span className="block text-sm font-bold text-brand-300">{exercise.sets} × {exercise.reps}</span>
                            <span className="block text-[10px] text-slate-500">{exercise.rest_sec > 0 ? `${exercise.rest_sec}s rest` : 'continuous'} · {Math.round(exercise.minutes)} min</span>
                          </span>
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-slate-400">
                            {expanded ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
                          </span>
                        </button>
                        <div className="flex gap-2 px-4 pb-3 sm:hidden">
                          <Badge tone="brand">{exercise.sets} × {exercise.reps}</Badge>
                          <Badge tone="slate">{exercise.rest_sec > 0 ? `${exercise.rest_sec}s rest` : 'continuous'}</Badge>
                        </div>
                        {expanded && (
                          <div id={panelId} className="space-y-3 border-t border-white/[0.07] px-4 pb-4 pt-4 text-sm">
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-400">{t.workout.instructions}</p>
                              <p className="leading-relaxed text-slate-300">{exercise.instructions}</p>
                            </div>
                            <div className="grid gap-2.5 sm:grid-cols-3">
                              <div className="rounded-xl border border-white/[0.06] bg-navy-900/50 p-3">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{t.workout.beginner}</p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-300">{exercise.beginner_alternative}</p>
                              </div>
                              <div className="rounded-xl border border-white/[0.06] bg-navy-900/50 p-3">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{t.workout.homeOption}</p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-300">{exercise.home_alternative}</p>
                              </div>
                              <div className="rounded-xl border border-white/[0.06] bg-navy-900/50 p-3">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{t.workout.gymOption}</p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-300">{exercise.gym_alternative}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {selectedDay.cooldown.length > 0 && (
                <section>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-400/10 text-sky-300"><Moon className="h-3.5 w-3.5" aria-hidden="true" /></span>
                    {t.workout.cooldown}
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {selectedDay.cooldown.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs leading-relaxed text-slate-400">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sky-400" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300"><Target className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-bold text-white">This week’s plan</p>
                <p className="text-[11px] text-slate-500">Built around your profile</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                ['Sessions', `${plan.summary.sessions_per_week} / week`],
                ['Active time', `${plan.summary.estimated_weekly_minutes} min`],
                ['Burns about', `${formatNumber(plan.summary.estimated_weekly_calories_burn)} kcal`],
                ['Place', plan.place === 'home' ? 'Home' : 'Gym + home swaps'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">{label}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-200">{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">Equipment</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {plan.summary.equipment.length ? plan.summary.equipment.map((item) => <Badge key={item} tone="slate">{item}</Badge>) : <Badge tone="slate">Bodyweight only</Badge>}
              </div>
            </div>
            {plan.summary.limitations_considered.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Limitations considered</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-100/70">We avoided exercises commonly aggravating: {plan.summary.limitations_considered.join(', ')}. Use the beginner option whenever needed.</p>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-bold text-white">Demo coach note</p>
                <p className="text-[11px] text-slate-500">Rules engine · not live AI</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">{plan.coach_note ?? 'Keep the effort controlled and aim for one small win each session.'}</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300"><History className="h-4 w-4" aria-hidden="true" /></span>
                <div>
                  <p className="text-sm font-bold text-white">Recent workouts</p>
                  <p className="text-[11px] text-slate-500">Your last logged sessions</p>
                </div>
              </div>
            </div>
            {recentLogs.length ? (
              <div className="mt-3.5 space-y-2">
                {recentLogs.map((log) => (
                  <div key={log.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-400/10 text-brand-300"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-200">{log.workout_name}</p>
                      <p className="text-[10px] text-slate-500">{formatDate(log.date, { day: 'numeric', month: 'short' })} · {log.duration_minutes} min · ~{log.calories_burned} kcal</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-slate-500">No workouts logged yet. Mark today’s session complete and it will appear here.</p>
            )}
          </Card>

          <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-slate-500">{plan.note}</p>
          </div>
        </aside>
      </div>

      {/* Log workout modal */}
      <Modal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        title={`Log: ${selectedDay.title}`}
        description={`${formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })} · ${selectedDay.focus}`}
      >
        <form onSubmit={handleLogSubmit} className="space-y-4">
          <Input
            label="How long did you train?"
            type="number"
            inputMode="numeric"
            min={1}
            max={300}
            value={logDuration}
            onChange={(event) => setLogDuration(event.target.value)}
            trailing={<span className="pr-3 text-xs text-slate-500">min</span>}
            hint={`Planned session: ${selectedDay.estimated_minutes} min. Use the actual time you spent.`}
            autoFocus
            required
          />
          <Textarea label="Notes (optional)" placeholder="How did it feel? Any exercise you swapped or skipped?" value={logNotes} onChange={(event) => setLogNotes(event.target.value)} maxLength={500} />
          <div className="rounded-xl border border-brand-400/15 bg-brand-400/[0.05] px-3.5 py-3 text-xs leading-relaxed text-brand-100/75">
            Estimated burn: about <span className="font-bold text-brand-200">{Math.round((selectedDay.calories_burn * (Number(logDuration) || 0)) / Math.max(selectedDay.estimated_minutes, 1))} kcal</span>. This is an estimate, not a measurement.
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setLogOpen(false)}>Cancel</Button>
            <Button type="submit" leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}>Save workout</Button>
          </div>
        </form>
      </Modal>

      {/* Regenerate modal */}
      <Modal
        open={regenerateOpen}
        onClose={() => !regenerating && setRegenerateOpen(false)}
        title="Regenerate your workout week"
        description="Choose where you will train. We keep your goal, schedule and limitations, and create a fresh mix of exercises."
      >
        <div className="space-y-5">
          <div>
            <p className="label-base">Training location</p>
            <Segmented
              ariaLabel="Training location"
              value={placeChoice}
              onChange={(value) => setPlaceChoice(value)}
              options={[
                { value: 'home', label: 'Home', icon: <Home className="h-3.5 w-3.5" aria-hidden="true" /> },
                { value: 'gym', label: 'Gym', icon: <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" /> },
              ]}
              className="w-full"
            />
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              {placeChoice === 'home'
                ? 'Uses bodyweight, bands, a sturdy chair and household items. No gym equipment.'
                : 'Uses gym machines, dumbbells and cardio kit, with home swaps included for every exercise.'}
            </p>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] p-3.5">
            <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-amber-100/70">Your logged workouts stay in history. Only the active plan changes, and your profile is not modified.</p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setRegenerateOpen(false)} disabled={regenerating}>Cancel</Button>
            <Button type="button" onClick={() => void handleRegenerate()} loading={regenerating} leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
              {regenerating ? 'Building your week…' : 'Generate new plan'}
            </Button>
          </div>
        </div>
      </Modal>

      <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-400" aria-hidden="true" /> Stop if you feel sharp pain, dizziness or unusual breathlessness.</span>
        <Link to="/app/ask" className="hidden items-center gap-1 font-semibold text-brand-300 hover:text-brand-200 sm:inline-flex">
          Ask about an exercise <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
