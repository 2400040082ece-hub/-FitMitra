import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  ClipboardCheck,
  Dumbbell,
  HeartPulse,
  Home,
  Languages,
  Loader2,
  Mic,
  Salad,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  UserRound,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { Badge, Button, Input, ProgressBar, Segmented, Textarea, Toggle } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { calculateTargets } from '../lib/engines';
import { languageLabel } from '../lib/i18n';
import { cn, dietLabel, formatINR, formatNumber, goalLabel, sleep } from '../lib/utils';
import { DEFAULT_PROFILE, type ActivityLevel, type DietType, type Experience, type Goal, type Language, type Profile, type ProfileDraft, type WorkoutPlace } from '../types';

const STEPS = [
  { title: 'About you', short: 'Basics', icon: UserRound },
  { title: 'Goal & experience', short: 'Goal', icon: Target },
  { title: 'Your week', short: 'Schedule', icon: CalendarDays },
  { title: 'Your kitchen', short: 'Food', icon: Salad },
  { title: 'Review & build', short: 'Review', icon: ClipboardCheck },
];

const GOALS: { value: Goal; title: string; body: string; icon: LucideIcon }[] = [
  { value: 'lose_fat', title: 'Lose fat', body: 'A gentle calorie deficit, more protein and daily movement.', icon: TrendingDown },
  { value: 'build_muscle', title: 'Build muscle', body: 'Progressive strength training with a small calorie surplus.', icon: Dumbbell },
  { value: 'maintain', title: 'Maintain', body: 'Stay where you are with balanced meals and consistent training.', icon: Scale },
  { value: 'improve_endurance', title: 'Improve endurance', body: 'More stamina for walks, runs, cycling or sport.', icon: HeartPulse },
  { value: 'general_fitness', title: 'General fitness', body: 'Feel stronger, move better and build a durable routine.', icon: Activity },
];

const EXPERIENCE_OPTIONS: { value: Experience; label: string; body: string }[] = [
  { value: 'beginner', label: 'Beginner', body: 'New or returning after a long break' },
  { value: 'intermediate', label: 'Intermediate', body: 'Training regularly for 6+ months' },
  { value: 'advanced', label: 'Advanced', body: 'Consistent for 2+ years' },
];

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string; body: string }[] = [
  { value: 'sedentary', label: 'Sedentary', body: 'Desk job, little walking' },
  { value: 'light', label: 'Light', body: 'Some walking, 1–2 active days' },
  { value: 'moderate', label: 'Moderate', body: 'Active 3–4 days a week' },
  { value: 'active', label: 'Active', body: 'On your feet most days' },
  { value: 'very_active', label: 'Very active', body: 'Physical job or daily training' },
];

const PLACE_OPTIONS: { value: WorkoutPlace; title: string; body: string; icon: LucideIcon }[] = [
  { value: 'home', title: 'At home', body: 'Bodyweight, bands, water bottles', icon: Home },
  { value: 'gym', title: 'At the gym', body: 'Machines, dumbbells, cardio kit', icon: Building2 },
  { value: 'both', title: 'A mix of both', body: 'A gym plan with home swaps', icon: Dumbbell },
];

const DIET_OPTIONS: { value: DietType; title: string; body: string }[] = [
  { value: 'vegetarian', title: 'Vegetarian', body: 'Dairy, pulses, grains and vegetables' },
  { value: 'non_vegetarian', title: 'Non-vegetarian', body: 'Everything, including eggs, chicken and fish' },
  { value: 'eggetarian', title: 'Eggetarian', body: 'Vegetarian plus eggs' },
  { value: 'vegan', title: 'Vegan', body: 'No dairy, eggs, meat or fish' },
];

const ALLERGY_OPTIONS = ['Dairy', 'Nuts', 'Peanuts', 'Gluten', 'Egg', 'Fish', 'Legumes'];
const LIMITATION_CHIPS = ['Knee discomfort', 'Lower-back pain', 'Shoulder issue', 'Wrist pain'];

