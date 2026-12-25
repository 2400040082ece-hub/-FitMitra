export type Language = 'en' | 'te' | 'hi';
export type Goal = 'lose_fat' | 'build_muscle' | 'maintain' | 'improve_endurance' | 'general_fitness';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type WorkoutPlace = 'home' | 'gym' | 'both';
export type DietType = 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian';
export type Gender = 'male' | 'female' | 'other';
export type MealSlot = 'breakfast' | 'mid_morning' | 'lunch' | 'snack' | 'dinner' | 'bedtime';

export interface Profile {
  age: number;
  gender: Gender;
  height_cm: number;
  weight_kg: number;
  target_weight_kg: number;
  goal: Goal;
  experience: Experience;
  activity_level: ActivityLevel;
  workout_place: WorkoutPlace;
  workout_days_per_week: number;
  available_minutes: number;
  diet_type: DietType;
  allergies: string[];
  budget_monthly_inr: number;
  workout_limitations: string;
  medical_notes: string;
  meals_per_day: number;
  preferred_language: Language;
  voice_enabled: boolean;
  onboarding_completed: boolean;
}

export type ProfileDraft = Omit<Profile, 'onboarding_completed'>;

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isDemo: boolean;
  createdAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: 'legs' | 'push' | 'pull' | 'core' | 'cardio' | 'mobility';
  muscle_group: string;
  equipment: string;
  level: Experience;
  sets: number;
  reps: string;
  rest_sec: number;
  minutes: number;
  instructions: string;
  beginner_alternative: string;
  home_alternative: string;
  gym_alternative: string;
  avoid_for: string[];
  calories_per_min: number;
  place?: ('home' | 'gym')[];
  goals?: Goal[];
}

export interface WorkoutDay {
  day_index: number;
  weekday: string;
  type: 'workout' | 'rest' | 'mobility';
  title: string;
  focus: string;
  estimated_minutes: number;
  calories_burn: number;
  warmup: string[];
  exercises: Exercise[];
  cooldown: string[];
  coach_tip: string;
}

export interface WorkoutPlan {
  id: string;
  week_start: string;
  title: string;
  goal: Goal;
  place: 'home' | 'gym';
  days: WorkoutDay[];
  summary: {
    sessions_per_week: number;
    training_days: { day_index: number; weekday: string; title: string }[];
    rest_days: string[];
    mobility_day: string | null;
    place: 'home' | 'gym';
    equipment: string[];
    estimated_weekly_minutes: number;
    estimated_weekly_calories_burn: number;
    limitations_considered: string[];
    focus_areas: string[];
  };
  coach_note: string | null;
  generated_by: 'fitmitra_rules';
  created_at: string;
  variation: number;
  note: string;
}

export interface FoodUnit {
  label: string;
  grams: number;
}

export interface Per100g {
  kcal: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  fiber_g: number;
}

export interface Food {
  id: string;
  name: string;
  aliases: string[];
  category: string;
  per_100g: Per100g;
  units: FoodUnit[];
  cost_per_100g_inr: number;
  diet: DietType[];
  allergens: string[];
  meal_slots: MealSlot[];
  source: string;
  note: string;
}

export interface MealItem {
  food_id: string;
  name: string;
  grams: number;
  portion: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  cost_inr: number;
}

export interface MealAlternative {
  food_id: string;
  name: string;
  why: string;
}

export interface Meal {
  slot: MealSlot;
  title: string;
  time_hint: string;
  items: MealItem[];
  totals: { kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number; cost_inr: number };
  alternatives: MealAlternative[];
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  target_calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  water_liters: number;
  daily_budget_inr: number;
  budget_tier: 'low' | 'medium' | 'high';
  bmi: number;
  bmi_category: string;
  target_bmi: number;
  goal_adjustment_kcal: number;
  estimated_weekly_change_kg: number;
  safety_flags: string[];
  formula_note: string;
}

export interface NutritionPlan {
  id: string;
  plan_date: string;
  title: string;
  targets: NutritionTargets;
  meals: Meal[];
  totals: {
    kcal: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fiber_g: number;
    cost_inr: number;
    target_calories: number;
    target_protein_g: number;
    calorie_gap: number;
    protein_gap: number;
    cost_per_day_inr: number;
    daily_budget_inr: number;
    within_budget: boolean;
    estimated_monthly_cost_inr: number;
  };
  coach_note: string | null;
  generated_by: 'fitmitra_rules';
  created_at: string;
  variation: number;
  diet_type: DietType;
  allergies: string[];
  note: string;
}

export interface ExerciseLog {
  id: string;
  date: string;
  workout_name: string;
  duration_minutes: number;
  calories_burned: number;
  plan_day_index: number | null;
  notes: string;
  created_at: string;
}

export interface MealLog {
  id: string;
  date: string;
  meal_type: MealSlot;
  food_id: string | null;
  food_name: string;
  grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  source: 'plan' | 'manual' | 'estimator';
  created_at: string;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  target_per_week: number;
  is_builtin: boolean;
  is_active: boolean;
  created_at: string;
}

export interface HabitLog {
  habit_id: string;
  date: string;
}

export interface WeightLog {
  id: string;
  date: string;
  weight_kg: number;
  note: string;
  created_at: string;
}

export interface RecoveryLog {
  id: string;
  date: string;
  sleep_hours: number;
  soreness: number;
  energy: number;
  stress: number;
  resting_hr: number | null;
  notes: string;
  score: number;
  status: string;
  advice: string[];
  created_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: Language;
  mode: 'demo';
  created_at: string;
  follow_ups?: string[];
}

export interface UserData {
  profile: Profile | null;
  workoutPlan: WorkoutPlan | null;
  nutritionPlan: NutritionPlan | null;
  exerciseLogs: ExerciseLog[];
  mealLogs: MealLog[];
  habits: Habit[];
  habitLogs: HabitLog[];
  weightLogs: WeightLog[];
  recoveryLogs: RecoveryLog[];
  chat: ChatMessage[];
  seeded: boolean;
}

export interface AppState {
  version: 1;
  users: StoredUser[];
  dataByUser: Record<string, UserData>;
  currentUserId: string | null;
}

export interface FoodDataset {
  meta: {
    version: string;
    basis: string;
    sources: string[];
    derivation: string;
    cost_note: string;
    disclaimer: string;
    foods: number;
  };
  foods: Food[];
  templates: Record<DietType, Record<'low' | 'medium' | 'high', Partial<Record<MealSlot, { food_id: string; grams: number }[]>>>>;
}

export const DEFAULT_PROFILE: ProfileDraft = {
  age: 28,
  gender: 'other',
  height_cm: 170,
  weight_kg: 70,
  target_weight_kg: 68,
  goal: 'general_fitness',
  experience: 'beginner',
  activity_level: 'light',
  workout_place: 'home',
  workout_days_per_week: 3,
  available_minutes: 30,
  diet_type: 'vegetarian',
  allergies: [],
  budget_monthly_inr: 6000,
  workout_limitations: '',
  medical_notes: '',
  meals_per_day: 4,
  preferred_language: 'en',
  voice_enabled: true,
};

export const EMPTY_USER_DATA: UserData = {
  profile: null,
  workoutPlan: null,
  nutritionPlan: null,
  exerciseLogs: [],
  mealLogs: [],
  habits: [],
  habitLogs: [],
  weightLogs: [],
  recoveryLogs: [],
  chat: [],
  seeded: false,
};
