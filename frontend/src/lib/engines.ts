import exercisesJson from '../data/exercises.json';
import nutritionJson from '../data/nutrition.json';
import type {
  DietType,
  Exercise,
  Food,
  FoodDataset,
  Goal,
  Meal,
  MealItem,
  MealSlot,
  NutritionPlan,
  NutritionTargets,
  Profile,
  WorkoutDay,
  WorkoutPlan,
} from '../types';
import { startOfWeekISO, todayISO, weekdayIndex } from './dates';
import { clamp, nowISO, round1, roundTo, titleCase, uid } from './utils';

export const EXERCISES = exercisesJson as Exercise[];
export const NUTRITION_DATA = nutritionJson as unknown as FoodDataset;
export const FOODS = NUTRITION_DATA.foods;
export const FOODS_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((food) => [food.id, food]));

export const GOAL_LABELS: Record<Goal, string> = {
  lose_fat: 'Fat loss',
  build_muscle: 'Muscle building',
  maintain: 'Maintenance',
  improve_endurance: 'Endurance',
  general_fitness: 'General fitness',
};

// ---------------------------------------------------------------------------
// Deterministic random helper
// ---------------------------------------------------------------------------
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---------------------------------------------------------------------------
// Workout plan engine
// ---------------------------------------------------------------------------
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TRAINING_INDICES: Record<number, number[]> = {
  1: [2],
  2: [1, 4],
  3: [0, 2, 4],
  4: [0, 1, 3, 5],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};
type Split = 'full_body' | 'upper' | 'lower' | 'push' | 'pull' | 'legs' | 'mobility';
type SplitSpec = [title: string, focus: string, split: Split];
const SPLIT_LIBRARY: Record<number, SplitSpec[]> = {
  1: [['Full-body foundation', 'Full-body strength', 'full_body']],
  2: [
    ['Full-body A', 'Full-body strength', 'full_body'],
    ['Full-body B', 'Full-body strength', 'full_body'],
  ],
  3: [
    ['Full-body A', 'Full-body strength', 'full_body'],
    ['Full-body B', 'Full-body strength', 'full_body'],
    ['Full-body C', 'Full-body strength', 'full_body'],
  ],
  4: [
    ['Upper-body A', 'Chest, back, shoulders & arms', 'upper'],
    ['Lower-body A', 'Legs, glutes & core', 'lower'],
    ['Upper-body B', 'Chest, back, shoulders & arms', 'upper'],
    ['Lower-body B', 'Legs, glutes & core', 'lower'],
  ],
  5: [
    ['Push day', 'Chest, shoulders & triceps', 'push'],
    ['Pull day', 'Back, rear shoulders & biceps', 'pull'],
    ['Leg day', 'Legs, glutes & calves', 'legs'],
    ['Upper-body mix', 'Chest, back, shoulders & arms', 'upper'],
    ['Lower-body mix', 'Legs, glutes & core', 'lower'],
  ],
  6: [
    ['Push A', 'Chest, shoulders & triceps', 'push'],
    ['Pull A', 'Back, rear shoulders & biceps', 'pull'],
    ['Legs A', 'Legs, glutes & calves', 'legs'],
    ['Push B', 'Chest, shoulders & triceps', 'push'],
    ['Pull B', 'Back, rear shoulders & biceps', 'pull'],
    ['Legs B', 'Legs, glutes & calves', 'legs'],
  ],
};
const SPLIT_7: SplitSpec[] = [
  ['Push A', 'Chest, shoulders & triceps', 'push'],
  ['Pull A', 'Back, rear shoulders & biceps', 'pull'],
  ['Legs A', 'Legs, glutes & calves', 'legs'],
  ['Push B', 'Chest, shoulders & triceps', 'push'],
  ['Pull B', 'Back, rear shoulders & biceps', 'pull'],
  ['Legs B', 'Legs, glutes & calves', 'legs'],
  ['Mobility & recovery', 'Mobility, breathing & easy movement', 'mobility'],
];
const CATEGORY_SEQUENCES: Record<Split, Exercise['category'][]> = {
  full_body: ['legs', 'push', 'pull', 'core', 'cardio', 'legs'],
  upper: ['push', 'pull', 'push', 'pull', 'core', 'cardio'],
  lower: ['legs', 'legs', 'legs', 'core', 'cardio', 'legs'],
  push: ['push', 'push', 'push', 'core', 'cardio', 'push'],
  pull: ['pull', 'pull', 'pull', 'core', 'cardio', 'pull'],
  legs: ['legs', 'legs', 'legs', 'legs', 'core', 'cardio'],
  mobility: ['mobility', 'mobility', 'mobility', 'mobility'],
};
const WARMUP = [
  '5 minutes of easy marching, walking or cycling',
  'Arm circles — 10 each direction',
  'Hip circles — 8 each direction',
  'Bodyweight squats — 10 slow reps',
];
const COOLDOWN = [
  '2 minutes of easy walking to bring your heart rate down',
  'Hold each stretch for 20–30 seconds without bouncing',
  'Slow nasal breathing for 1 minute',
];
const LIMITATION_WORDS: Record<string, string> = {
  knee: 'knee',
  knees: 'knee',
  back: 'back',
  shoulder: 'shoulder',
  shoulders: 'shoulder',
  wrist: 'wrist',
  wrists: 'wrist',
  ankle: 'ankle',
  ankles: 'ankle',
  neck: 'neck',
};

