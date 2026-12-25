import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  CupSoda,
  Droplets,
  Dumbbell,
  Egg,
  Flame,
  Footprints,
  HeartPulse,
  Mic,
  Moon,
  PersonStanding,
  Plus,
  Scale,
  Sparkles,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { WeightChart, WorkoutChart } from '../components/Charts';
import { Badge, Button, Card, Input, MacroBar, Modal, ProgressBar, ProgressRing } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { computeAnalytics, getTodayNutrition } from '../lib/analytics';
import { formatLongDate, formatShortWeekday, todayISO } from '../lib/dates';
import { calculateTargets, getWorkoutDay } from '../lib/engines';
import { cn, formatNumber, pct } from '../lib/utils';

const HABIT_ICONS: Record<string, LucideIcon> = {
  droplet: Droplets,
  footprints: Footprints,
  moon: Moon,
  stretch: PersonStanding,
  cup: CupSoda,
  check: CheckCircle2,
};

const REC_TONES: Record<string, 'brand' | 'amber' | 'sky' | 'rose' | 'slate' | 'violet'> = {
  workout: 'brand',
  nutrition: 'amber',
  habit: 'violet',
  recovery: 'sky',
  weight: 'brand',
  start: 'slate',
};

function StatCard({
  label,
  value,
  unit,
  sub,
  icon: Icon,
  tone,
  children,
}: {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  icon: LucideIcon;
  tone: 'brand' | 'amber' | 'sky' | 'violet';
  children?: ReactNode;
}) {
  const toneClass = {
    brand: 'bg-brand-400/10 text-brand-300',
    amber: 'bg-amber-400/10 text-amber-300',
    sky: 'bg-sky-400/10 text-sky-300',
    violet: 'bg-violet-400/10 text-violet-300',
  }[tone];
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {value}
            {unit && <span className="ml-1 text-[11px] font-semibold text-slate-500">{unit}</span>}
          </p>
          {sub && <p className="mt-1 truncate text-[11px] text-slate-500">{sub}</p>}
        </div>
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', toneClass)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      {children && <div className="mt-3.5">{children}</div>}
    </Card>
  );
}

