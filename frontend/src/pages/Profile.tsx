import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Dumbbell,
  Info,
  Languages,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  ShieldCheck,
  Target,
  Utensils,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, PageHeader, Segmented, Select, Textarea, Toggle } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { DEMO_PROFILE } from '../data/seed';
import { calculateTargets } from '../lib/engines';
import { languageLabel } from '../lib/i18n';
import { cn, dietLabel, formatINR, formatNumber, goalLabel, initials } from '../lib/utils';
import { DEFAULT_PROFILE, type ActivityLevel, type DietType, type Experience, type Gender, type Goal, type Language, type Profile, type WorkoutPlace } from '../types';

const GOAL_OPTIONS: { value: Goal; label: string }[] = [
  { value: 'lose_fat', label: 'Lose fat' },
  { value: 'build_muscle', label: 'Build muscle' },
  { value: 'maintain', label: 'Maintain' },
  { value: 'improve_endurance', label: 'Improve endurance' },
  { value: 'general_fitness', label: 'General fitness' },
];
const EXPERIENCE_OPTIONS: { value: Experience; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];
const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'Sedentary — desk job, little walking' },
  { value: 'light', label: 'Light — some walking, 1–2 active days' },
  { value: 'moderate', label: 'Moderate — active 3–4 days a week' },
  { value: 'active', label: 'Active — on your feet most days' },
  { value: 'very_active', label: 'Very active — physical job or daily training' },
];
const PLACE_OPTIONS: { value: WorkoutPlace; label: string }[] = [
  { value: 'home', label: 'At home' },
  { value: 'gym', label: 'At the gym' },
  { value: 'both', label: 'A mix of both' },
];
const DIET_OPTIONS: { value: DietType; label: string }[] = [
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'non_vegetarian', label: 'Non-vegetarian' },
  { value: 'eggetarian', label: 'Eggetarian' },
  { value: 'vegan', label: 'Vegan' },
];
const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Prefer not to say' },
];
const ALLERGY_OPTIONS = ['Dairy', 'Nuts', 'Peanuts', 'Gluten', 'Egg', 'Fish', 'Legumes'];