function limitationTokens(text: string): Set<string> {
  const low = text.toLowerCase();
  const tokens = new Set<string>();
  Object.entries(LIMITATION_WORDS).forEach(([word, token]) => {
    if (low.includes(word)) tokens.add(token);
  });
  return tokens;
}

function exercisePublic(ex: Exercise, sets: number, reps: string, restSec: number, minutes: number): Exercise {
  return {
    id: ex.id,
    name: ex.name,
    category: ex.category,
    muscle_group: ex.muscle_group,
    equipment: ex.equipment,
    level: ex.level,
    sets,
    reps,
    rest_sec: restSec,
    minutes: round1(minutes),
    instructions: ex.instructions,
    beginner_alternative: ex.beginner_alternative,
    home_alternative: ex.home_alternative,
    gym_alternative: ex.gym_alternative,
    avoid_for: ex.avoid_for,
    calories_per_min: ex.calories_per_min,
  };
}

function workoutCandidates(
  category: Exercise['category'],
  place: 'home' | 'gym',
  level: Profile['experience'],
  limitations: Set<string>,
  goal: Goal,
  rng: () => number,
): Exercise[] {
  const allowedLevels: Record<Profile['experience'], Set<string>> = {
    beginner: new Set(['beginner']),
    intermediate: new Set(['beginner', 'intermediate']),
    advanced: new Set(['beginner', 'intermediate', 'advanced']),
  };
  const pool = EXERCISES.filter(
    (ex) =>
      ex.category === category &&
      ex.place?.includes(place) &&      !ex.avoid_for.some((token) => limitations.has(token)),
  );
  let preferred = pool.filter((ex) => allowedLevels[level].has(ex.level));
  if (preferred.length === 0) preferred = pool;
  const levelRank: Record<string, number> = { beginner: 0, intermediate: 1, advanced: 2 };
  return shuffle(preferred, rng).sort((a, b) => {
    const goalA = (a.goals ?? []).includes(goal) ? 0 : 1;
    const goalB = (b.goals ?? []).includes(goal) ? 0 : 1;
    if (goalA !== goalB) return goalA - goalB;
    return (levelRank[a.level] ?? 3) - (levelRank[b.level] ?? 3);
  });
}

function exerciseCount(minutes: number, split: Split, level: Profile['experience']): number {
  if (split === 'mobility') return 4;
  let count: number;
  if (minutes <= 20) count = 3;
  else if (minutes <= 30) count = 4;
  else if (minutes <= 45) count = 5;
  else count = 6;
  if (level === 'advanced' && count < 6 && minutes >= 40) count += 1;
  return Math.min(count, CATEGORY_SEQUENCES[split].length);
}

function buildExercises(
  split: Split,
  place: 'home' | 'gym',
  level: Profile['experience'],
  limitations: Set<string>,
  goal: Goal,
  minutes: number,
  rng: () => number,
): Exercise[] {
  const count = exerciseCount(minutes, split, level);
  const categories = CATEGORY_SEQUENCES[split].slice(0, count);
  const chosen: Exercise[] = [];
  const usedIds = new Set<string>();
  categories.forEach((category) => {
    const candidate = workoutCandidates(category, place, level, limitations, goal, rng).find((ex) => !usedIds.has(ex.id));
    if (!candidate) return;
    usedIds.add(candidate.id);
    const baseSets = candidate.sets;
    let sets = baseSets;
    let rest = candidate.rest_sec;
    let exerciseMinutes: number;
    if (candidate.category === 'cardio' && baseSets === 1) {
      const cap = minutes > 20 ? Math.max(8, minutes - 12) : Math.max(6, minutes - 7);
      exerciseMinutes = Math.max(6, Math.min(candidate.minutes, cap));
    } else {
      if (minutes <= 20) {
        sets = Math.min(baseSets, 2);
        rest = Math.max(20, rest - 15);
      } else if (minutes >= 60 && level === 'advanced' && baseSets < 4) {
        sets = baseSets + 1;
      }
      exerciseMinutes = candidate.minutes * (sets / Math.max(baseSets, 1));
    }
    chosen.push(exercisePublic(candidate, sets, candidate.reps, rest, exerciseMinutes));
  });
  return chosen;
}