export function Dashboard() {
  const { currentUser, profile, data, workoutPlan, nutritionPlan, t, logWorkout, logMeal, toggleHabit, addWeight } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const today = todayISO();

  const [weightOpen, setWeightOpen] = useState(false);
  const [weightValue, setWeightValue] = useState(profile?.weight_kg ? String(profile.weight_kg) : '');
  const [weightNote, setWeightNote] = useState('');
  const [quickQuestion, setQuickQuestion] = useState('');

  const analytics = useMemo(() => computeAnalytics(data, 7, today), [data, today]);
  const targets = nutritionPlan?.targets ?? (profile ? calculateTargets(profile) : null);
  const todayDay = getWorkoutDay(workoutPlan, today);
  const todayNutrition = useMemo(() => getTodayNutrition(data, today), [data, today]);
  const todayLog = data.exerciseLogs.find((log) => log.date === today && log.plan_day_index === todayDay?.day_index);
  const todayRecovery = data.recoveryLogs.find((log) => log.date === today) ?? [...data.recoveryLogs].sort((a, b) => a.date.localeCompare(b.date)).slice(-1)[0] ?? null;
  const activeHabits = data.habits.filter((habit) => habit.is_active);
  const habitsDone = activeHabits.filter((habit) => data.habitLogs.some((log) => log.habit_id === habit.id && log.date === today)).length;
  const loggedSlots = new Set(data.mealLogs.filter((log) => log.date === today).map((log) => log.meal_type));
  const topRecommendation = analytics.recommendations[0];

  if (!profile || !workoutPlan || !nutritionPlan || !targets) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-bold">Your plan is not ready yet</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">Complete onboarding to generate your workout week and Indian meal plan.</p>
        <Link to="/onboarding" className="mt-5 inline-block">
          <Button>Continue onboarding</Button>
        </Link>
      </Card>
    );
  }

  const firstName = currentUser?.name.split(' ')[0] ?? 'friend';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t.dashboard.morning : hour < 17 ? t.dashboard.afternoon : t.dashboard.evening;
  const caloriesLeft = targets.target_calories - todayNutrition.calories;
  const proteinLeft = targets.protein_g - todayNutrition.protein;
  const todayIsRest = todayDay?.type === 'rest';
  const latestWeight = analytics.weight.current ?? profile.weight_kg;
  const remainingMeals = nutritionPlan.meals.filter((meal) => !loggedSlots.has(meal.slot));

  const handleLogWorkout = () => {
    if (!todayDay) return;
    if (todayLog) {
      toast('Today’s session is already logged.', 'info');
      return;
    }
    logWorkout({
      date: today,
      workout_name: todayDay.title,
      duration_minutes: todayDay.estimated_minutes,
      calories_burned: todayDay.calories_burn,
      plan_day_index: todayDay.day_index,
      notes: 'Logged from dashboard',
    });
    toast(`${todayDay.title} logged. ${todayDay.estimated_minutes} active minutes added.`, 'success');
  };

  const handleLogMeal = (slot: (typeof nutritionPlan.meals)[number]['slot']) => {
    const meal = nutritionPlan.meals.find((item) => item.slot === slot);
    if (!meal) return;
    const added = logMeal({ date: today, meal_type: meal.slot, items: meal.items.map((item) => ({ food_id: item.food_id, grams: item.grams })), source: 'plan' });
    toast(added > 0 ? `${meal.title} logged — ${Math.round(meal.totals.kcal)} kcal and ${Math.round(meal.totals.protein_g)} g protein.` : `${meal.title} was already logged today.`, added > 0 ? 'success' : 'info');
  };

  const handleLogAllRemaining = () => {
    if (!remainingMeals.length) {
      toast('All meals are already logged for today.', 'info');
      return;
    }
    let addedMeals = 0;
    remainingMeals.forEach((meal) => {
      const added = logMeal({ date: today, meal_type: meal.slot, items: meal.items.map((item) => ({ food_id: item.food_id, grams: item.grams })), source: 'plan' });
      if (added > 0) addedMeals += 1;
    });
    toast(`${addedMeals} meal${addedMeals === 1 ? '' : 's'} logged. Your day is now complete in the plan.`, 'success');
  };

  const handleWeightSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(weightValue);
    if (!Number.isFinite(value) || value < 25 || value > 350) {
      toast('Enter a weight between 25 and 350 kg.', 'error');
      return;
    }
    addWeight(value, weightNote, today);
    toast('Weight saved. Trends use multiple readings, never a single day.', 'success');
    setWeightOpen(false);
    setWeightNote('');
  };

  const submitQuickQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = quickQuestion.trim();
    navigate(question ? `/app/ask?q=${encodeURIComponent(question)}` : '/app/ask');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-400">{formatLongDate(today)}</p>
          <h1 className="mt-2 text-balance font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            {greeting}, {firstName}.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">{t.dashboard.sub}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setWeightOpen(true)} leftIcon={<Scale className="h-4 w-4" aria-hidden="true" />}>
            Log weight
          </Button>
          <Link to="/app/ask">
            <Button leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />} rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
              {t.dashboard.askTitle}
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Calories today" value={formatNumber(todayNutrition.calories)} unit={`/ ${formatNumber(targets.target_calories)} kcal`} sub={caloriesLeft >= 0 ? `${formatNumber(caloriesLeft)} kcal left` : `${formatNumber(Math.abs(caloriesLeft))} kcal over target`} icon={Flame} tone="brand">
          <ProgressBar value={todayNutrition.calories} max={targets.target_calories} tone="brand" />
        </StatCard>
        <StatCard label="Protein today" value={`${todayNutrition.protein}`} unit={`/ ${targets.protein_g} g`} sub={proteinLeft > 0 ? `${proteinLeft} g to go` : 'Protein target met'} icon={Egg} tone="amber">
          <ProgressBar value={todayNutrition.protein} max={targets.protein_g} tone="amber" />
        </StatCard>
        <StatCard label="Workouts this week" value={`${analytics.workouts.completedThisWeek}`} unit={`/ ${analytics.workouts.targetThisWeek}`} sub={analytics.workouts.streakWeeks > 0 ? `${analytics.workouts.streakWeeks}-week streak` : 'Complete one session to start a streak'} icon={Dumbbell} tone="sky">
          <ProgressBar value={analytics.workouts.completedThisWeek} max={analytics.workouts.targetThisWeek} tone="sky" />
        </StatCard>
        <StatCard label="Recovery" value={todayRecovery ? `${todayRecovery.score}` : '—'} unit={todayRecovery ? '/ 100' : ''} sub={todayRecovery ? `${todayRecovery.status} · ${todayRecovery.date === today ? 'today’s check-in' : 'latest check-in'}` : 'No check-in yet'} icon={HeartPulse} tone="violet">
          {todayRecovery ? <ProgressBar value={todayRecovery.score} max={100} tone={todayRecovery.score >= 60 ? 'brand' : todayRecovery.score >= 45 ? 'amber' : 'rose'} /> : <Link to="/app/recovery" className="inline-flex items-center gap-1 text-xs font-semibold text-violet-300 hover:text-violet-200">Check in now <ArrowRight className="h-3 w-3" aria-hidden="true" /></Link>}
        </StatCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Left column */}
        <div className="space-y-5 xl:col-span-2">
          {/* Today's workout */}
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-4 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">{t.dashboard.todayWorkout}</p>
                  <h2 className="mt-2 text-2xl font-bold">{todayDay?.title ?? 'Active recovery'}</h2>
                  <p className="mt-1 text-sm text-slate-400">{todayDay?.focus ?? 'Easy movement and sleep'}</p>
                </div>
                <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', todayIsRest ? 'bg-sky-400/10 text-sky-300' : 'bg-brand-400/10 text-brand-300')}>
                  {todayIsRest ? <PersonStanding className="h-5 w-5" aria-hidden="true" /> : <Dumbbell className="h-5 w-5" aria-hidden="true" />}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge tone={todayIsRest ? 'sky' : 'brand'} dot>{todayDay?.weekday ?? formatShortWeekday(today)}</Badge>
                <Badge tone="slate"><Clock className="h-3 w-3" aria-hidden="true" /> {todayDay?.estimated_minutes ?? 20} min</Badge>
                <Badge tone="slate"><Flame className="h-3 w-3" aria-hidden="true" /> ~{todayDay?.calories_burn ?? 0} kcal</Badge>
                <Badge tone="slate">{todayDay?.exercises.length ?? 0} movements</Badge>
              </div>

              {todayDay && todayDay.exercises.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-3">
                  {todayDay.exercises.slice(0, 3).map((exercise) => (
                    <div key={exercise.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3">
                      <p className="truncate text-sm font-semibold text-slate-200">{exercise.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{exercise.sets} × {exercise.reps}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-white/10 px-4 py-5 text-sm text-slate-500">No session is scheduled today. Open the workout planner to preview your week.</p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed text-slate-500">{todayDay?.coach_tip?.slice(0, 120)}{todayDay && todayDay.coach_tip.length > 120 ? '…' : ''}</p>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link to="/app/workouts">
                    <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}>View session</Button>
                  </Link>
                  <Button size="sm" variant={todayLog ? 'outline' : 'primary'} onClick={handleLogWorkout} leftIcon={todayLog ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}>
                    {todayLog ? 'Completed today' : t.dashboard.logWorkout}
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Weekly activity */}
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">{t.dashboard.weeklyActivity}</p>
                <h2 className="mt-1.5 text-xl font-bold">Movement over the last 7 days</h2>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="brand">{analytics.workouts.consistencyPct}% consistency</Badge>
                <Badge tone="slate">{analytics.workouts.minutes} min</Badge>
              </div>
            </div>
            <WorkoutChart data={analytics.workouts.series} height={200} />
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-slate-500">
              <span>{analytics.workouts.completed} of about {Math.round(analytics.workouts.target)} planned sessions completed</span>
              <Link to="/app/progress" className="inline-flex items-center gap-1 font-semibold text-brand-300 hover:text-brand-200">
                {t.dashboard.viewProgress} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          {/* Coach recommendation */}
          {topRecommendation && (
            <Card className="relative overflow-hidden p-5 sm:p-6">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-500/10 blur-3xl" aria-hidden="true" />
              <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300">
                      <TrendingUp className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">{t.dashboard.coachTip}</p>
                      <p className="text-xs text-slate-500">Based on your last 7 days</p>
                    </div>
                  </div>
                  <Badge tone={REC_TONES[topRecommendation.category] ?? 'slate'}>{topRecommendation.category}</Badge>
                </div>
                <h2 className="mt-4 text-xl font-bold leading-snug">{topRecommendation.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{topRecommendation.body}</p>
                <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[11px] leading-relaxed text-slate-500">Evidence: {topRecommendation.evidence}</p>
                  <Link to="/app/progress" className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand-300 hover:text-brand-200">
                    See all recommendations <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Today's meals */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400">{t.dashboard.todayMeals}</p>
                <h2 className="mt-1.5 text-xl font-bold">{formatNumber(todayNutrition.calories)} <span className="text-sm font-semibold text-slate-500">/ {formatNumber(targets.target_calories)} kcal</span></h2>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300">
                <Utensils className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3.5 space-y-3">
              <MacroBar label="Calories" value={todayNutrition.calories} target={targets.target_calories} unit="kcal" tone="brand" />
              <MacroBar label="Protein" value={todayNutrition.protein} target={targets.protein_g} tone="amber" />
            </div>
            <div className="mt-4 space-y-2">
              {nutritionPlan.meals.map((meal) => {
                const logged = loggedSlots.has(meal.slot);
                return (
                  <div key={meal.slot} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3">
                    <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', logged ? 'bg-brand-400/15 text-brand-300' : 'bg-white/[0.05] text-slate-500')}>
                      {logged ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-200">{meal.title}</p>
                      <p className="truncate text-[11px] text-slate-500">{Math.round(meal.totals.kcal)} kcal · {Math.round(meal.totals.protein_g)} g protein · {meal.items.map((item) => item.name).slice(0, 2).join(', ')}</p>
                    </div>
                    <Button size="sm" variant={logged ? 'ghost' : 'outline'} onClick={() => handleLogMeal(meal.slot)} disabled={logged}>
                      {logged ? 'Logged' : 'Log'}
                    </Button>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-4">
              <Button size="sm" variant="secondary" fullWidth onClick={handleLogAllRemaining} disabled={!remainingMeals.length} leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}>
                {remainingMeals.length ? `Log remaining (${remainingMeals.length})` : 'All meals logged'}
              </Button>
              <Link to="/app/nutrition" className="block">
                <Button size="sm" variant="ghost" fullWidth rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}>Meal plan</Button>
              </Link>
            </div>
          </Card>

          {/* Habits */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-300">{t.dashboard.habits}</p>
                <h2 className="mt-1.5 text-xl font-bold">{habitsDone} of {activeHabits.length} done</h2>
              </div>
              <div className="relative">
                <ProgressRing value={habitsDone} max={Math.max(activeHabits.length, 1)} size={56} stroke={5} tone="violet" label="Habits">
                  <span className="font-display text-sm font-bold text-white">{pct(habitsDone, activeHabits.length)}%</span>
                </ProgressRing>
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              {activeHabits.map((habit) => {
                const Icon = HABIT_ICONS[habit.icon] ?? CheckCircle2;
                const done = data.habitLogs.some((log) => log.habit_id === habit.id && log.date === today);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => toggleHabit(habit.id, today)}
                    aria-pressed={done}
                    className={cn('flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition', done ? 'bg-brand-400/[0.07]' : 'hover:bg-white/[0.04]')}
                  >
                    <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition', done ? 'bg-brand-400 text-navy-950' : 'bg-white/[0.05] text-slate-500')}>
                      {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    <span className={cn('flex-1 text-sm font-medium', done ? 'text-brand-100 line-through decoration-brand-400/40' : 'text-slate-300')}>{habit.name}</span>
                  </button>
                );
              })}
            </div>
            <Link to="/app/habits" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-violet-200">
              Open habit tracker <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Card>

          {/* Weight mini */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">{t.dashboard.weightTrend}</p>
                <h2 className="mt-1.5 text-xl font-bold">{latestWeight.toFixed(1)} <span className="text-sm font-semibold text-slate-500">kg</span></h2>
                <p className="mt-1 text-xs text-slate-500">
                  {analytics.weight.sufficient && analytics.weight.trendKgPerWeek !== null
                    ? `${analytics.weight.trendKgPerWeek > 0 ? '+' : ''}${analytics.weight.trendKgPerWeek.toFixed(1)} kg/week from ${analytics.weight.measurements} readings`
                    : 'Log 2–3 weigh-ins a week to see a trend'}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setWeightOpen(true)} aria-label="Log weight">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-3">
              <WeightChart data={analytics.weight.series} target={profile.target_weight_kg} height={150} />
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-slate-500">
              <span>Target {profile.target_weight_kg.toFixed(1)} kg</span>
              <Link to="/app/progress" className="inline-flex items-center gap-1 font-semibold text-brand-300 hover:text-brand-200">Progress <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
            </div>
          </Card>

          {/* Ask quick */}
          <Card className="relative overflow-hidden border-brand-400/15 bg-gradient-to-br from-brand-500/15 via-navy-850 to-navy-850 p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400 text-navy-950">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">{t.dashboard.askTitle}</p>
                <p className="text-[11px] text-slate-400">{t.dashboard.askSub}</p>
              </div>
            </div>
            <form onSubmit={submitQuickQuestion} className="mt-4">
              <div className="relative">
                <input
                  type="text"
                  value={quickQuestion}
                  onChange={(event) => setQuickQuestion(event.target.value)}
                  placeholder={t.dashboard.askPlaceholder}
                  className="input-base pr-12"
                  aria-label={t.dashboard.askPlaceholder}
                />
                <button type="submit" className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg bg-brand-400 text-navy-950 transition hover:bg-brand-300" aria-label="Ask FitMitra">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
              <Mic className="h-3 w-3 text-brand-400" aria-hidden="true" />
              Type here or use the mic on the Ask page.
            </div>
          </Card>
        </div>
      </div>

      {/* Weight modal */}
      <Modal open={weightOpen} onClose={() => setWeightOpen(false)} title="Log today’s weight" description="Weigh yourself in the morning, after the toilet and before food, for the most consistent trend.">
        <form onSubmit={handleWeightSubmit} className="space-y-4">
          <Input
            label="Weight"
            type="number"
            inputMode="decimal"
            step={0.1}
            min={25}
            max={350}
            value={weightValue}
            onChange={(event) => setWeightValue(event.target.value)}
            trailing={<span className="pr-3 text-xs text-slate-500">kg</span>}
            autoFocus
            required
          />
          <Input label="Note (optional)" type="text" placeholder="e.g. morning weigh-in" value={weightNote} onChange={(event) => setWeightNote(event.target.value)} maxLength={240} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setWeightOpen(false)}>Cancel</Button>
            <Button type="submit" leftIcon={<Scale className="h-4 w-4" aria-hidden="true" />}>Save weight</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
