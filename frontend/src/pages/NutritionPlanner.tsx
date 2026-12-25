import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Apple,
  Calculator,
  Check,
  CheckCircle2,
  Circle,
  Egg,
  Flame,
  Info,
  Leaf,
  Plus,
  RefreshCw,
  Salad,
  Search,
  Sparkles,
  Trash2,
  Utensils,
  Wallet,
  Wheat,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, MacroBar, PageHeader, Segmented } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { getTodayNutrition } from '../lib/analytics';
import { todayISO } from '../lib/dates';
import { estimateFoods, searchFoods } from '../lib/engines';
import { cn, formatINR, formatNumber, sleep, titleCase } from '../lib/utils';
import type { Food, Meal, MealSlot } from '../types';

const SLOT_OPTIONS: { value: MealSlot; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'mid_morning', label: 'Mid-morning' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'snack', label: 'Evening snack' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'bedtime', label: 'Bedtime' },
];

function MealCard({ meal, logged, onLog }: { meal: Meal; logged: boolean; onLog: () => void }) {
  return (
    <Card className={cn('overflow-hidden transition', logged && 'border-brand-400/20')}>
      <div className="flex flex-col gap-3 border-b border-white/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl', logged ? 'bg-brand-400 text-navy-950' : 'bg-amber-400/10 text-amber-300')}>
            {logged ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : <Utensils className="h-4 w-4" aria-hidden="true" />}
          </span>
          <div>
            <p className="text-base font-bold text-white">{meal.title}</p>
            <p className="text-[11px] text-slate-500">{meal.time_hint}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{Math.round(meal.totals.kcal)} kcal</Badge>
          <Badge tone="amber">{Math.round(meal.totals.protein_g)} g protein</Badge>
          <Badge tone="slate">{formatINR(meal.totals.cost_inr)}</Badge>
          <Button size="sm" variant={logged ? 'outline' : 'primary'} onClick={onLog} disabled={logged} leftIcon={logged ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}>
            {logged ? 'Logged' : 'Log meal'}
          </Button>
        </div>
      </div>
      <div className="p-4 sm:p-5">
        <div className="space-y-2">
          {meal.items.map((item) => (
            <div key={`${item.food_id}-${item.grams}`} className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-400/10 text-brand-300">
                <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-100">{item.name}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">{item.portion} · {Math.round(item.kcal)} kcal · {item.protein_g} g protein</p>
              </div>
              <span className="shrink-0 text-right text-[11px] text-slate-500">{formatINR(item.cost_inr)}</span>
            </div>
          ))}
        </div>
        {meal.alternatives.length > 0 && (
          <div className="mt-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">Alternatives · swap for a similar portion</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {meal.alternatives.map((alternative) => (
                <span key={alternative.food_id} title={alternative.why} className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-slate-300">
                  <RefreshCw className="h-3 w-3 text-slate-500" aria-hidden="true" />
                  {alternative.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

export function NutritionPlanner() {
  const { nutritionPlan: plan, profile, data, t, logMeal, regenerateNutritionPlan } = useApp();
  const { toast } = useToast();
  const today = todayISO();
  const [tab, setTab] = useState<'plan' | 'estimator'>('plan');
  const [regenerating, setRegenerating] = useState(false);
  const [query, setQuery] = useState('');
  const [plate, setPlate] = useState<{ food_id: string; grams: number }[]>([]);
  const [logSlot, setLogSlot] = useState<MealSlot>('snack');

  const consumed = useMemo(() => getTodayNutrition(data, today), [data, today]);
  const loggedSlots = new Set(data.mealLogs.filter((log) => log.date === today).map((log) => log.meal_type));
  const foods = useMemo(() => searchFoods(query, profile?.diet_type, profile?.allergies ?? []), [query, profile?.diet_type, profile?.allergies]);
  const estimate = useMemo(() => estimateFoods(plate), [plate]);
  const remainingMeals = plan?.meals.filter((meal) => !loggedSlots.has(meal.slot)) ?? [];

  if (!plan || !profile) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-bold">No meal plan yet</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">Complete onboarding and FitMitra will build an Indian meal plan around your calories, protein and budget.</p>
        <Link to="/onboarding" className="mt-5 inline-block">
          <Button>Continue onboarding</Button>
        </Link>
      </Card>
    );
  }

  const handleRegenerate = async () => {
    setRegenerating(true);
    await sleep(650);
    regenerateNutritionPlan();
    setRegenerating(false);
    toast('Fresh Indian meal plan generated. Your logged meals are unchanged.', 'success');
  };

  const handleLogMeal = (meal: Meal) => {
    const added = logMeal({ date: today, meal_type: meal.slot, items: meal.items.map((item) => ({ food_id: item.food_id, grams: item.grams })), source: 'plan' });
    toast(added > 0 ? `${meal.title} logged — ${Math.round(meal.totals.kcal)} kcal and ${Math.round(meal.totals.protein_g)} g protein.` : `${meal.title} was already logged today.`, added > 0 ? 'success' : 'info');
  };

  const handleLogAll = () => {
    if (!remainingMeals.length) {
      toast('All meals are already logged for today.', 'info');
      return;
    }
    let count = 0;
    remainingMeals.forEach((meal) => {
      const added = logMeal({ date: today, meal_type: meal.slot, items: meal.items.map((item) => ({ food_id: item.food_id, grams: item.grams })), source: 'plan' });
      if (added > 0) count += 1;
    });
    toast(`${count} meal${count === 1 ? '' : 's'} logged.`, 'success');
  };

  const addFood = (food: Food) => {
    setPlate((previous) => {
      const existing = previous.find((item) => item.food_id === food.id);
      if (existing) return previous;
      const grams = food.units[0]?.grams ?? 100;
      return [...previous, { food_id: food.id, grams }];
    });
  };

  const updateGrams = (foodId: string, grams: number) => {
    setPlate((previous) => previous.map((item) => (item.food_id === foodId ? { ...item, grams: Number.isFinite(grams) ? grams : 1 } : item)));
  };

  const handleLogPlate = () => {
    if (!plate.length) return;
    const added = logMeal({ date: today, meal_type: logSlot, items: plate, source: 'estimator' });
    if (added > 0) {
      toast(`${added} item${added === 1 ? '' : 's'} added to ${titleCase(logSlot)}. ${Math.round(estimate.totals.kcal)} kcal and ${Math.round(estimate.totals.protein_g)} g protein.`, 'success');
      setPlate([]);
    } else {
      toast('These items are already logged for that meal today.', 'info');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.nutrition.title}
        subtitle={t.nutrition.subtitle}
        eyebrow="Indian nutrition"
        actions={
          <>
            <Badge tone="brand" dot>{plan.title}</Badge>
            <Button variant="secondary" onClick={() => void handleRegenerate()} loading={regenerating} leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>
              {t.nutrition.regenerate}
            </Button>
          </>
        }
      />

      {/* Targets strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          { label: 'Plan calories', value: formatNumber(plan.totals.kcal), unit: `/ ${formatNumber(plan.targets.target_calories)} kcal`, icon: Flame, tone: 'brand' as const, bar: <MacroBar label="Calories" value={plan.totals.kcal} target={plan.targets.target_calories} unit="kcal" tone="brand" /> },
          { label: 'Plan protein', value: `${Math.round(plan.totals.protein_g)}`, unit: `/ ${plan.targets.protein_g} g`, icon: Egg, tone: 'amber' as const, bar: <MacroBar label="Protein" value={plan.totals.protein_g} target={plan.targets.protein_g} tone="amber" /> },
          { label: 'Carbs · fat · fibre', value: `${Math.round(plan.totals.carbs_g)} · ${Math.round(plan.totals.fat_g)} · ${Math.round(plan.totals.fiber_g)}`, unit: 'g', icon: Wheat, tone: 'sky' as const, bar: <MacroBar label="Fibre" value={plan.totals.fiber_g} target={plan.targets.fiber_g} tone="sky" /> },
          { label: 'Estimated cost', value: formatINR(plan.totals.cost_per_day_inr), unit: `${t.nutrition.perDay} · ${formatINR(plan.totals.estimated_monthly_cost_inr)}/mo`, icon: Wallet, tone: 'violet' as const, bar: <MacroBar label="Daily budget" value={plan.totals.cost_per_day_inr} target={plan.targets.daily_budget_inr} unit="₹" tone="violet" /> },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{item.label}</p>
                  <p className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-[27px]">{item.value}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">{item.unit}</p>
                </div>
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', { brand: 'bg-brand-400/10 text-brand-300', amber: 'bg-amber-400/10 text-amber-300', sky: 'bg-sky-400/10 text-sky-300', violet: 'bg-violet-400/10 text-violet-300' }[item.tone])}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3.5">{item.bar}</div>
            </Card>
          );
        })}
      </div>

      {plan.targets.safety_flags.length > 0 && (
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300"><Info className="h-4 w-4" aria-hidden="true" /> Please read before starting</p>
          <ul className="mt-2 space-y-1.5">
            {plan.targets.safety_flags.map((flag) => (
              <li key={flag} className="text-xs leading-relaxed text-amber-100/75">• {flag}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          ariaLabel="Nutrition tools"
          value={tab}
          onChange={(value) => setTab(value)}
          options={[
            { value: 'plan', label: t.nutrition.mealPlan, icon: <Utensils className="h-3.5 w-3.5" aria-hidden="true" /> },
            { value: 'estimator', label: t.nutrition.estimator, icon: <Calculator className="h-3.5 w-3.5" aria-hidden="true" /> },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <Badge tone="slate"><Salad className="h-3 w-3" aria-hidden="true" /> {plan.diet_type.replace('_', ' ')}</Badge>
          {plan.allergies.length > 0 && <Badge tone="rose">No {plan.allergies.join(', ')}</Badge>}
          <span>· {plan.meals.length} meals · {plan.targets.budget_tier} budget</span>
        </div>
      </div>

      {tab === 'plan' ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            {plan.meals.map((meal) => (
              <MealCard key={meal.slot} meal={meal} logged={loggedSlots.has(meal.slot)} onLog={() => handleLogMeal(meal)} />
            ))}
            <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <p className="text-[11px] leading-relaxed text-slate-500">{plan.note} {plan.targets.formula_note}</p>
            </div>
          </div>

          <aside className="space-y-4">
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">Today’s intake</p>
                  <h2 className="mt-1.5 text-xl font-bold">{formatNumber(consumed.calories)} <span className="text-sm font-semibold text-slate-500">/ {formatNumber(plan.targets.target_calories)} kcal</span></h2>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300"><Apple className="h-4 w-4" aria-hidden="true" /></span>
              </div>
              <div className="mt-4 space-y-3">
                <MacroBar label="Calories" value={consumed.calories} target={plan.targets.target_calories} unit="kcal" tone="brand" />
                <MacroBar label="Protein" value={consumed.protein} target={plan.targets.protein_g} tone="amber" />
                <MacroBar label="Carbs" value={consumed.carbs} target={plan.targets.carbs_g} tone="sky" />
                <MacroBar label="Fat" value={consumed.fat} target={plan.targets.fat_g} tone="violet" />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {plan.meals.map((meal) => (
                  <span key={meal.slot} className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold', loggedSlots.has(meal.slot) ? 'border-brand-400/25 bg-brand-400/10 text-brand-300' : 'border-white/10 bg-white/[0.03] text-slate-500')}>
                    {loggedSlots.has(meal.slot) ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <Circle className="h-3 w-3" aria-hidden="true" />}
                    {meal.title}
                  </span>
                ))}
              </div>
              <Button className="mt-4" fullWidth onClick={handleLogAll} disabled={!remainingMeals.length} leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}>
                {remainingMeals.length ? `Log all remaining (${remainingMeals.length})` : 'All meals logged today'}
              </Button>
              <p className="mt-2 text-center text-[10px] text-slate-600">Logging uses today’s date and the portions shown above.</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"><Sparkles className="h-4 w-4" aria-hidden="true" /></span>
                <div>
                  <p className="text-sm font-bold text-white">Demo coach note</p>
                  <p className="text-[11px] text-slate-500">Rules engine · not live AI</p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">{plan.coach_note ?? 'Keep protein at every meal and choose the alternative that fits your kitchen.'}</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300"><Leaf className="h-4 w-4" aria-hidden="true" /></span>
                <div>
                  <p className="text-sm font-bold text-white">Where the numbers come from</p>
                  <p className="text-[11px] text-slate-500">Structured dataset, not guesses</p>
                </div>
              </div>
              <ul className="mt-3.5 space-y-2.5 text-[11px] leading-relaxed text-slate-400">
                <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" aria-hidden="true" />IFCT 2017 (NIN, Hyderabad) for Indian ingredients.</li>
                <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" aria-hidden="true" />USDA FoodData Central for curd, oats and peanuts.</li>
                <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" aria-hidden="true" />Composite dishes (idli, dosa, roti, curries) are derived with documented cooked yields.</li>
                <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-400" aria-hidden="true" />Costs are indicative Indian retail estimates for 2026.</li>
              </ul>
              <p className="mt-3 text-[10px] leading-relaxed text-slate-600">{plan.targets.formula_note}</p>
            </Card>
          </aside>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* Food search */}
          <Card className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold">Food calorie & protein estimator</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">Search {foods.length} foods compatible with your diet and allergies. Values are per 100 g; adjust the portion on your plate.</p>
              </div>
              <Badge tone="brand"><Leaf className="h-3 w-3" aria-hidden="true" /> IFCT / USDA-derived</Badge>
            </div>
            <div className="mt-4">
              <Input
                aria-label="Search foods"
                placeholder="Search rice, dal, paneer, idli, chicken…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                leading={<Search className="h-4 w-4" aria-hidden="true" />}
              />
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {foods.map((food) => {
                const inPlate = plate.some((item) => item.food_id === food.id);
                return (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => addFood(food)}
                    disabled={inPlate}
                    className={cn(
                      'group flex items-start gap-3 rounded-2xl border p-3.5 text-left transition duration-200',
                      inPlate ? 'border-brand-400/25 bg-brand-400/[0.06]' : 'border-white/[0.07] bg-white/[0.025] hover:border-brand-400/25 hover:bg-white/[0.05]',
                    )}
                  >
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', inPlate ? 'bg-brand-400 text-navy-950' : 'bg-white/[0.05] text-slate-400 group-hover:text-brand-300')}>
                      {inPlate ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-slate-100">{food.name}</span>
                        <span className="shrink-0 text-[10px] font-semibold text-brand-300">{Math.round(food.per_100g.kcal)} kcal</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-slate-500">{food.category} · {food.per_100g.protein_g} g protein · ₹{food.cost_per_100g_inr}/100 g</span>
                      <span className="mt-1.5 block truncate text-[10px] text-slate-600">{inPlate ? 'On your plate' : `Tap to add · ${food.units[0]?.label ?? '100 g'}`}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {foods.length === 0 && (
              <div className="mt-4">
                <EmptyState icon={<Search className="h-5 w-5" aria-hidden="true" />} title="No foods match" body="Try a shorter search such as “dal”, “rice”, “paneer” or “egg”. Foods containing your selected allergens are hidden." />
              </div>
            )}
          </Card>

          {/* Plate */}
          <aside className="space-y-4">
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-400">Your plate</p>
                  <h2 className="mt-1.5 text-xl font-bold">{estimate.totals.kcal} <span className="text-sm font-semibold text-slate-500">kcal</span></h2>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300"><Calculator className="h-4 w-4" aria-hidden="true" /></span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  ['Protein', `${estimate.totals.protein_g} g`],
                  ['Carbs', `${estimate.totals.carbs_g} g`],
                  ['Fat', `${estimate.totals.fat_g} g`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5 text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">{label}</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-100">{value}</p>
                  </div>
                ))}
              </div>

              {plate.length === 0 ? (
                <div className="mt-4">
                  <EmptyState icon={<Apple className="h-5 w-5" aria-hidden="true" />} title="Your plate is empty" body="Tap foods on the left to add them. Adjust the grams or use a household unit like “1 katori”." />
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {plate.map((item) => {
                    const food = foods.find((candidate) => candidate.id === item.food_id);
                    const row = estimate.items.find((estimateItem) => estimateItem.food_id === item.food_id);
                    return (
                      <div key={item.food_id} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-100">{row?.name ?? item.food_id}</p>
                            <p className="text-[10px] text-slate-500">{row ? `${Math.round(row.kcal)} kcal · ${row.protein_g} g protein · ${formatINR(row.cost_inr)}` : ''}</p>
                          </div>
                          <button type="button" onClick={() => setPlate((previous) => previous.filter((plateItem) => plateItem.food_id !== item.food_id))} className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300" aria-label={`Remove ${row?.name ?? 'food'}`}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center gap-2">
                          <label className="sr-only" htmlFor={`grams-${item.food_id}`}>Grams of {row?.name}</label>
                          <input
                            id={`grams-${item.food_id}`}
                            type="number"
                            min={1}
                            max={3000}
                            step={5}
                            value={item.grams}
                            onChange={(event) => updateGrams(item.food_id, Number(event.target.value))}
                            className="input-base h-9 w-24 px-2.5 py-1.5 text-xs"
                          />
                          <span className="text-[11px] text-slate-500">g</span>
                          <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
                            {(food?.units ?? [{ label: '100 g', grams: 100 }]).map((unit) => (
                              <button
                                key={unit.label}
                                type="button"
                                onClick={() => updateGrams(item.food_id, unit.grams)}
                                className={cn('shrink-0 rounded-lg border px-2 py-1 text-[10px] font-medium transition', item.grams === unit.grams ? 'border-brand-400/40 bg-brand-400/10 text-brand-200' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white')}
                              >
                                {unit.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs text-slate-400">
                    <span>Estimated cost</span>
                    <span className="font-semibold text-white">{formatINR(estimate.totals.cost_inr)}</span>
                  </div>
                  <div>
                    <label htmlFor="log-slot" className="label-base">Log as</label>
                    <select id="log-slot" value={logSlot} onChange={(event) => setLogSlot(event.target.value as MealSlot)} className="input-base">
                      {SLOT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setPlate([])} leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}>Clear</Button>
                    <Button size="sm" fullWidth onClick={handleLogPlate} leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}>Log to diary</Button>
                  </div>
                </div>
              )}
            </Card>

            <div className="flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <p className="text-[11px] leading-relaxed text-slate-500">Estimates are for general guidance, not medical nutrition therapy. Recipes, oil and portion size change the real numbers.</p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
