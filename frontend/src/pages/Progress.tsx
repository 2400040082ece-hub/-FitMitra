import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Egg,
  HeartPulse,
  Info,
  ListChecks,
  Plus,
  RefreshCw,
  Scale,
  Target,
  Trophy,
} from 'lucide-react';
import { HabitHeatmap, NutritionChart, RecoveryChart, WeightChart, WorkoutChart } from '../components/Charts';
import { Badge, Button, Card, Input, Modal, PageHeader, ProgressBar, Segmented } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { computeAnalytics, type Recommendation } from '../lib/analytics';
import { formatDate, todayISO } from '../lib/dates';
import { cn, formatNumber, sleep } from '../lib/utils';

const RANGE_OPTIONS = [
  { value: '7', label: '7 days' },
  { value: '14', label: '14 days' },
  { value: '30', label: '30 days' },
];

const CATEGORY_TONES: Record<Recommendation['category'], 'brand' | 'amber' | 'sky' | 'rose' | 'slate' | 'violet'> = {
  workout: 'brand',
  nutrition: 'amber',
  habit: 'violet',
  recovery: 'sky',
  weight: 'brand',
  start: 'slate',
};

const PRIORITY_TONES: Record<Recommendation['priority'], 'rose' | 'amber' | 'brand'> = {
  high: 'rose',
  medium: 'amber',
  low: 'brand',
};

