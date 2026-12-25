import type { ChatMessage, Habit, MealLog, Profile, RecoveryLog, UserData } from '../types';
import { addDaysISO, lastNDates, startOfWeekISO, todayISO, weekdayIndex } from '../lib/dates';
import { generateNutritionPlan, generateWorkoutPlan } from '../lib/engines';
import { scoreRecovery } from '../lib/recovery';
import { hashPassword, nowISO, uid } from '../lib/utils';

export const DEMO_USER_ID = 'user_demo';
export const DEMO_EMAIL = 'demo@fitmitra.app';
export const DEMO_PASSWORD = 'FitMitraDemo#2026';
export const DEMO_NAME = 'Aarav Sharma';

export const DEMO_PROFILE: Profile = {
  age: 29,
  gender: 'male',
  height_cm: 175,
  weight_kg: 78.2,
  target_weight_kg: 72,
  goal: 'lose_fat',
  experience: 'beginner',
  activity_level: 'moderate',
  workout_place: 'gym',
  workout_days_per_week: 5,
  available_minutes: 45,
  diet_type: 'non_vegetarian',
  allergies: [],
  budget_monthly_inr: 10000,
  workout_limitations: 'Mild knee discomfort with jumping',
  medical_notes: '',
  meals_per_day: 4,
  preferred_language: 'en',
  voice_enabled: true,
  onboarding_completed: true,
};

export function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function builtInHabits(): Habit[] {
  const createdAt = nowISO();
  return [
    { id: 'habit_water', name: 'Drink 3 litres of water', icon: 'droplet', target_per_week: 7, is_builtin: true, is_active: true, created_at: createdAt },
    { id: 'habit_walk', name: '10-minute walk after lunch', icon: 'footprints', target_per_week: 6, is_builtin: true, is_active: true, created_at: createdAt },
    { id: 'habit_sleep', name: 'Lights out by 11 pm', icon: 'moon', target_per_week: 6, is_builtin: true, is_active: true, created_at: createdAt },
    { id: 'habit_mobility', name: '5 minutes of mobility', icon: 'stretch', target_per_week: 5, is_builtin: true, is_active: true, created_at: createdAt },
    { id: 'habit_sugar', name: 'No sugary drinks', icon: 'cup', target_per_week: 6, is_builtin: true, is_active: true, created_at: createdAt },
  ];
}

export function welcomeMessage(firstName: string): ChatMessage {
  return {
    id: uid('msg'),
    role: 'assistant',
    content: `Namaste ${firstName}! I'm FitMitra, your demo coach. Ask me anything about workouts, Indian meals, protein, weight, sleep or habits — in English, Telugu or Hindi. You can type below or use the mic button to speak.`,
    language: 'en',
    mode: 'demo',
    created_at: nowISO(),
    follow_ups: ['What should I eat for protein?', 'Show my workout for today', 'How do I stay consistent?'],
  };
}

/** Used after onboarding: plans + built-in habits, no fake history. */
export function makeInitialUserData(profile: Profile): UserData {
  const first = profile.preferred_language === 'te' ? 'నమస్తే' : profile.preferred_language === 'hi' ? 'नमस्ते' : 'Namaste';
  const welcome = welcomeMessage('');
  welcome.content = welcome.content.replace('Namaste', first);
  return {
    profile,
    workoutPlan: generateWorkoutPlan(profile, { weekStart: startOfWeekISO(), variation: 0 }),
    nutritionPlan: generateNutritionPlan(profile, { variation: 0 }),
    exerciseLogs: [],
    mealLogs: [],
    habits: builtInHabits(),
    habitLogs: [],
    weightLogs: [{ id: uid('wt'), date: todayISO(), weight_kg: profile.weight_kg, note: 'Starting weight', created_at: nowISO() }],
    recoveryLogs: [],
    chat: [welcome],
    seeded: false,
  };
}