function workoutCoachTip(goal: Goal, level: Profile['experience'], limitations: Set<string>, place: 'home' | 'gym'): string {
  const tips: string[] = [];
  if (limitations.size) {
    tips.push(
      `We kept exercises that commonly aggravate the ${[...limitations].sort().join(', ')} out of your plan. Use the beginner option whenever you need it, and stop if you feel sharp pain.`,
    );
  }
  if (level === 'beginner') tips.push('Focus on form first: two clean sets beat five rushed ones.');
  else if (level === 'advanced') tips.push('Keep 1–2 reps in reserve on most sets and add load only when every rep feels controlled.');
  else tips.push("Leave 1–2 reps in reserve on every set and aim to beat last week's reps by one.");
  if (goal === 'build_muscle') tips.push('Muscle grows from progressive overload plus enough protein and sleep — not from extra soreness.');
  else if (goal === 'lose_fat') tips.push('Keep rest periods honest and steps high; consistency matters more than a brutal session.');
  else if (goal === 'improve_endurance') tips.push('Keep steady cardio at a conversational pace, and save harder efforts for one session a week.');
  else tips.push('Aim for a small win every session: one more rep, a little more control, or a slightly longer walk.');
  if (place === 'home') tips.push('No gym needed: a sturdy chair, a wall and a filled backpack cover every movement.');
  return tips.join(' ');
}

function restDay(dayIndex: number, place: 'home' | 'gym', rng: () => number): WorkoutDay {
  const mobility = EXERCISES.filter((ex) => ex.category === 'mobility' && ex.place?.includes(place));
  const picked = shuffle(mobility, rng).slice(0, 2);
  const walk: Exercise = {
    id: 'easy_walk',
    name: 'Easy 15-minute walk',
    category: 'cardio',
    muscle_group: 'Heart & legs',
    equipment: 'none',
    level: 'beginner',
    sets: 1,
    reps: '15 min',
    rest_sec: 0,
    minutes: 15,
    instructions: 'Walk at a relaxed pace where conversation feels easy. This is recovery, not a workout.',
    beginner_alternative: 'Start with 8 minutes and build up.',
    home_alternative: 'Walk in your lane, terrace or nearby park.',
    gym_alternative: 'Easy treadmill walk at no incline.',
    avoid_for: [],
    calories_per_min: 4,
  };
  return {
    day_index: dayIndex,
    weekday: WEEKDAYS[dayIndex],
    type: 'rest',
    title: 'Active recovery',
    focus: 'Easy walk, mobility and good sleep',
    estimated_minutes: 20,
    calories_burn: 60,
    warmup: [],
    exercises: [walk, ...picked],
    cooldown: ['Slow breathing for 1 minute'],
    coach_tip: 'Recovery is where your body adapts. Aim for an easy walk, 7–9 hours of sleep and a little mobility today.',
  };
}

export interface WorkoutOptions {
  weekStart?: string;
  variation?: number;
  place?: 'home' | 'gym';
}

export function generateWorkoutPlan(profile: Profile, options: WorkoutOptions = {}): WorkoutPlan {
  const goal = profile.goal;
  const level = profile.experience;
  const requestedPlace = options.place ?? (profile.workout_place === 'home' ? 'home' : 'gym');
  const place: 'home' | 'gym' = requestedPlace === 'home' ? 'home' : 'gym';
  const limitations = limitationTokens(profile.workout_limitations);
  const daysPerWeek = clamp(profile.workout_days_per_week, 1, 7);
  const minutes = clamp(profile.available_minutes, 15, 120);
  const variation = options.variation ?? 0;
  const trainingIndices = TRAINING_INDICES[daysPerWeek];
  const seed = variation * 7919 + [...`${goal}|${level}|${place}|${daysPerWeek}|${minutes}`].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const rng = makeRng(seed);

  let splits: SplitSpec[];
  if (daysPerWeek === 7) splits = SPLIT_7;
  else if (daysPerWeek === 3 && level !== 'beginner') {
    splits = [
      ['Push day', 'Chest, shoulders & triceps', 'push'],
      ['Pull day', 'Back, rear shoulders & biceps', 'pull'],
      ['Leg day', 'Legs, glutes & calves', 'legs'],
    ];
  } else splits = SPLIT_LIBRARY[daysPerWeek];

  const splitByIndex = new Map<number, SplitSpec>();
  trainingIndices.forEach((idx, i) => splitByIndex.set(idx, splits[i]));

  const days: WorkoutDay[] = [];
  const trainingTitles: string[] = [];
  const restWeekdays: string[] = [];

  for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
    const weekday = WEEKDAYS[dayIndex];
    const spec = splitByIndex.get(dayIndex);
    if (!spec) {
      restWeekdays.push(weekday);
      days.push(restDay(dayIndex, place, rng));
      continue;
    }
    const [title, focus, split] = spec;
    if (split === 'mobility') {
      const exercises = buildExercises('mobility', place, level, limitations, goal, 30, rng);
      days.push({
        day_index: dayIndex,
        weekday,
        type: 'mobility',
        title,
        focus,
        estimated_minutes: 25,
        calories_burn: Math.round(exercises.reduce((sum, ex) => sum + ex.minutes * ex.calories_per_min, 0) + 10),
        warmup: ['2 minutes of easy marching', 'Shoulder rolls and hip circles'],
        exercises,
        cooldown: ['Slow nasal breathing for 2 minutes'],
        coach_tip: 'Today is about moving gently, not chasing a burn. Keep every stretch comfortable and breathe slowly.',
      });
      continue;
    }
    const exercises = buildExercises(split, place, level, limitations, goal, minutes, rng);
    const totalEx = exercises.reduce((sum, ex) => sum + ex.minutes, 0);
    const estimated = Math.round(clamp(totalEx + 9, minutes, minutes + 8));
    const burn = Math.round(exercises.reduce((sum, ex) => sum + ex.minutes * ex.calories_per_min, 0) + 9 * 3.5);
    trainingTitles.push(title);
    days.push({
      day_index: dayIndex,
      weekday,
      type: 'workout',
      title,
      focus,
      estimated_minutes: estimated,
      calories_burn: burn,
      warmup: minutes >= 25 ? WARMUP : WARMUP.slice(0, 3),
      exercises,
      cooldown: minutes >= 25 ? COOLDOWN : COOLDOWN.slice(2),
      coach_tip: workoutCoachTip(goal, level, limitations, place),
    });
  }

  const sessions = trainingTitles.length;
  const title =
    daysPerWeek === 7
      ? `${GOAL_LABELS[goal]} · 6-day ${place} plan + mobility`
      : `${GOAL_LABELS[goal]} · ${sessions}-day ${place} plan`;
  const equipment = [...new Set(days.flatMap((d) => d.exercises.map((e) => e.equipment)).filter((e) => e !== 'none'))].sort();
  return {
    id: uid('wp'),
    week_start: options.weekStart ?? startOfWeekISO(),
    title,
    goal,
    place,
    days,
    summary: {
      sessions_per_week: sessions,
      training_days: days.filter((d) => d.type === 'workout').map((d) => ({ day_index: d.day_index, weekday: d.weekday, title: d.title })),
      rest_days: restWeekdays,
      mobility_day: days.find((d) => d.type === 'mobility')?.weekday ?? null,
      place,
      equipment,
      estimated_weekly_minutes: days.filter((d) => d.type === 'workout').reduce((sum, d) => sum + d.estimated_minutes, 0),
      estimated_weekly_calories_burn: days.reduce((sum, d) => sum + d.calories_burn, 0),
      limitations_considered: [...limitations].sort(),
      focus_areas: [...new Set(days.filter((d) => d.type === 'workout').map((d) => d.focus))].sort(),
    },
    coach_note:
      'Demo coach note: your week balances strength, easy movement and recovery. Pick one small win each session — an extra rep, better control, or a longer walk.',
    generated_by: 'fitmitra_rules',
    created_at: nowISO(),
    variation,
    note: 'Sets, reps, rest and alternatives are generated by FitMitra’s safety-aware rules engine. Stop and seek professional advice if you feel pain, dizziness or unusual shortness of breath.',
  };
}