export function Progress() {
  const { data, profile, t, addWeight } = useApp();
  const { toast } = useToast();
  const today = todayISO();
  const [rangeDays, setRangeDays] = useState(14);
  const [refreshTick, setRefreshTick] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [weightOpen, setWeightOpen] = useState(false);
  const [weightValue, setWeightValue] = useState('');
  const [weightNote, setWeightNote] = useState('');

  const analytics = useMemo(() => computeAnalytics(data, rangeDays, today), [data, rangeDays, today, refreshTick]);
  const latestWeight = analytics.weight.current ?? profile?.weight_kg ?? 0;

  if (!profile) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-bold">No profile yet</h1>
        <p className="mt-2 text-sm text-slate-400">Complete onboarding to see your progress analytics.</p>
      </Card>
    );
  }

  const openWeightModal = () => {
    setWeightValue(String(latestWeight || profile.weight_kg));
    setWeightNote('');
    setWeightOpen(true);
  };

  const handleWeightSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = Number(weightValue);
    if (!Number.isFinite(value) || value < 25 || value > 350) {
      toast('Enter a weight between 25 and 350 kg.', 'error');
      return;
    }
    addWeight(value, weightNote, today);
    toast('Weight saved. Trends use multiple readings — never one day.', 'success');
    setWeightOpen(false);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await sleep(550);
    setRefreshTick((tick) => tick + 1);
    setRefreshing(false);
    toast('Recommendations refreshed from your latest logs.', 'success');
  };

  const trendLabel = analytics.weight.sufficient && analytics.weight.trendKgPerWeek !== null
    ? `${analytics.weight.trendKgPerWeek > 0 ? '+' : ''}${analytics.weight.trendKgPerWeek.toFixed(1)} kg/week`
    : 'Not enough data';

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.progress.title}
        subtitle={t.progress.subtitle}
        eyebrow="Your trends"
        actions={
          <>
            <Segmented ariaLabel="Date range" size="sm" value={String(rangeDays)} onChange={(value) => setRangeDays(Number(value))} options={RANGE_OPTIONS} />
            <Button onClick={openWeightModal} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Log weight</Button>
          </>
        }
      />

      {!analytics.hasEnoughData && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-sky-400/20 bg-sky-400/[0.06] p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-sky-100/75">Your charts will get sharper as you log. For now, the demo account has 21 days of realistic history; a new account starts empty and builds from today.</p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          { label: 'Workout consistency', value: `${analytics.workouts.consistencyPct}%`, sub: `${analytics.workouts.completed} of about ${Math.round(analytics.workouts.target)} sessions`, icon: Dumbbell, tone: 'brand' as const, bar: <ProgressBar value={analytics.workouts.consistencyPct} max={100} tone="brand" /> },
          { label: 'Weight trend', value: trendLabel, sub: analytics.weight.sufficient ? `${analytics.weight.measurements} weigh-ins in 30 days` : 'Need 3+ weigh-ins across 7 days', icon: Scale, tone: 'sky' as const, bar: <ProgressBar value={analytics.weight.sufficient ? Math.min(100, Math.abs(analytics.weight.trendKgPerWeek ?? 0) * 100) : 0} max={100} tone="sky" /> },
          { label: 'Protein adherence', value: `${analytics.nutrition.proteinAdherencePct}%`, sub: analytics.nutrition.loggedDays ? `Avg ${analytics.nutrition.avgProtein} g on ${analytics.nutrition.loggedDays} logged days` : 'No meals logged yet', icon: Egg, tone: 'amber' as const, bar: <ProgressBar value={analytics.nutrition.proteinAdherencePct} max={100} tone="amber" /> },
          { label: 'Habit completion', value: `${analytics.habits.completionPct}%`, sub: `${analytics.habits.completed} of ${analytics.habits.possible} possible ticks`, icon: ListChecks, tone: 'violet' as const, bar: <ProgressBar value={analytics.habits.completionPct} max={100} tone="violet" /> },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{item.label}</p>
                  <p className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">{item.value}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{item.sub}</p>
                </div>
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', { brand: 'bg-brand-400/10 text-brand-300', sky: 'bg-sky-400/10 text-sky-300', amber: 'bg-amber-400/10 text-amber-300', violet: 'bg-violet-400/10 text-violet-300' }[item.tone])}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3.5">{item.bar}</div>
            </Card>
          );
        })}
      </div>

      {/* Weight + weekly summary */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="p-5 sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">Weight trend</p>
              <h2 className="mt-1.5 text-xl font-bold">{latestWeight.toFixed(1)} <span className="text-sm font-semibold text-slate-500">kg now</span></h2>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.weight.changeKg !== null ? `${analytics.weight.changeKg > 0 ? '+' : ''}${analytics.weight.changeKg.toFixed(1)} kg over ${rangeDays} days · ` : ''}
                {analytics.weight.sufficient ? `trend ${trendLabel} from ${analytics.weight.measurements} readings` : 'Log 3+ weigh-ins across 7 days to see a trend'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="slate"><Target className="h-3 w-3" aria-hidden="true" /> Target {profile.target_weight_kg.toFixed(1)} kg</Badge>
              <Button variant="secondary" size="sm" onClick={openWeightModal} leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}>Add weigh-in</Button>
            </div>
          </div>
          <div className="mt-4">
            <WeightChart data={analytics.weight.series} target={profile.target_weight_kg} height={240} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
            {analytics.weight.series.slice(-4).reverse().map((point) => (
              <span key={point.date} className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.025] px-2.5 py-1 text-[10px] font-medium text-slate-400">
                {formatDate(point.date, { day: 'numeric', month: 'short' })} · <span className="font-semibold text-slate-200">{point.weightKg.toFixed(1)} kg</span>
              </span>
            ))}
          </div>
        </Card>

        <Card className="relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-brand-500/10 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300"><Trophy className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">Weekly summary</p>
                <p className="text-[11px] text-slate-500">{formatDate(analytics.startDate, { day: 'numeric', month: 'short' })} – {formatDate(analytics.endDate, { day: 'numeric', month: 'short' })}</p>
              </div>
            </div>
            <h2 className="mt-4 text-balance text-xl font-bold leading-snug">{analytics.weeklySummary.headline}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{analytics.weeklySummary.body}</p>
            {analytics.weeklySummary.wins.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-4">
                {analytics.weeklySummary.wins.map((win) => (
                  <p key={win} className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-400" aria-hidden="true" />
                    {win}
                  </p>
                ))}
              </div>
            )}
            <p className="mt-4 text-[10px] leading-relaxed text-slate-600">Summaries describe your logs; they are not a medical assessment.</p>
          </div>
        </Card>
      </div>

      {/* Nutrition + recovery */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="p-5 sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">Nutrition adherence</p>
              <h2 className="mt-1.5 text-xl font-bold">Calories & protein, day by day</h2>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.nutrition.loggedDays > 0 ? `Avg ${formatNumber(analytics.nutrition.avgCalories)} kcal and ${analytics.nutrition.avgProtein} g protein on ${analytics.nutrition.loggedDays} logged days` : 'No meals logged in this range yet'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="brand">Calories {analytics.nutrition.calorieAdherencePct}%</Badge>
              <Badge tone="amber">Protein {analytics.nutrition.proteinAdherencePct}%</Badge>
            </div>
          </div>
          <div className="mt-4">
            <NutritionChart data={analytics.nutrition.series} height={250} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-brand-500" aria-hidden="true" /> Calories (left axis)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-amber-400" aria-hidden="true" /> Protein (right axis)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-px w-4 border-t border-dashed border-amber-400" aria-hidden="true" /> Calorie target</span>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300">Recovery</p>
              <h2 className="mt-1.5 text-xl font-bold">{analytics.recovery.latestScore !== null ? `${analytics.recovery.latestScore}/100` : 'No check-in'}</h2>
              <p className="mt-1 text-xs text-slate-500">{analytics.recovery.avgScore !== null ? `Average ${analytics.recovery.avgScore}/100 in this range` : 'Complete a 30-second check-in to start'}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300"><HeartPulse className="h-4 w-4" aria-hidden="true" /></span>
          </div>
          <div className="mt-3">
            <RecoveryChart data={analytics.recovery.series} height={200} />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-slate-500">
            <span>Green ≥ 80 · red &lt; 45</span>
            <Link to="/app/recovery" className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200">Check in <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
          </div>
        </Card>
      </div>

      {/* Workout + habits */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">Workout minutes</p>
              <h2 className="mt-1.5 text-xl font-bold">{analytics.workouts.minutes} active minutes</h2>
              <p className="mt-1 text-xs text-slate-500">{analytics.workouts.completed} sessions · ~{formatNumber(analytics.workouts.caloriesBurned)} kcal estimated burn</p>
            </div>
            <Badge tone="brand">{analytics.workouts.streakWeeks > 0 ? `${analytics.workouts.streakWeeks}-week streak` : 'No streak yet'}</Badge>
          </div>
          <div className="mt-4">
            <WorkoutChart data={analytics.workouts.series} height={210} />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-slate-500">
            <span>{analytics.workouts.completedThisWeek} of {analytics.workouts.targetThisWeek} sessions this week</span>
            <Link to="/app/workouts" className="inline-flex items-center gap-1 font-semibold text-brand-300 hover:text-brand-200">Workout planner <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-300">Habit heatmap</p>
              <h2 className="mt-1.5 text-xl font-bold">{analytics.habits.completionPct}% completed</h2>
              <p className="mt-1 text-xs text-slate-500">Number inside each square = habits done that day</p>
            </div>
            <Badge tone="violet">{analytics.habits.completed} ticks</Badge>
          </div>
          <div className="mt-5">
            <HabitHeatmap data={analytics.habits.series} />
          </div>
          {analytics.habits.missed.length > 0 && (
            <div className="mt-5 rounded-2xl border border-violet-400/15 bg-violet-400/[0.05] p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-violet-300">Slips most often</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{analytics.habits.missed.slice(0, 3).map((habit) => `${habit.name} (${habit.completionPct}%)`).join(' · ')}</p>
            </div>
          )}
          <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-slate-500">
            <span>{analytics.habits.completed} of {analytics.habits.possible} possible ticks</span>
            <Link to="/app/habits" className="inline-flex items-center gap-1 font-semibold text-violet-300 hover:text-violet-200">Habit tracker <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
          </div>
        </Card>
      </div>

      {/* Recommendations */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">Adaptive recommendations</p>
            <h2 className="mt-1.5 text-2xl font-bold">One achievable change at a time</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">Generated from your last {rangeDays} days. We never change your plan from a single measurement; each suggestion shows the evidence behind it.</p>
          </div>
          <Button variant="secondary" onClick={() => void handleRefresh()} loading={refreshing} leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
            Refresh recommendations
          </Button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {analytics.recommendations.map((recommendation) => (
            <article key={recommendation.id} className="card-soft flex flex-col p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone={CATEGORY_TONES[recommendation.category]}>{recommendation.category}</Badge>
                <Badge tone={PRIORITY_TONES[recommendation.priority]}>{recommendation.priority} priority</Badge>
              </div>
              <h3 className="mt-3 text-base font-bold leading-snug">{recommendation.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{recommendation.body}</p>
              <p className="mt-3 border-t border-white/[0.06] pt-3 text-[11px] leading-relaxed text-slate-500">Evidence: {recommendation.evidence}</p>
            </article>
          ))}
        </div>
      </Card>

      {/* Weight modal */}
      <Modal open={weightOpen} onClose={() => setWeightOpen(false)} title="Log today’s weight" description="Morning, after the toilet and before food gives the most consistent trend. One reading is never used to change your plan.">
        <form onSubmit={handleWeightSubmit} className="space-y-4">
          <Input label="Weight" type="number" inputMode="decimal" step={0.1} min={25} max={350} value={weightValue} onChange={(event) => setWeightValue(event.target.value)} trailing={<span className="pr-3 text-xs text-slate-500">kg</span>} autoFocus required />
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