function FieldCard({ icon, title, subtitle, children }: { icon: ReactNode; title: string; subtitle: string; children: ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-400/10 text-brand-300">{icon}</span>
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{subtitle}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}

export function Profile() {
  const { profile, currentUser, t, updateProfile, saveProfileAndRegenerate, resetDemo, logout } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Profile>(() => profile ?? { ...DEFAULT_PROFILE, onboarding_completed: true });
  const [resetOpen, setResetOpen] = useState(false);

  const targets = useMemo(() => calculateTargets(draft), [draft]);

  if (!profile || !currentUser) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-bold">No profile loaded</h1>
        <p className="mt-2 text-sm text-slate-400">Sign in or complete onboarding to manage your profile.</p>
      </Card>
    );
  }

  const update = (patch: Partial<Profile>) => setDraft((previous) => ({ ...previous, ...patch }));

  const validate = (): string | null => {
    if (!Number.isFinite(draft.age) || draft.age < 18 || draft.age > 80) return 'Age must be between 18 and 80.';
    if (!Number.isFinite(draft.height_cm) || draft.height_cm < 120 || draft.height_cm > 230) return 'Height must be between 120 and 230 cm.';
    if (!Number.isFinite(draft.weight_kg) || draft.weight_kg < 35 || draft.weight_kg > 300) return 'Weight must be between 35 and 300 kg.';
    if (!Number.isFinite(draft.target_weight_kg) || draft.target_weight_kg < 35 || draft.target_weight_kg > 300) return 'Target weight must be between 35 and 300 kg.';
    if (draft.workout_days_per_week < 1 || draft.workout_days_per_week > 7) return 'Workout days must be between 1 and 7.';
    if (draft.available_minutes < 15 || draft.available_minutes > 120) return 'Session time must be between 15 and 120 minutes.';
    if (draft.budget_monthly_inr < 1500 || draft.budget_monthly_inr > 50000) return 'Monthly food budget must be between ₹1,500 and ₹50,000.';
    if (draft.meals_per_day < 3 || draft.meals_per_day > 6) return 'Meals per day must be between 3 and 6.';
    return null;
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = validate();
    if (error) {
      toast(error, 'error');
      return;
    }
    updateProfile({ ...draft, onboarding_completed: true });
    toast('Profile saved. Your targets are updated; regenerate plans to apply the changes to your week and meals.', 'success');
  };

  const handleSaveAndRegenerate = () => {
    const error = validate();
    if (error) {
      toast(error, 'error');
      return;
    }
    saveProfileAndRegenerate({ ...draft, onboarding_completed: true });
    toast('Profile saved and both plans regenerated around your new context.', 'success');
  };

  const toggleAllergy = (value: string) => {
    const exists = draft.allergies.some((item) => item.toLowerCase() === value.toLowerCase());
    update({ allergies: exists ? draft.allergies.filter((item) => item.toLowerCase() !== value.toLowerCase()) : [...draft.allergies, value] });
  };

  const handleReset = () => {
    resetDemo();
    setDraft({ ...DEMO_PROFILE });
    setResetOpen(false);
    toast('Demo data reset to today’s seeded state.', 'success');
  };

  const handleLogout = () => {
    logout();
    toast('You have been logged out.', 'info');
    navigate('/');
  };

  const numeric = (value: string) => (value === '' ? NaN : Number(value));
  const memberSince = new Date(currentUser.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <PageHeader title={t.profile.title} subtitle={t.profile.subtitle} eyebrow="Account & preferences" actions={<Badge tone={currentUser.isDemo ? 'amber' : 'brand'} dot>{currentUser.isDemo ? 'Demo account' : 'Standard account'}</Badge>} />

      {/* Profile summary */}
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-brand-500/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 font-display text-xl font-extrabold text-navy-950">
              {initials(currentUser.name)}
              {currentUser.isDemo && <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-navy-850 bg-amber-400" aria-hidden="true" />}
            </div>
            <div>
              <h2 className="text-2xl font-bold">{currentUser.name}</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-400"><Mail className="h-3.5 w-3.5" aria-hidden="true" /> {currentUser.email}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="brand"><Target className="h-3 w-3" aria-hidden="true" /> {goalLabel(draft.goal)}</Badge>
                <Badge tone="slate">{dietLabel(draft.diet_type)}</Badge>
                <Badge tone="slate"><CalendarDays className="h-3 w-3" aria-hidden="true" /> Member since {memberSince}</Badge>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:max-w-xl">
            {[
              ['Calories', formatNumber(targets.target_calories), 'kcal'],
              ['Protein', `${targets.protein_g}`, 'g'],
              ['BMI', `${targets.bmi}`, targets.bmi_category],
              ['Food budget', formatINR(targets.daily_budget_inr), 'per day'],
            ].map(([label, value, unit]) => (
              <div key={label} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">{label}</p>
                <p className="mt-1 font-display text-xl font-bold text-white">{value}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{unit}</p>
              </div>
            ))}
          </div>
        </div>
        {targets.safety_flags.length > 0 && (
          <div className="relative mt-5 space-y-1.5 rounded-2xl border border-amber-400/15 bg-amber-400/[0.05] p-3.5">
            {targets.safety_flags.map((flag) => (
              <p key={flag} className="flex items-start gap-2 text-[11px] leading-relaxed text-amber-100/75">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                {flag}
              </p>
            ))}
          </div>
        )}
      </Card>

      <form id="profile-form" onSubmit={handleSave} className="space-y-5">
        <div className="grid gap-5 xl:grid-cols-2">
          <FieldCard icon={<Scale className="h-4 w-4" aria-hidden="true" />} title="Body & goal" subtitle="These numbers drive your calorie estimate and workout focus.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Age" type="number" min={18} max={80} value={Number.isFinite(draft.age) ? draft.age : ''} onChange={(event) => update({ age: numeric(event.target.value) })} trailing={<span className="pr-3 text-xs text-slate-500">years</span>} />
              <Select label="Gender" value={draft.gender} onChange={(event) => update({ gender: event.target.value as Gender })} options={GENDER_OPTIONS} />
              <Input label="Height" type="number" min={120} max={230} value={Number.isFinite(draft.height_cm) ? draft.height_cm : ''} onChange={(event) => update({ height_cm: numeric(event.target.value) })} trailing={<span className="pr-3 text-xs text-slate-500">cm</span>} />
              <Input label="Current weight" type="number" step={0.1} min={35} max={300} value={Number.isFinite(draft.weight_kg) ? draft.weight_kg : ''} onChange={(event) => update({ weight_kg: numeric(event.target.value) })} trailing={<span className="pr-3 text-xs text-slate-500">kg</span>} />
              <Input label="Target weight" type="number" step={0.1} min={35} max={300} value={Number.isFinite(draft.target_weight_kg) ? draft.target_weight_kg : ''} onChange={(event) => update({ target_weight_kg: numeric(event.target.value) })} trailing={<span className="pr-3 text-xs text-slate-500">kg</span>} />
              <Select label="Main goal" value={draft.goal} onChange={(event) => update({ goal: event.target.value as Goal })} options={GOAL_OPTIONS} />
              <Select label="Training experience" value={draft.experience} onChange={(event) => update({ experience: event.target.value as Experience })} options={EXPERIENCE_OPTIONS} />
              <Select label="Daily activity" value={draft.activity_level} onChange={(event) => update({ activity_level: event.target.value as ActivityLevel })} options={ACTIVITY_OPTIONS} />
            </div>
          </FieldCard>

          <FieldCard icon={<Dumbbell className="h-4 w-4" aria-hidden="true" />} title="Training week" subtitle="Where, how often and how long you can train. We fit the plan to your week.">
            <div className="space-y-5">
              <Select label="Where do you train?" value={draft.workout_place} onChange={(event) => update({ workout_place: event.target.value as WorkoutPlace })} options={PLACE_OPTIONS} hint="If you choose “a mix of both”, we generate a gym plan with home swaps for every exercise." />
              <div className="card-soft p-4">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="profile-days" className="text-sm font-semibold text-white">Days per week</label>
                  <span className="font-display text-2xl font-bold text-brand-300">{draft.workout_days_per_week}</span>
                </div>
                <input id="profile-days" type="range" min={1} max={7} step={1} value={draft.workout_days_per_week} onChange={(event) => update({ workout_days_per_week: Number(event.target.value) })} className="mt-3 w-full" />
              </div>
              <div className="card-soft p-4">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="profile-minutes" className="text-sm font-semibold text-white">Time per session</label>
                  <span className="font-display text-2xl font-bold text-brand-300">{draft.available_minutes} <span className="text-xs font-semibold text-slate-500">min</span></span>
                </div>
                <input id="profile-minutes" type="range" min={15} max={90} step={5} value={draft.available_minutes} onChange={(event) => update({ available_minutes: Number(event.target.value) })} className="mt-3 w-full" />
              </div>
              <Textarea label="Workout limitations" placeholder="e.g. Mild knee discomfort with jumping" value={draft.workout_limitations} onChange={(event) => update({ workout_limitations: event.target.value })} hint="We avoid exercises that commonly aggravate the area. This is not a diagnosis." maxLength={400} />
            </div>
          </FieldCard>

          <FieldCard icon={<Utensils className="h-4 w-4" aria-hidden="true" />} title="Kitchen & budget" subtitle="Your food style, allergies and budget shape every meal and swap.">
            <div className="space-y-5">
              <Select label="Food style" value={draft.diet_type} onChange={(event) => update({ diet_type: event.target.value as DietType })} options={DIET_OPTIONS} />
              <div>
                <p className="label-base">Food allergies</p>
                <div className="flex flex-wrap gap-2">
                  {ALLERGY_OPTIONS.map((allergy) => {
                    const selected = draft.allergies.some((item) => item.toLowerCase() === allergy.toLowerCase());
                    return (
                      <button key={allergy} type="button" onClick={() => toggleAllergy(allergy)} aria-pressed={selected} className={cn('rounded-full border px-3 py-1.5 text-[11px] font-semibold transition', selected ? 'border-rose-400/40 bg-rose-400/15 text-rose-200' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200')}>
                        {selected ? '✓ ' : '+ '}{allergy}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="card-soft p-4">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="profile-budget" className="text-sm font-semibold text-white">Monthly food budget</label>
                  <span className="font-display text-xl font-bold text-brand-300">{formatINR(draft.budget_monthly_inr)}</span>
                </div>
                <input id="profile-budget" type="range" min={1500} max={25000} step={500} value={draft.budget_monthly_inr} onChange={(event) => update({ budget_monthly_inr: Number(event.target.value) })} className="mt-3 w-full" />
                <p className="mt-2 text-[11px] text-slate-500">About {formatINR(draft.budget_monthly_inr / 30)} per day. Tier: {targets.budget_tier}.</p>
              </div>
              <div>
                <p className="label-base">Meals per day</p>
                <Segmented ariaLabel="Meals per day" value={String(draft.meals_per_day)} onChange={(value) => update({ meals_per_day: Number(value) })} options={[{ value: '3', label: '3' }, { value: '4', label: '4' }, { value: '5', label: '5' }, { value: '6', label: '6' }]} className="w-full" />
              </div>
              <Textarea label="Medical notes (optional)" placeholder="e.g. Type 2 diabetes, thyroid condition, pregnancy…" value={draft.medical_notes} onChange={(event) => update({ medical_notes: event.target.value })} hint="We show a reminder to review your plan with a clinician. FitMitra does not diagnose or treat conditions." maxLength={400} />
            </div>
          </FieldCard>

          <div className="space-y-5">
            <FieldCard icon={<Languages className="h-4 w-4" aria-hidden="true" />} title="Language & voice" subtitle="Change how the navigation and Ask FitMitra speak to you.">
              <div className="space-y-5">
                <div>
                  <p className="label-base">Preferred language</p>
                  <Segmented ariaLabel="Preferred language" value={draft.preferred_language} onChange={(value) => update({ preferred_language: value as Language })} options={[{ value: 'en', label: 'English' }, { value: 'te', label: 'తెలుగు' }, { value: 'hi', label: 'हिंदी' }]} className="w-full" />
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">Currently: {languageLabel(draft.preferred_language)}. The top bar language switch updates instantly; this one applies when you save.</p>
                </div>
                <div className="card-soft p-4">
                  <Toggle checked={draft.voice_enabled} onChange={(checked) => update({ voice_enabled: checked })} label="Read coach answers aloud" description="Uses your browser’s speech engine in this Day 1 prototype. Day 2 replaces it with Bulbul v4 Flash audio." />
                </div>
              </div>
            </FieldCard>

            <FieldCard icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />} title="Account & data" subtitle="This Day 1 prototype keeps everything in this browser.">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">Email</p>
                    <p className="truncate text-sm font-medium text-slate-200">{currentUser.email}</p>
                  </div>
                  <Mail className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">Plan status</p>
                    <p className="text-sm font-medium text-slate-200">{draft.onboarding_completed ? 'Onboarding complete' : 'Onboarding incomplete'}</p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                </div>
                {currentUser.isDemo && (
                  <Button type="button" variant="secondary" fullWidth onClick={() => setResetOpen(true)} leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}>
                    Reset demo data
                  </Button>
                )}
                <Button type="button" variant="ghost" fullWidth onClick={handleLogout} leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />} className="text-rose-300 hover:bg-rose-400/10 hover:text-rose-200">
                  Log out
                </Button>
                <p className="text-[10px] leading-relaxed text-slate-600">Clearing this browser’s site data removes local accounts, logs and plans. Day 2 moves accounts and data to the FastAPI + PostgreSQL backend.</p>
              </div>
            </FieldCard>
          </div>
        </div>

        {/* Sticky save bar */}
        <div className="sticky bottom-20 z-20 rounded-2xl border border-white/10 bg-navy-850/95 p-4 shadow-card backdrop-blur-xl lg:bottom-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-400" aria-hidden="true" />
              Saving updates your profile and targets. “Save & regenerate” also rebuilds both plans around the new context.
            </p>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Button type="submit" variant="secondary" leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}>Save changes</Button>
              <Button type="button" onClick={handleSaveAndRegenerate} leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>Save & regenerate plans</Button>
            </div>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-400" aria-hidden="true" /> FitMitra v0.1.0 · Day 1 frontend prototype · build 25 Dec 2026</span>
        <span className="inline-flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5" aria-hidden="true" /> General guidance only — not medical advice.</span>
      </div>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset the demo account?" description="This restores the demo profile, plans, 21 days of sample logs and the original habit list. Any changes you made in the demo account will be lost." size="sm">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => setResetOpen(false)}>Keep my changes</Button>
          <Button type="button" variant="danger" onClick={handleReset} leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}>Reset demo data</Button>
        </div>
      </Modal>
    </div>
  );
}