function OptionCard({
  selected,
  onClick,
  icon: Icon,
  title,
  body,
  compact = false,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: LucideIcon;
  title: string;
  body?: string;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'group relative flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition duration-200',
        selected ? 'border-brand-400/50 bg-brand-400/[0.09] shadow-[0_0_0_1px_rgba(52,211,153,0.15)]' : 'border-white/[0.08] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]',
        compact && 'p-3.5',
      )}
    >
      {Icon && (
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition', selected ? 'bg-brand-400 text-navy-950' : 'bg-white/[0.05] text-slate-400 group-hover:text-slate-200')}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={cn('block text-sm font-semibold', selected ? 'text-brand-100' : 'text-white')}>{title}</span>
        {body && <span className="mt-1 block text-xs leading-relaxed text-slate-400">{body}</span>}
      </span>
      <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition', selected ? 'border-brand-400 bg-brand-400 text-navy-950' : 'border-white/15 text-transparent')}>
        <Check className="h-3 w-3" aria-hidden="true" />
      </span>
    </button>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] py-2.5 last:border-0">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-right text-sm font-medium text-slate-200">{value}</span>
    </div>
  );
}

export function Onboarding() {
  const { profile, isOnboarded, completeOnboarding } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ProfileDraft>(() => {
    if (profile) {
      const { onboarding_completed: _ignored, ...rest } = profile;
      return rest;
    }
    return { ...DEFAULT_PROFILE };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);

  const update = (patch: Partial<ProfileDraft>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
    setErrors({});
  };

  const previewProfile: Profile = useMemo(() => ({ ...draft, onboarding_completed: true }), [draft]);
  const targets = useMemo(() => calculateTargets(previewProfile), [previewProfile]);

  if (isOnboarded) return <Navigate to="/app" replace />;

  const validateStep = (index: number): boolean => {
    const next: Record<string, string> = {};
    if (index === 0) {
      if (!Number.isFinite(draft.age) || draft.age < 18 || draft.age > 80) next.age = 'Enter an age between 18 and 80.';
      if (!Number.isFinite(draft.height_cm) || draft.height_cm < 120 || draft.height_cm > 230) next.height_cm = 'Enter a height between 120 and 230 cm.';
      if (!Number.isFinite(draft.weight_kg) || draft.weight_kg < 35 || draft.weight_kg > 300) next.weight_kg = 'Enter a weight between 35 and 300 kg.';
      if (!Number.isFinite(draft.target_weight_kg) || draft.target_weight_kg < 35 || draft.target_weight_kg > 300) next.target_weight_kg = 'Enter a target weight between 35 and 300 kg.';
    }
    if (index === 2) {
      if (draft.workout_days_per_week < 1 || draft.workout_days_per_week > 7) next.workout_days_per_week = 'Choose between 1 and 7 days.';
      if (draft.available_minutes < 15 || draft.available_minutes > 120) next.available_minutes = 'Choose between 15 and 120 minutes.';
    }
    if (index === 3) {
      if (draft.budget_monthly_inr < 1500 || draft.budget_monthly_inr > 50000) next.budget_monthly_inr = 'Enter a monthly food budget between ₹1,500 and ₹50,000.';
      if (draft.meals_per_day < 3 || draft.meals_per_day > 6) next.meals_per_day = 'Choose between 3 and 6 meals.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((previous) => Math.min(STEPS.length - 1, previous + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setErrors({});
    setStep((previous) => Math.max(0, previous - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerate = async () => {
    if (!validateStep(0) || !validateStep(2) || !validateStep(3)) return;
    setGenerating(true);
    setGenerationStep(0);
    const messages = ['Reading your profile', 'Building your training week', 'Balancing your plate', 'Adding coach notes'];
    for (let i = 0; i < messages.length; i += 1) {
      setGenerationStep(i);
      await sleep(i === 0 ? 550 : 380);
    }
    completeOnboarding(draft);
    toast('Your workout and meal plans are ready.', 'success');
    navigate('/app', { replace: true });
  };

  const toggleAllergy = (value: string) => {
    const exists = draft.allergies.some((item) => item.toLowerCase() === value.toLowerCase());
    update({ allergies: exists ? draft.allergies.filter((item) => item.toLowerCase() !== value.toLowerCase()) : [...draft.allergies, value] });
  };

  const addLimitation = (value: string) => {
    const current = draft.workout_limitations.trim();
    if (current.toLowerCase().includes(value.toLowerCase())) return;
    update({ workout_limitations: current ? `${current}; ${value}` : value });
  };

  const numeric = (value: string) => (value === '' ? NaN : Number(value));

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/[0.06] bg-navy-950/70 backdrop-blur-xl">
        <div className="section-pad flex h-[72px] items-center justify-between gap-4">
          <Logo to="/" />
          <div className="flex items-center gap-3">
            <Badge tone="amber" dot className="hidden sm:inline-flex">
              Onboarding · demo data
            </Badge>
            <span className="text-xs text-slate-500">Step {step + 1} of {STEPS.length}</span>
          </div>
        </div>
      </header>

      <main className="section-pad grid gap-8 py-8 lg:grid-cols-[280px_1fr] lg:gap-12 lg:py-12">
        {/* Step rail */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-5">
            <p className="eyebrow">Personalised onboarding</p>
            <h1 className="mt-3 text-balance font-display text-3xl font-extrabold leading-tight">Let’s build your week.</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">Five short steps. Everything stays in this browser in the Day 1 prototype.</p>
          </div>
          <div className="mb-5 lg:hidden">
            <ProgressBar value={step + 1} max={STEPS.length} />
          </div>
          <ol className="hidden space-y-1.5 lg:block">
            {STEPS.map((item, index) => {
              const Icon = item.icon;
              const active = index === step;
              const done = index < step;
              return (
                <li key={item.title}>
                  <button
                    type="button"
                    onClick={() => {
                      if (index < step) setStep(index);
                    }}
                    disabled={index > step}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition',
                      active ? 'border-brand-400/25 bg-brand-400/[0.08]' : done ? 'border-transparent hover:bg-white/[0.04]' : 'border-transparent opacity-55',
                    )}
                  >
                    <span className={cn('flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold', active ? 'bg-brand-400 text-navy-950' : done ? 'bg-brand-400/15 text-brand-300' : 'bg-white/[0.05] text-slate-500')}>
                      {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    <span>
                      <span className={cn('block text-sm font-semibold', active ? 'text-white' : 'text-slate-300')}>{item.title}</span>
                      <span className="text-[10px] uppercase tracking-wider text-slate-600">Step {index + 1}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-6 hidden items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5 lg:flex">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-slate-500">FitMitra gives general guidance, not medical advice. You can change any answer later in Profile.</p>
          </div>
        </aside>

        {/* Form card */}
        <section className="card relative overflow-hidden p-5 sm:p-7 lg:p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-400">{STEPS[step].short}</p>
              <h2 className="mt-1.5 text-2xl font-bold">{STEPS[step].title}</h2>
            </div>
            <span className="hidden h-12 w-12 items-center justify-center rounded-2xl bg-brand-400/10 text-brand-300 sm:flex">
              {(() => {
                const Icon = STEPS[step].icon;
                return <Icon className="h-5 w-5" aria-hidden="true" />;
              })()}
            </span>
          </div>

          {step === 0 && (
            <div className="space-y-6">
              <p className="text-sm leading-relaxed text-slate-400">We use these numbers to estimate your energy needs. They are starting points, not a diagnosis.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Age"
                  type="number"
                  inputMode="numeric"
                  min={18}
                  max={80}
                  value={Number.isFinite(draft.age) ? draft.age : ''}
                  onChange={(event) => update({ age: numeric(event.target.value) })}
                  error={errors.age}
                  hint="FitMitra is designed for adults (18+)."
                  trailing={<span className="pr-3 text-xs text-slate-500">years</span>}
                />
                <div>
                  <span className="label-base">Gender</span>
                  <Segmented
                    ariaLabel="Gender"
                    value={draft.gender}
                    onChange={(value) => update({ gender: value })}
                    options={[
                      { value: 'male', label: 'Male' },
                      { value: 'female', label: 'Female' },
                      { value: 'other', label: 'Prefer not to say' },
                    ]}
                    className="w-full"
                  />
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">Used only for the calorie estimate; “prefer not to say” uses a midpoint.</p>
                </div>
                <Input
                  label="Height"
                  type="number"
                  inputMode="decimal"
                  min={120}
                  max={230}
                  value={Number.isFinite(draft.height_cm) ? draft.height_cm : ''}
                  onChange={(event) => update({ height_cm: numeric(event.target.value) })}
                  error={errors.height_cm}
                  trailing={<span className="pr-3 text-xs text-slate-500">cm</span>}
                />
                <Input
                  label="Current weight"
                  type="number"
                  inputMode="decimal"
                  min={35}
                  max={300}
                  step={0.1}
                  value={Number.isFinite(draft.weight_kg) ? draft.weight_kg : ''}
                  onChange={(event) => update({ weight_kg: numeric(event.target.value) })}
                  error={errors.weight_kg}
                  trailing={<span className="pr-3 text-xs text-slate-500">kg</span>}
                />
                <Input
                  label="Target weight"
                  type="number"
                  inputMode="decimal"
                  min={35}
                  max={300}
                  step={0.1}
                  value={Number.isFinite(draft.target_weight_kg) ? draft.target_weight_kg : ''}
                  onChange={(event) => update({ target_weight_kg: numeric(event.target.value) })}
                  error={errors.target_weight_kg}
                  hint="A direction, not a deadline. You can change this any time."
                  trailing={<span className="pr-3 text-xs text-slate-500">kg</span>}
                />
                <div className="card-soft flex flex-col justify-center p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Estimated BMI</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-extrabold text-white">{targets.bmi}</span>
                    <Badge tone={targets.bmi_category === 'healthy' ? 'brand' : targets.bmi_category === 'underweight' ? 'amber' : 'sky'}>{targets.bmi_category}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Asian-Indian BMI categories. BMI is a rough screen, not a full health picture.</p>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-7">
              <div>
                <p className="label-base">What is your main goal?</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {GOALS.map((goal) => (
                    <OptionCard key={goal.value} selected={draft.goal === goal.value} onClick={() => update({ goal: goal.value })} icon={goal.icon} title={goal.title} body={goal.body} />
                  ))}
                </div>
              </div>
              <div>
                <p className="label-base">How much training experience do you have?</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {EXPERIENCE_OPTIONS.map((option) => (
                    <OptionCard key={option.value} selected={draft.experience === option.value} onClick={() => update({ experience: option.value })} title={option.label} body={option.body} compact />
                  ))}
                </div>
              </div>
              <div>
                <p className="label-base">How active is a normal day?</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {ACTIVITY_OPTIONS.map((option) => (
                    <OptionCard key={option.value} selected={draft.activity_level === option.value} onClick={() => update({ activity_level: option.value })} title={option.label} body={option.body} compact />
                  ))}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">Be honest — overestimating activity is the most common reason a calorie target feels wrong.</p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-7">
              <div>
                <p className="label-base">Where will you usually work out?</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {PLACE_OPTIONS.map((option) => (
                    <OptionCard key={option.value} selected={draft.workout_place === option.value} onClick={() => update({ workout_place: option.value })} icon={option.icon} title={option.title} body={option.body} compact />
                  ))}
                </div>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="card-soft p-4">
                  <div className="flex items-baseline justify-between">
                    <label htmlFor="days-range" className="text-sm font-semibold text-white">Days per week</label>
                    <span className="font-display text-2xl font-bold text-brand-300">{draft.workout_days_per_week}</span>
                  </div>
                  <input id="days-range" type="range" min={1} max={7} step={1} value={draft.workout_days_per_week} onChange={(event) => update({ workout_days_per_week: Number(event.target.value) })} className="mt-4 w-full" />
                  <div className="mt-1 flex justify-between text-[10px] text-slate-600">
                    {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                      <span key={day}>{day}</span>
                    ))}
                  </div>
                  {errors.workout_days_per_week && <p className="mt-2 text-xs text-rose-300">{errors.workout_days_per_week}</p>}
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">Rest days are part of the plan. Start with 3–4 if you are unsure.</p>
                </div>
                <div className="card-soft p-4">
                  <div className="flex items-baseline justify-between">
                    <label htmlFor="minutes-range" className="text-sm font-semibold text-white">Time per session</label>
                    <span className="font-display text-2xl font-bold text-brand-300">{draft.available_minutes} <span className="text-xs font-semibold text-slate-500">min</span></span>
                  </div>
                  <input id="minutes-range" type="range" min={15} max={90} step={5} value={draft.available_minutes} onChange={(event) => update({ available_minutes: Number(event.target.value) })} className="mt-4 w-full" />
                  <div className="mt-1 flex justify-between text-[10px] text-slate-600">
                    <span>15</span>
                    <span>30</span>
                    <span>45</span>
                    <span>60</span>
                    <span>90</span>
                  </div>
                  {errors.available_minutes && <p className="mt-2 text-xs text-rose-300">{errors.available_minutes}</p>}
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">A focused 30-minute session is plenty. We will fit the exercises to your time.</p>
                </div>
              </div>
              <div>
                <Textarea
                  label="Any workout limitations? (optional)"
                  placeholder="e.g. Mild knee discomfort with jumping, old shoulder injury…"
                  value={draft.workout_limitations}
                  onChange={(event) => update({ workout_limitations: event.target.value })}
                  hint="We use this to avoid exercises that commonly aggravate the area. It is not a diagnosis."
                  maxLength={400}
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {LIMITATION_CHIPS.map((chip) => (
                    <button key={chip} type="button" onClick={() => addLimitation(chip)} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-brand-400/30 hover:text-brand-200">
                      + {chip}
                    </button>
                  ))}
                  {draft.workout_limitations && (
                    <button type="button" onClick={() => update({ workout_limitations: '' })} className="rounded-full px-3 py-1.5 text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-rose-300 hover:underline">
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/15 bg-amber-400/[0.05] p-4">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-amber-100/70">If you have a medical condition, are pregnant or have been told to avoid certain exercises, please check this plan with your doctor before starting.</p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-7">
              <div>
                <p className="label-base">What do you eat?</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {DIET_OPTIONS.map((option) => (
                    <OptionCard key={option.value} selected={draft.diet_type === option.value} onClick={() => update({ diet_type: option.value })} title={option.title} body={option.body} compact />
                  ))}
                </div>
              </div>
              <div>
                <p className="label-base">Any food allergies? Select all that apply.</p>
                <div className="flex flex-wrap gap-2">
                  {ALLERGY_OPTIONS.map((allergy) => {
                    const selected = draft.allergies.some((item) => item.toLowerCase() === allergy.toLowerCase());
                    return (
                      <button
                        key={allergy}
                        type="button"
                        onClick={() => toggleAllergy(allergy)}
                        aria-pressed={selected}
                        className={cn('rounded-full border px-3.5 py-2 text-xs font-semibold transition', selected ? 'border-rose-400/40 bg-rose-400/15 text-rose-200' : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/20')}
                      >
                        {selected ? '✓ ' : '+ '}
                        {allergy}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">We remove foods containing the allergens you select and swap in compatible options.</p>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="card-soft p-4">
                  <div className="flex items-baseline justify-between">
                    <label htmlFor="budget-range" className="text-sm font-semibold text-white">Monthly food budget</label>
                    <span className="font-display text-xl font-bold text-brand-300">{formatINR(draft.budget_monthly_inr)}</span>
                  </div>
                  <input id="budget-range" type="range" min={1500} max={25000} step={500} value={draft.budget_monthly_inr} onChange={(event) => update({ budget_monthly_inr: Number(event.target.value) })} className="mt-4 w-full" />
                  <div className="mt-1 flex justify-between text-[10px] text-slate-600">
                    <span>₹1,500</span>
                    <span>₹10,000</span>
                    <span>₹25,000</span>
                  </div>
                  {errors.budget_monthly_inr && <p className="mt-2 text-xs text-rose-300">{errors.budget_monthly_inr}</p>}
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">That is about <span className="font-semibold text-slate-300">{formatINR(draft.budget_monthly_inr / 30)} per day</span>. We choose foods that fit.</p>
                </div>
                <div className="card-soft p-4">
                  <p className="text-sm font-semibold text-white">Meals per day</p>
                  <Segmented
                    ariaLabel="Meals per day"
                    value={String(draft.meals_per_day)}
                    onChange={(value) => update({ meals_per_day: Number(value) })}
                    options={[
                      { value: '3', label: '3' },
                      { value: '4', label: '4' },
                      { value: '5', label: '5' },
                      { value: '6', label: '6' },
                    ]}
                    className="mt-3 w-full"
                  />
                  {errors.meals_per_day && <p className="mt-2 text-xs text-rose-300">{errors.meals_per_day}</p>}
                  <p className="mt-3 text-xs leading-relaxed text-slate-500">Three main meals plus a snack is the most common. Choose what fits your day.</p>
                </div>
              </div>
              <div>
                <p className="label-base">Medical notes (optional, private to this browser)</p>
                <Textarea placeholder="e.g. Type 2 diabetes, thyroid condition, pregnancy…" value={draft.medical_notes} onChange={(event) => update({ medical_notes: event.target.value })} hint="We will show a reminder to review your plan with a clinician. FitMitra does not diagnose or treat conditions." maxLength={400} />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-7">
              <p className="text-sm leading-relaxed text-slate-400">Here is what FitMitra will use to build your week. You can change everything later.</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="card-soft p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300"><Dumbbell className="h-4 w-4" aria-hidden="true" /></span>
                    <p className="text-sm font-semibold text-white">Your training week</p>
                  </div>
                  <div className="mt-3">
                    <SummaryRow label="Goal" value={goalLabel(draft.goal)} />
                    <SummaryRow label="Experience" value={draft.experience} />
                    <SummaryRow label="Where" value={draft.workout_place === 'both' ? 'Gym plan + home swaps' : draft.workout_place === 'home' ? 'At home' : 'At the gym'} />
                    <SummaryRow label="Schedule" value={`${draft.workout_days_per_week} days × ${draft.available_minutes} min`} />
                    <SummaryRow label="Limitations" value={draft.workout_limitations || 'None shared'} />
                  </div>
                </div>
                <div className="card-soft p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><Utensils className="h-4 w-4" aria-hidden="true" /></span>
                    <p className="text-sm font-semibold text-white">Your plate</p>
                  </div>
                  <div className="mt-3">
                    <SummaryRow label="Food style" value={dietLabel(draft.diet_type)} />
                    <SummaryRow label="Allergies" value={draft.allergies.length ? draft.allergies.join(', ') : 'None'} />
                    <SummaryRow label="Meals" value={`${draft.meals_per_day} per day`} />
                    <SummaryRow label="Budget" value={`${formatINR(draft.budget_monthly_inr)}/month · ${formatINR(draft.budget_monthly_inr / 30)}/day`} />
                    <SummaryRow label="Medical notes" value={draft.medical_notes ? 'Shared — review with a clinician' : 'None shared'} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-brand-400/20 bg-brand-400/[0.06] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">Estimated daily targets</p>
                    <p className="mt-1 text-sm text-slate-300">A starting point based on the Mifflin-St Jeor estimate.</p>
                  </div>
                  <Badge tone="brand">Personalised</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['Calories', formatNumber(targets.target_calories), 'kcal'],
                    ['Protein', `${targets.protein_g}`, 'g'],
                    ['Carbs', `${targets.carbs_g}`, 'g'],
                    ['Fat', `${targets.fat_g}`, 'g'],
                  ].map(([label, value, unit]) => (
                    <div key={label} className="rounded-xl bg-navy-900/50 px-3 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
                      <p className="mt-0.5 font-display text-xl font-bold text-white">{value} <span className="text-[10px] font-semibold text-slate-500">{unit}</span></p>
                    </div>
                  ))}
                </div>
                {targets.safety_flags.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {targets.safety_flags.map((flag) => (
                      <p key={flag} className="flex items-start gap-2 text-xs leading-relaxed text-amber-100/80">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                        {flag}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="card-soft p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white"><Languages className="h-4 w-4 text-brand-300" aria-hidden="true" /> Coach language</div>
                  <Segmented
                    ariaLabel="Coach language"
                    value={draft.preferred_language}
                    onChange={(value) => update({ preferred_language: value as Language })}
                    options={[
                      { value: 'en', label: 'English' },
                      { value: 'te', label: 'తెలుగు' },
                      { value: 'hi', label: 'हिंदी' },
                    ]}
                    className="mt-3 w-full"
                  />
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">The navigation and Ask FitMitra will use {languageLabel(draft.preferred_language)}.</p>
                </div>
                <div className="card-soft p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white"><Mic className="h-4 w-4 text-brand-300" aria-hidden="true" /> Voice replies</div>
                  <div className="mt-3">
                    <Toggle checked={draft.voice_enabled} onChange={(checked) => update({ voice_enabled: checked })} label="Read answers aloud" description="Uses your browser’s speech engine in this Day 1 prototype." />
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-slate-400">When you tap the button below, FitMitra generates a 7-day workout plan and an Indian meal plan in your browser. Nothing is sent anywhere in Day 1.</p>
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Button type="button" variant="ghost" onClick={goBack} disabled={step === 0 || generating} leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>
              Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={goNext} rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                Continue
              </Button>
            ) : (
              <Button type="button" size="lg" onClick={handleGenerate} loading={generating} leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}>
                {generating ? 'Building your week…' : 'Generate my plan'}
              </Button>
            )}
          </div>

          {generating && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-3xl bg-navy-900/95 p-6 text-center backdrop-blur-xl" role="status" aria-live="polite">
              <div className="relative flex h-20 w-20 items-center justify-center">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand-400/30" aria-hidden="true" />
                <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-400 text-navy-950">
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-5 text-xl font-bold">Building your week</h3>
              <p className="mt-2 text-sm text-slate-400">{['Reading your profile', 'Building your training week', 'Balancing your plate', 'Adding coach notes'][generationStep]}…</p>
              <div className="mt-5 w-full max-w-xs">
                <ProgressBar value={generationStep + 1} max={4} />
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