export function getWorkoutDay(plan: WorkoutPlan | null, iso: string = todayISO()): WorkoutDay | null {
  if (!plan) return null;
  return plan.days[weekdayIndex(iso)] ?? null;
}

// ---------------------------------------------------------------------------
// Nutrition targets and meal plan engine
// ---------------------------------------------------------------------------
const ACTIVITY_FACTORS: Record<Profile['activity_level'], number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};
const GOAL_ADJUSTMENTS: Record<Goal, number> = {
  lose_fat: -400,
  build_muscle: 300,
  maintain: 0,
  improve_endurance: 100,
  general_fitness: 0,
};
const PROTEIN_FACTORS: Record<Goal, number> = {
  lose_fat: 1.8,
  build_muscle: 2.0,
  maintain: 1.6,
  improve_endurance: 1.5,
  general_fitness: 1.6,
};
const SLOT_TITLES: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  mid_morning: 'Mid-morning',
  lunch: 'Lunch',
  snack: 'Evening snack',
  dinner: 'Dinner',
  bedtime: 'Bedtime',
};
const SLOT_TIMES: Record<MealSlot, string> = {
  breakfast: '7:30 – 9:00 AM',
  mid_morning: '11:00 AM',
  lunch: '12:30 – 2:00 PM',
  snack: '5:00 – 6:00 PM',
  dinner: '8:00 – 9:30 PM',
  bedtime: '10:00 PM',
};
const SLOT_ORDER: MealSlot[] = ['breakfast', 'mid_morning', 'lunch', 'snack', 'dinner', 'bedtime'];
const SLOT_SHARES: Record<number, { slots: MealSlot[]; shares: Partial<Record<MealSlot, number>> }> = {
  3: { slots: ['breakfast', 'lunch', 'dinner'], shares: { breakfast: 0.3, lunch: 0.4, dinner: 0.3 } },
  4: { slots: ['breakfast', 'lunch', 'snack', 'dinner'], shares: { breakfast: 0.25, lunch: 0.35, snack: 0.15, dinner: 0.25 } },
  5: {
    slots: ['breakfast', 'mid_morning', 'lunch', 'snack', 'dinner'],
    shares: { breakfast: 0.25, mid_morning: 0.1, lunch: 0.3, snack: 0.1, dinner: 0.25 },
  },
  6: {
    slots: SLOT_ORDER,
    shares: { breakfast: 0.23, mid_morning: 0.08, lunch: 0.3, snack: 0.1, dinner: 0.22, bedtime: 0.07 },
  },
};
const ALLERGEN_ALIASES: Record<string, string> = {
  milk: 'dairy',
  dairy: 'dairy',
  paneer: 'dairy',
  curd: 'dairy',
  ghee: 'dairy',
  gluten: 'gluten',
  wheat: 'gluten',
  roti: 'gluten',
  nut: 'nuts',
  nuts: 'nuts',
  peanut: 'peanuts',
  peanuts: 'peanuts',
  groundnut: 'peanuts',
  egg: 'egg',
  eggs: 'egg',
  fish: 'fish',
  chicken: 'chicken',
  legume: 'legumes',
  legumes: 'legumes',
  dal: 'legumes',
  pulses: 'legumes',
  chana: 'legumes',
  soy: 'soy',
  soya: 'soy',
};
const BOOSTERS = [
  'paneer_bhurji',
  'chicken_curry',
  'fish_curry',
  'egg_curry',
  'egg_boiled',
  'curd',
  'chana_salad',
  'milk',
  'buttermilk',
  'dal_tadka',
  'moong_dal',
  'chole',
];
const CHEAP_SWAPS: Record<string, string[]> = {
  paneer_bhurji: ['chole', 'egg_curry'],
  palak_paneer: ['chole', 'egg_curry', 'veg_sabzi'],
  chicken_curry: ['egg_curry', 'chole'],
  fish_curry: ['egg_curry', 'chole'],
  almonds: ['peanuts'],
  oats: ['poha'],
  apple: ['guava', 'banana'],
  fruit_bowl: ['banana', 'guava'],
  curd: ['buttermilk'],
  milk: ['buttermilk'],
  ghee: ['rice_cooked'],
};