/** Realistic 21-day history for the demo account, generated relative to today's date. */
export function buildDemoData(): UserData {
  const data = makeInitialUserData(DEMO_PROFILE);
  const rng = makeRng(20261225);
  const today = todayISO();
  const plan = data.workoutPlan!;
  const nutrition = data.nutritionPlan!;
  const dates = lastNDates(21, today);
  const habitProbability: Record<string, number> = {
    habit_water: 0.84,
    habit_walk: 0.74,
    habit_sleep: 0.6,
    habit_mobility: 0.55,
    habit_sugar: 0.68,
  };

  dates.forEach((date) => {
    const isToday = date === today;
    const dayIndex = weekdayIndex(date);
    const day = plan.days[dayIndex];

    // Workouts: mostly follow the plan, with a realistic missed session or two.
    if (!isToday && day.type === 'workout' && rng() < 0.87) {
      data.exerciseLogs.push({
        id: uid('ex'),
        date,
        workout_name: day.title,
        duration_minutes: Math.max(20, day.estimated_minutes - Math.floor(rng() * 8)),
        calories_burned: Math.round(day.calories_burn * (0.85 + rng() * 0.25)),
        plan_day_index: dayIndex,
        notes: rng() < 0.25 ? 'Felt strong; kept the last set in reserve.' : '',
        created_at: `${date}T07:45:00.000Z`,
      });
    }

    // Meals: today only breakfast is logged so the judge can log lunch/dinner themselves.
    nutrition.meals.forEach((meal) => {
      if (isToday && meal.slot !== 'breakfast') return;
      const skipChance = meal.slot === 'snack' ? 0.18 : meal.slot === 'breakfast' ? 0.04 : 0.06;
      if (!isToday && rng() < skipChance) return;
      meal.items.forEach((item) => {
        const log: MealLog = {
          id: uid('meal'),
          date,
          meal_type: meal.slot,
          food_id: item.food_id,
          food_name: item.name,
          grams: item.grams,
          calories: item.kcal,
          protein_g: item.protein_g,
          carbs_g: item.carbs_g,
          fat_g: item.fat_g,
          source: 'plan',
          created_at: `${date}T08:15:00.000Z`,
        };
        data.mealLogs.push(log);
      });
    });

    // Habits: today only two are done, leaving room to tick the rest.
    data.habits.forEach((habit) => {
      const done = isToday ? ['habit_water', 'habit_walk'].includes(habit.id) : rng() < (habitProbability[habit.id] ?? 0.65);
      if (done) data.habitLogs.push({ habit_id: habit.id, date });
    });
  });

  // Weight: 11 readings over 21 days, gently trending down with daily noise.
  for (let daysAgo = 20; daysAgo >= 0; daysAgo -= 2) {
    const date = addDaysISO(today, -daysAgo);
    const base = 79.7 - (20 - daysAgo) * 0.07;
    const weight = daysAgo === 0 ? 78.2 : Math.round((base + (rng() - 0.5) * 0.32) * 10) / 10;
    data.weightLogs.push({
      id: uid('wt'),
      date,
      weight_kg: weight,
      note: daysAgo === 0 ? 'Morning weigh-in' : '',
      created_at: `${date}T06:45:00.000Z`,
    });
  }

  // Recovery check-ins for the last six days; today is left blank for the demo.
  const recoveryPatterns = [
    { sleep: 6.6, soreness: 3, energy: 3, stress: 3, hr: 74 },
    { sleep: 7.2, soreness: 2, energy: 4, stress: 2, hr: 70 },
    { sleep: 6.2, soreness: 4, energy: 2, stress: 4, hr: 76 },
    { sleep: 7.6, soreness: 2, energy: 4, stress: 2, hr: 69 },
    { sleep: 7.0, soreness: 3, energy: 3, stress: 3, hr: 72 },
    { sleep: 7.8, soreness: 2, energy: 4, stress: 2, hr: 68 },
  ];
  recoveryPatterns.forEach((pattern, index) => {
    const date = addDaysISO(today, -(recoveryPatterns.length - index));
    const result = scoreRecovery({ sleep_hours: pattern.sleep, soreness: pattern.soreness, energy: pattern.energy, stress: pattern.stress, resting_hr: pattern.hr });
    const log: RecoveryLog = {
      id: uid('rec'),
      date,
      sleep_hours: pattern.sleep,
      soreness: pattern.soreness,
      energy: pattern.energy,
      stress: pattern.stress,
      resting_hr: pattern.hr,
      notes: '',
      score: result.score,
      status: result.status,
      advice: result.advice,
      created_at: `${date}T07:00:00.000Z`,
    };
    data.recoveryLogs.push(log);
  });

  data.seeded = true;
  return data;
}

export function demoUserRecord() {
  return {
    id: DEMO_USER_ID,
    name: DEMO_NAME,
    email: DEMO_EMAIL,
    passwordHash: hashPassword(DEMO_PASSWORD),
    isDemo: true,
    createdAt: nowISO(),
  };
}