export function canonicalAllergies(allergies: string[]): Set<string> {
  const result = new Set<string>();
  allergies.forEach((raw) => {
    raw
      .toLowerCase()
      .split(/[/,]/)
      .forEach((part) => {
        const token = part.trim();
        if (token) result.add(ALLERGEN_ALIASES[token] ?? token);
      });
  });
  return result;
}

export function isCompatible(food: Food, dietType: DietType, allergies: Set<string>): boolean {
  if (!food.diet.includes(dietType)) return false;
  return !food.allergens.some((a) => allergies.has(a));
}

export function roundGrams(grams: number): number {
  if (grams < 15) return Math.max(1, Math.round(grams));
  return Math.max(5, Math.round(grams / 5) * 5);
}

export function macroFor(foodId: string, grams: number) {
  const food = FOODS_BY_ID[foodId];
  if (!food) throw new Error(`Unknown food: ${foodId}`);
  const factor = grams / 100;
  return {
    kcal: round1(food.per_100g.kcal * factor),
    protein_g: round1(food.per_100g.protein_g * factor),
    carbs_g: round1(food.per_100g.carbs_g * factor),
    fat_g: round1(food.per_100g.fat_g * factor),
    fiber_g: round1(food.per_100g.fiber_g * factor),
    cost_inr: round1(food.cost_per_100g_inr * factor),
  };
}

function portionLabel(food: Food, grams: number): string {
  const unit = food.units[0];
  if (unit) {
    const count = unit.grams ? grams / unit.grams : 0;
    if (count >= 0.4 && count <= 4.5) {
      if (Math.abs(count - 1) < 0.12) return `about ${unit.label} (${roundGrams(grams)} g)`;
      return `about ${count.toFixed(1)} × ${unit.label} (${roundGrams(grams)} g)`;
    }
  }
  return `${roundGrams(grams)} g`;
}

function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 23) return 'healthy';
  if (bmi < 25) return 'overweight';
  return 'obese';
}

export function calculateTargets(profile: Profile): NutritionTargets {
  const { age, gender, height_cm: height, weight_kg: weight, goal, activity_level: activity, target_weight_kg: targetWeight, budget_monthly_inr: budget } = profile;
  const genderOffset = gender === 'male' ? 5 : gender === 'female' ? -161 : -78;
  const bmr = 10 * weight + 6.25 * height - 5 * age + genderOffset;
  const tdee = bmr * ACTIVITY_FACTORS[activity];
  const heightM = height / 100;
  const bmi = weight / (heightM * heightM);
  const targetBmi = targetWeight / (heightM * heightM);
  const safetyFlags: string[] = [];
  let adjustment = GOAL_ADJUSTMENTS[goal];
  if (bmi < 18.5 && goal === 'lose_fat') {
    adjustment = 0;
    safetyFlags.push(
      'Your BMI is below 18.5, so a calorie deficit is not appropriate. This plan focuses on nourishing meals; please discuss weight goals with a doctor or dietitian.',
    );
  }
  if (bmi >= 30 && goal === 'lose_fat') adjustment = -500;
  if (targetBmi < 18.5) safetyFlags.push('Your target weight would put you below a BMI of 18.5. Consider choosing a higher, health-supporting target with a clinician.');
  if (bmi >= 40) safetyFlags.push('Your BMI is in the range where supervised medical guidance is strongly recommended before starting a new exercise or diet programme.');
  if (profile.medical_notes.trim()) safetyFlags.push('You shared a medical note. Please review this plan with your doctor or dietitian before making changes.');

  const floor = gender === 'male' ? 1500 : gender === 'female' ? 1200 : 1350;
  const targetCalories = Math.max(floor, Math.round((tdee + adjustment) / 10) * 10);
  let proteinFactor = PROTEIN_FACTORS[goal];
  if (profile.diet_type === 'vegan') proteinFactor += 0.1;
  const proteinG = Math.round((weight * proteinFactor) / 5) * 5;
  const fatG = Math.max(30, Math.round((targetCalories * 0.25) / 9));
  const carbsG = Math.max(80, Math.round((targetCalories - proteinG * 4 - fatG * 9) / 4 / 5) * 5);
  const tier: NutritionTargets['budget_tier'] = budget <= 4000 ? 'low' : budget <= 10000 ? 'medium' : 'high';
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    target_calories: targetCalories,
    protein_g: proteinG,
    carbs_g: carbsG,
    fat_g: fatG,
    fiber_g: Math.round((14 * targetCalories) / 1000),
    water_liters: round1(weight * 0.035),
    daily_budget_inr: Math.round(budget / 30),
    budget_tier: tier,
    bmi: round1(bmi),
    bmi_category: bmiCategory(bmi),
    target_bmi: round1(targetBmi),
    goal_adjustment_kcal: adjustment,
    estimated_weekly_change_kg: round1(((targetCalories - tdee) * 7) / 7700),
    safety_flags: safetyFlags,
    formula_note: 'Mifflin-St Jeor BMR × activity factor, adjusted for your goal. A general estimate, not medical advice.',
  };
}

export interface FoodEstimateRow extends MealItem {
  source: string;
}

export function estimateFoods(items: { food_id: string; grams: number }[]): {
  items: FoodEstimateRow[];
  totals: { kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number; cost_inr: number };
} {
  const rows: FoodEstimateRow[] = [];
  const totals = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0, cost_inr: 0 };
  items.forEach(({ food_id, grams }) => {
    const food = FOODS_BY_ID[food_id];
    if (!food) return;
    const macros = macroFor(food_id, grams);
    Object.keys(totals).forEach((key) => {
      totals[key as keyof typeof totals] += macros[key as keyof typeof macros];
    });
    rows.push({
      food_id,
      name: food.name,
      grams: roundGrams(grams),
      portion: portionLabel(food, grams),
      ...macros,
      source: food.source,
    });
  });
  (Object.keys(totals) as (keyof typeof totals)[]).forEach((key) => {
    totals[key] = round1(totals[key]);
  });
  return { items: rows, totals };
}

export function searchFoods(query: string, dietType?: DietType, allergies: string[] = []): Food[] {
  const q = query.trim().toLowerCase();
  const allergySet = canonicalAllergies(allergies);
  return FOODS.filter((food) => {
    if (dietType && !isCompatible(food, dietType, allergySet)) return false;
    if (!q) return true;
    return [food.name, food.category, ...food.aliases].join(' ').toLowerCase().includes(q);
  }).sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)) || a.name.localeCompare(b.name));
}

function foodItem(foodId: string, grams: number): MealItem {
  const food = FOODS_BY_ID[foodId];
  const macros = macroFor(foodId, grams);
  return {
    food_id: foodId,
    name: food.name,
    grams: roundGrams(grams),
    portion: portionLabel(food, grams),
    ...macros,
  };
}

function totalsOf(items: MealItem[]): Meal['totals'] {
  const keys: (keyof Meal['totals'])[] = ['kcal', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g', 'cost_inr'];
  const totals = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0, cost_inr: 0 };
  keys.forEach((key) => {
    totals[key] = round1(items.reduce((sum, item) => sum + item[key], 0));
  });
  return totals;
}

function slotCandidates(slot: MealSlot, diet: DietType, allergies: Set<string>, used: Set<string>): Food[] {
  return FOODS.filter(
    (food) =>
      food.meal_slots.includes(slot) &&
      isCompatible(food, diet, allergies) &&
      !used.has(food.id) &&
      !['Condiment', 'Fat'].includes(food.category),
  );
}

function pickReplacement(original: Food, slot: MealSlot, diet: DietType, allergies: Set<string>, used: Set<string>, tier: NutritionTargets['budget_tier']): Food | null {
  const candidates = slotCandidates(slot, diet, allergies, used);
  if (!candidates.length) return null;
  const costCap = tier === 'low' ? 15 : tier === 'medium' ? 35 : 200;
  return [...candidates].sort((a, b) => {
    const catA = a.category === original.category ? 0 : 1;
    const catB = b.category === original.category ? 0 : 1;
    if (catA !== catB) return catA - catB;
    const costA = a.cost_per_100g_inr <= costCap ? 0 : 1;
    const costB = b.cost_per_100g_inr <= costCap ? 0 : 1;
    if (costA !== costB) return costA - costB;
    const scoreA = Math.abs(a.per_100g.kcal - original.per_100g.kcal) / 300 + a.cost_per_100g_inr / 100;
    const scoreB = Math.abs(b.per_100g.kcal - original.per_100g.kcal) / 300 + b.cost_per_100g_inr / 100;
    return scoreA - scoreB;
  })[0];
}

function alternativesFor(slot: MealSlot, diet: DietType, allergies: Set<string>, used: Set<string>): Meal['alternatives'] {
  return slotCandidates(slot, diet, allergies, used)
    .sort((a, b) => a.cost_per_100g_inr - b.cost_per_100g_inr || b.per_100g.protein_g - a.per_100g.protein_g)
    .slice(0, 3)
    .map((food) => ({
      food_id: food.id,
      name: food.name,
      why: `Similar ${slot.replace('_', ' ')} option · about ₹${Math.round(food.cost_per_100g_inr)}/100 g`,
    }));
}

function scaleItems(items: MealItem[], factor: number): MealItem[] {
  return items.map((item) => foodItem(item.food_id, roundGrams(item.grams * factor)));
}

export function generateNutritionPlan(profile: Profile, options: { variation?: number; planDate?: string } = {}): NutritionPlan {
  const targets = calculateTargets(profile);
  const diet = profile.diet_type;
  const allergies = canonicalAllergies(profile.allergies);
  const tier = targets.budget_tier;
  const mealsPerDay = clamp(profile.meals_per_day, 3, 6);
  const { slots, shares } = SLOT_SHARES[mealsPerDay];
  const template = NUTRITION_DATA.templates[diet]?.[tier] ?? NUTRITION_DATA.templates.vegetarian[tier];
  const variation = options.variation ?? 0;
  const seed = 1000 + variation * 37 + [...diet].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const rng = makeRng(seed);

  const baseMeals: Record<string, MealItem[]> = {};
  const usedAll = new Set<string>();
  slots.forEach((slot) => {
    let rawItems = template[slot] ?? [];
    if (!rawItems.length) rawItems = [{ food_id: slot === 'mid_morning' || slot === 'bedtime' ? 'banana' : 'curd', grams: 100 }];
    const chosen: MealItem[] = [];
    const usedLocal = new Set<string>();
    rawItems.forEach((raw) => {
      let fid = raw.food_id;
      let grams = raw.grams;
      const food = FOODS_BY_ID[fid];
      if (!food) return;
      if (!isCompatible(food, diet, allergies) || usedLocal.has(fid)) {
        const replacement = pickReplacement(food, slot, diet, allergies, new Set([...usedAll, ...usedLocal]), tier);
        if (!replacement) return;
        const ratio = food.per_100g.kcal / Math.max(replacement.per_100g.kcal, 1);
        fid = replacement.id;
        grams = roundGrams(Math.max(20, grams * ratio));
      }
      if (usedLocal.has(fid)) return;
      usedLocal.add(fid);
      usedAll.add(fid);
      chosen.push(foodItem(fid, grams));
    });
    if (!chosen.length) {
      slotCandidates(slot, diet, allergies, new Set())
        .slice(0, 2)
        .forEach((food) => {
          usedLocal.add(food.id);
          usedAll.add(food.id);
          chosen.push(foodItem(food.id, 100));
        });
    }
    baseMeals[slot] = chosen;
  });

  if (variation) {
    (['breakfast', 'dinner'] as MealSlot[]).forEach((slot) => {
      const meal = baseMeals[slot];
      if (!meal?.length) return;
      const idx = Math.floor(rng() * meal.length);
      const current = meal[idx];
      const original = FOODS_BY_ID[current.food_id];
      const replacement = pickReplacement(original, slot, diet, allergies, new Set([...usedAll].filter((id) => id !== current.food_id)), tier);
      if (replacement && replacement.id !== current.food_id) {
        const ratio = original.per_100g.kcal / Math.max(replacement.per_100g.kcal, 1);
        const newGrams = roundGrams(Math.max(20, current.grams * ratio));
        usedAll.delete(current.food_id);
        usedAll.add(replacement.id);
        meal[idx] = foodItem(replacement.id, newGrams);
      }
    });
  }

  const meals: { slot: MealSlot; items: MealItem[] }[] = slots.map((slot) => {
    const items = baseMeals[slot];
    const baseKcal = items.reduce((sum, item) => sum + item.kcal, 0) || 1;
    const targetMealKcal = targets.target_calories * (shares[slot] ?? 0.25);
    const factor = clamp(targetMealKcal / baseKcal, 0.55, 2);
    return { slot, items: scaleItems(items, factor) };
  });

  const allItems = () => meals.flatMap((meal) => meal.items);
  const usedIds = () => new Set(allItems().map((item) => item.food_id));

  let additions = 0;
  while (additions < 2) {
    const current = totalsOf(allItems());
    const gap = targets.protein_g - current.protein_g;
    if (gap <= Math.max(4, targets.protein_g * 0.05)) break;
    const used = usedIds();
    const boosters = BOOSTERS.map((id) => FOODS_BY_ID[id]).filter(
      (food): food is Food => Boolean(food) && isCompatible(food, diet, allergies) && !used.has(food.id),
    );
    if (!boosters.length) break;
    // Prefer protein per rupee so the plan stays affordable, then protein density.
    boosters.sort((a, b) => {
      const valueA = a.per_100g.protein_g / Math.max(a.cost_per_100g_inr, 1);
      const valueB = b.per_100g.protein_g / Math.max(b.cost_per_100g_inr, 1);
      if (Math.abs(valueA - valueB) > 0.03) return valueB - valueA;
      return b.per_100g.protein_g - a.per_100g.protein_g;
    });
    const booster = boosters[0];
    const grams = roundGrams(Math.max(50, Math.min(180, (gap / Math.max(booster.per_100g.protein_g, 1)) * 100 * 0.9)));
    const isDrink = ['milk', 'buttermilk', 'curd'].includes(booster.id);
    const preferredSlots: MealSlot[] = isDrink
      ? ['snack', 'breakfast', 'mid_morning', 'bedtime']
      : ['lunch', 'dinner', 'snack', 'breakfast'];
    const eligibleSlots = preferredSlots.filter((s) => slots.includes(s) && booster.meal_slots.includes(s));
    const targetSlot = eligibleSlots[Math.min(additions, Math.max(eligibleSlots.length - 1, 0))] ?? eligibleSlots[0] ?? slots[0];
    const meal = meals.find((m) => m.slot === targetSlot);
    if (!meal) break;
    meal.items.push(foodItem(booster.id, grams));
    additions += 1;
  }

  const current = totalsOf(allItems());
  if (current.kcal > targets.target_calories * 1.15) {
    // Do not scale so far that protein falls below target; calories may stay slightly high.
    const calorieFactor = (targets.target_calories * 1.08) / current.kcal;
    const proteinFloorFactor = (targets.protein_g * 0.97) / Math.max(current.protein_g, 1);
    const factor = Math.max(calorieFactor, proteinFloorFactor);
    if (factor < 0.98) {
      meals.forEach((meal) => {
        meal.items = scaleItems(meal.items, factor);
      });
    }
  }

  let guard = 0;
  while (totalsOf(allItems()).cost_inr > targets.daily_budget_inr * 1.12 && guard < 6) {
    guard += 1;
    const expensive = [...allItems()].sort((a, b) => b.cost_inr - a.cost_inr);
    let changed = false;
    for (const item of expensive) {
      for (const altId of CHEAP_SWAPS[item.food_id] ?? []) {
        const alt = FOODS_BY_ID[altId];
        if (!alt || usedIds().has(altId) || !isCompatible(alt, diet, allergies)) continue;
        if (alt.cost_per_100g_inr >= FOODS_BY_ID[item.food_id].cost_per_100g_inr) continue;
        const meal = meals.find((m) => m.items.some((mi) => mi.food_id === item.food_id));
        if (!meal) continue;
        const idx = meal.items.findIndex((mi) => mi.food_id === item.food_id);
        const ratio = (meal.items[idx].kcal / Math.max(alt.per_100g.kcal, 1)) * 100;
        meal.items[idx] = foodItem(altId, roundGrams(ratio));
        changed = true;
        break;
      }
      if (changed) break;
    }
    if (!changed) break;
  }

  const used = usedIds();
  const finalMeals: Meal[] = meals.map((meal) => ({
    slot: meal.slot,
    title: SLOT_TITLES[meal.slot],
    time_hint: SLOT_TIMES[meal.slot],
    items: meal.items,
    totals: totalsOf(meal.items),
    alternatives: alternativesFor(meal.slot, diet, allergies, used),
  }));
  const totals = totalsOf(allItems());
  const cost = totals.cost_inr;
  return {
    id: uid('np'),
    plan_date: options.planDate ?? todayISO(),
    title: `Indian ${diet.replace('_', ' ')} plan · ${tier} budget`,
    targets,
    meals: finalMeals,
    totals: {
      ...totals,
      target_calories: targets.target_calories,
      target_protein_g: targets.protein_g,
      calorie_gap: round1(targets.target_calories - totals.kcal),
      protein_gap: round1(targets.protein_g - totals.protein_g),
      cost_per_day_inr: cost,
      daily_budget_inr: targets.daily_budget_inr,
      within_budget: cost <= targets.daily_budget_inr * 1.12,
      estimated_monthly_cost_inr: Math.round(cost * 30),
    },
    coach_note:
      'Demo coach note: protein is spread across the day and the plan uses familiar Indian foods. If a meal feels too large, split it in two; if you are still hungry, add a fruit or buttermilk.',
    generated_by: 'fitmitra_rules',
    created_at: nowISO(),
    variation,
    diet_type: diet,
    allergies: [...allergies].sort(),
    note: 'Calories, protein and cost are estimates from the structured IFCT/USDA-derived dataset; portions are cooked weights unless a food name says dry.',
  };
}

export function prettyGoal(goal: Goal): string {
  return GOAL_LABELS[goal];
}

export function prettySlot(slot: MealSlot): string {
  return titleCase(slot);
}

export { roundTo };
