import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  AppState,
  ChatMessage,
  ExerciseLog,
  Habit,
  Language,
  MealLog,
  MealSlot,
  Profile,
  ProfileDraft,
  RecoveryLog,
  UserData,
  WeightLog,
  WorkoutPlan,
} from '../types';
import { EMPTY_USER_DATA } from '../types';
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_USER_ID,
  buildDemoData,
  builtInHabits,
  demoUserRecord,
  makeInitialUserData,
  welcomeMessage,
} from '../data/seed';
import { startOfWeekISO, todayISO } from '../lib/dates';
import { computeAnalytics } from '../lib/analytics';
import { answerQuestion, type CoachContext } from '../lib/demoCoach';
import { FOODS_BY_ID, calculateTargets, generateNutritionPlan, generateWorkoutPlan, getWorkoutDay, macroFor } from '../lib/engines';
import { getTranslations } from '../lib/i18n';
import { scoreRecovery, type RecoveryInput } from '../lib/recovery';
import { hashPassword, nowISO, uid } from '../lib/utils';

const STORAGE_KEY = 'fitmitra-frontend-prototype-v1';

interface AuthResult {
  ok: boolean;
  error?: string;
}

export interface LogWorkoutInput {
  date?: string;
  workout_name?: string;
  duration_minutes?: number;
  calories_burned?: number;
  plan_day_index?: number | null;
  notes?: string;
}

export interface LogMealInput {
  date?: string;
  meal_type: MealSlot;
  items: { food_id: string; grams: number }[];
  source?: MealLog['source'];
}

interface AppContextValue {
  state: AppState;
  currentUser: AppState['users'][number] | null;
  data: UserData;
  profile: Profile | null;
  workoutPlan: WorkoutPlan | null;
  nutritionPlan: UserData['nutritionPlan'];
  isAuthenticated: boolean;
  isOnboarded: boolean;
  language: Language;
  t: ReturnType<typeof getTranslations>;
  demoEmail: string;
  demoPassword: string;
  register: (name: string, email: string, password: string) => AuthResult;
  login: (email: string, password: string) => AuthResult;
  loginDemo: () => void;
  logout: () => void;
  completeOnboarding: (draft: ProfileDraft) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  saveProfileAndRegenerate: (profile: Profile) => void;
  regenerateWorkoutPlan: (place?: 'home' | 'gym') => WorkoutPlan | null;
  regenerateNutritionPlan: () => void;
  regenerateAllPlans: () => void;
  logWorkout: (input: LogWorkoutInput) => ExerciseLog | null;
  logMeal: (input: LogMealInput) => number;
  addWeight: (weightKg: number, note?: string, date?: string) => WeightLog | null;
  saveRecovery: (input: RecoveryInput & { date?: string }) => RecoveryLog | null;
  toggleHabit: (habitId: string, date?: string) => void;
  addHabit: (name: string, icon: string, targetPerWeek: number) => Habit | null;
  deleteHabit: (habitId: string) => void;
  sendChat: (message: string, language: Language) => ChatMessage | null;
  clearChat: () => void;
  resetDemo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function createInitialState(): AppState {
  const demo = demoUserRecord();
  return {
    version: 1,
    users: [demo],
    dataByUser: { [demo.id]: buildDemoData() },
    currentUserId: null,
  };
}

function loadState(): AppState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.users) || !parsed.dataByUser) return createInitialState();
    const demo = demoUserRecord();
    if (!parsed.users.some((user) => user.id === DEMO_USER_ID)) {
      parsed.users.push(demo);
    }
    if (!parsed.dataByUser[DEMO_USER_ID]) parsed.dataByUser[DEMO_USER_ID] = buildDemoData();
    return parsed;
  } catch {
    return createInitialState();
  }
}

function emptyData(): UserData {
  return {
    ...EMPTY_USER_DATA,
    habits: builtInHabits(),
    habitLogs: [],
    exerciseLogs: [],
    mealLogs: [],
    weightLogs: [],
    recoveryLogs: [],
    chat: [],
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be full or blocked; the in-memory session still works.
    }
  }, [state]);

  const currentUser = useMemo(() => state.users.find((user) => user.id === state.currentUserId) ?? null, [state]);
  const data = useMemo<UserData>(() => {
    if (!state.currentUserId) return { ...EMPTY_USER_DATA };
    return state.dataByUser[state.currentUserId] ?? { ...EMPTY_USER_DATA };
  }, [state]);
  const profile = data.profile;
  const workoutPlan = data.workoutPlan;
  const nutritionPlan = data.nutritionPlan;
  const language = profile?.preferred_language ?? 'en';
  const t = useMemo(() => getTranslations(language), [language]);

  const updateData = useCallback((updater: (previous: UserData) => UserData) => {
    setState((previous) => {
      const userId = previous.currentUserId;
      if (!userId) return previous;
      const previousData = previous.dataByUser[userId] ?? emptyData();
      const nextData = updater(previousData);
      return { ...previous, dataByUser: { ...previous.dataByUser, [userId]: nextData } };
    });
  }, []);

  const register = useCallback(
    (name: string, email: string, password: string): AuthResult => {
      const cleanName = name.trim().replace(/\s+/g, ' ');
      const cleanEmail = email.trim().toLowerCase();
      if (cleanName.length < 2) return { ok: false, error: 'Please enter your name (at least 2 characters).' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, error: 'Please enter a valid email address.' };
      if (password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return { ok: false, error: 'Password must include at least one letter and one number.' };
      if (state.users.some((user) => user.email === cleanEmail)) return { ok: false, error: 'An account with this email already exists. Try signing in.' };
      const user = {
        id: uid('user'),
        name: cleanName,
        email: cleanEmail,
        passwordHash: hashPassword(password),
        isDemo: false,
        createdAt: nowISO(),
      };
      setState((previous) => ({
        ...previous,
        users: [...previous.users, user],
        dataByUser: { ...previous.dataByUser, [user.id]: emptyData() },
        currentUserId: user.id,
      }));
      return { ok: true };
    },
    [state.users],
  );

  const login = useCallback(
    (email: string, password: string): AuthResult => {
      const cleanEmail = email.trim().toLowerCase();
      const user = state.users.find((candidate) => candidate.email === cleanEmail);
      if (!user || user.passwordHash !== hashPassword(password)) return { ok: false, error: 'Email or password is incorrect.' };
      setState((previous) => ({ ...previous, currentUserId: user.id }));
      return { ok: true };
    },
    [state.users],
  );

  const loginDemo = useCallback(() => {
    setState((previous) => {
      const demo = previous.users.find((user) => user.id === DEMO_USER_ID) ?? demoUserRecord();
      const users = previous.users.some((user) => user.id === DEMO_USER_ID) ? previous.users : [...previous.users, demo];
      return {
        ...previous,
        users,
        dataByUser: { ...previous.dataByUser, [DEMO_USER_ID]: buildDemoData() },
        currentUserId: DEMO_USER_ID,
      };
    });
  }, []);

  const logout = useCallback(() => {
    setState((previous) => ({ ...previous, currentUserId: null }));
  }, []);

  const completeOnboarding = useCallback(
    (draft: ProfileDraft) => {
      const nextProfile: Profile = { ...draft, onboarding_completed: true };
      updateData(() => makeInitialUserData(nextProfile));
    },
    [updateData],
  );

  const updateProfile = useCallback(
    (patch: Partial<Profile>) => {
      updateData((previous) => {
        if (!previous.profile) return previous;
        return { ...previous, profile: { ...previous.profile, ...patch } };
      });
    },
    [updateData],
  );

  const saveProfileAndRegenerate = useCallback(
    (nextProfile: Profile) => {
      const nextWorkout = generateWorkoutPlan(nextProfile, { weekStart: startOfWeekISO(), variation: (workoutPlan?.variation ?? 0) + 1 });
      const nextNutrition = generateNutritionPlan(nextProfile, { variation: (nutritionPlan?.variation ?? 0) + 1 });
      updateData((previous) => ({
        ...previous,
        profile: nextProfile,
        workoutPlan: nextWorkout,
        nutritionPlan: nextNutrition,
      }));
    },
    [workoutPlan, nutritionPlan, updateData],
  );

  const regenerateWorkoutPlan = useCallback(
    (place?: 'home' | 'gym') => {
      if (!profile) return null;
      const next = generateWorkoutPlan(profile, {
        weekStart: startOfWeekISO(),
        variation: (workoutPlan?.variation ?? 0) + 1,
        place,
      });
      updateData((previous) => ({ ...previous, workoutPlan: next }));
      return next;
    },
    [profile, workoutPlan, updateData],
  );

  const regenerateNutritionPlan = useCallback(() => {
    if (!profile) return;
    const next = generateNutritionPlan(profile, { variation: (nutritionPlan?.variation ?? 0) + 1 });
    updateData((previous) => ({ ...previous, nutritionPlan: next }));
  }, [profile, nutritionPlan, updateData]);

  const regenerateAllPlans = useCallback(() => {
    if (!profile) return;
    const nextWorkout = generateWorkoutPlan(profile, { weekStart: startOfWeekISO(), variation: (workoutPlan?.variation ?? 0) + 1 });
    const nextNutrition = generateNutritionPlan(profile, { variation: (nutritionPlan?.variation ?? 0) + 1 });
    updateData((previous) => ({ ...previous, workoutPlan: nextWorkout, nutritionPlan: nextNutrition }));
  }, [profile, workoutPlan, nutritionPlan, updateData]);

  const logWorkout = useCallback(
    (input: LogWorkoutInput): ExerciseLog | null => {
      if (!profile) return null;
      const date = input.date ?? todayISO();
      const day = input.plan_day_index !== undefined && input.plan_day_index !== null ? workoutPlan?.days[input.plan_day_index] ?? null : getWorkoutDay(workoutPlan, date);
      const dayIndex = input.plan_day_index !== undefined ? input.plan_day_index : day?.day_index ?? null;
      const existing = data.exerciseLogs.find((log) => log.date === date && dayIndex !== null && log.plan_day_index === dayIndex);
      if (existing && input.plan_day_index !== null) return existing;
      const log: ExerciseLog = {
        id: uid('ex'),
        date,
        workout_name: input.workout_name?.trim() || day?.title || 'Workout',
        duration_minutes: input.duration_minutes ?? day?.estimated_minutes ?? 30,
        calories_burned: input.calories_burned ?? day?.calories_burn ?? 150,
        plan_day_index: dayIndex,
        notes: input.notes?.trim() ?? '',
        created_at: nowISO(),
      };
      updateData((previous) => ({ ...previous, exerciseLogs: [...previous.exerciseLogs, log] }));
      return log;
    },
    [profile, workoutPlan, data.exerciseLogs, updateData],
  );

  const logMeal = useCallback(
    (input: LogMealInput): number => {
      if (!profile) return 0;
      const date = input.date ?? todayISO();
      const source = input.source ?? 'plan';
      const existingKeys = new Set(
        data.mealLogs
          .filter((log) => log.date === date && log.meal_type === input.meal_type)
          .map((log) => `${log.food_id ?? log.food_name}|${Math.round(log.grams)}`),
      );
      const newLogs: MealLog[] = [];
      input.items.forEach((item) => {
        const key = `${item.food_id}|${Math.round(item.grams)}`;
        if (existingKeys.has(key)) return;
        existingKeys.add(key);
        const macros = macroFor(item.food_id, item.grams);
        newLogs.push({
          id: uid('meal'),
          date,
          meal_type: input.meal_type,
          food_id: item.food_id,
          food_name: FOODS_BY_ID[item.food_id]?.name ?? item.food_id.replace(/_/g, ' '),
          grams: item.grams,
          calories: macros.kcal,
          protein_g: macros.protein_g,
          carbs_g: macros.carbs_g,
          fat_g: macros.fat_g,
          source,
          created_at: nowISO(),
        });
      });
      if (newLogs.length) updateData((previous) => ({ ...previous, mealLogs: [...previous.mealLogs, ...newLogs] }));
      return newLogs.length;
    },
    [profile, data.mealLogs, updateData],
  );

  const addWeight = useCallback(
    (weightKg: number, note = '', date = todayISO()): WeightLog | null => {
      if (!profile) return null;
      const existing = data.weightLogs.find((log) => log.date === date);
      const log: WeightLog = {
        id: existing?.id ?? uid('wt'),
        date,
        weight_kg: Math.round(weightKg * 10) / 10,
        note: note.trim(),
        created_at: existing?.created_at ?? nowISO(),
      };
      const nextLogs = [...data.weightLogs.filter((item) => item.date !== date), log].sort((a, b) => a.date.localeCompare(b.date));
      const latest = nextLogs[nextLogs.length - 1];
      updateData((previous) => ({
        ...previous,
        weightLogs: nextLogs,
        profile: previous.profile && latest.date >= date ? { ...previous.profile, weight_kg: latest.weight_kg } : previous.profile,
      }));
      return log;
    },
    [profile, data.weightLogs, updateData],
  );

  const saveRecovery = useCallback(
    (input: RecoveryInput & { date?: string }): RecoveryLog | null => {
      if (!profile) return null;
      const date = input.date ?? todayISO();
      const result = scoreRecovery(input);
      const existing = data.recoveryLogs.find((log) => log.date === date);
      const log: RecoveryLog = {
        id: existing?.id ?? uid('rec'),
        date,
        sleep_hours: input.sleep_hours,
        soreness: input.soreness,
        energy: input.energy,
        stress: input.stress,
        resting_hr: input.resting_hr ?? null,
        notes: input.notes?.trim() ?? '',
        score: result.score,
        status: result.status,
        advice: result.advice,
        created_at: existing?.created_at ?? nowISO(),
      };
      updateData((previous) => ({
        ...previous,
        recoveryLogs: [...previous.recoveryLogs.filter((item) => item.date !== date), log].sort((a, b) => a.date.localeCompare(b.date)),
      }));
      return log;
    },
    [profile, data.recoveryLogs, updateData],
  );

  const toggleHabit = useCallback(
    (habitId: string, date = todayISO()) => {
      updateData((previous) => {
        const exists = previous.habitLogs.some((log) => log.habit_id === habitId && log.date === date);
        return {
          ...previous,
          habitLogs: exists
            ? previous.habitLogs.filter((log) => !(log.habit_id === habitId && log.date === date))
            : [...previous.habitLogs, { habit_id: habitId, date }],
        };
      });
    },
    [updateData],
  );

  const addHabit = useCallback(
    (name: string, icon: string, targetPerWeek: number): Habit | null => {
      const clean = name.trim().replace(/\s+/g, ' ');
      if (clean.length < 2) return null;
      const habit: Habit = {
        id: uid('habit'),
        name: clean,
        icon: icon || 'check',
        target_per_week: Math.min(7, Math.max(1, targetPerWeek)),
        is_builtin: false,
        is_active: true,
        created_at: nowISO(),
      };
      updateData((previous) => ({ ...previous, habits: [...previous.habits, habit] }));
      return habit;
    },
    [updateData],
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      updateData((previous) => ({
        ...previous,
        habits: previous.habits.filter((habit) => habit.id !== habitId || habit.is_builtin),
        habitLogs: previous.habitLogs.filter((log) => log.habit_id !== habitId),
      }));
    },
    [updateData],
  );

  const sendChat = useCallback(
    (message: string, preferredLanguage: Language): ChatMessage | null => {
      if (!profile || !currentUser) return null;
      const clean = message.trim();
      if (!clean) return null;
      const targets = nutritionPlan?.targets ?? calculateTargets(profile);
      const analytics = computeAnalytics(data, 14);
      const today = todayISO();
      const todayDay = getWorkoutDay(workoutPlan, today);
      const habits = data.habits.filter((habit) => habit.is_active);
      const habitsDoneToday = habits.filter((habit) => data.habitLogs.some((log) => log.habit_id === habit.id && log.date === today)).length;
      const latestRecovery = [...data.recoveryLogs].sort((a, b) => a.date.localeCompare(b.date)).slice(-1)[0] ?? null;
      const context: CoachContext = {
        profile,
        firstName: currentUser.name.split(' ')[0] || 'friend',
        targets,
        nutritionPlan,
        workoutPlan,
        todayDay,
        analytics,
        habits,
        habitsDoneToday,
        recovery: latestRecovery,
      };
      const answer = answerQuestion(clean, preferredLanguage, context);
      const userMessage: ChatMessage = {
        id: uid('msg'),
        role: 'user',
        content: clean,
        language: preferredLanguage,
        mode: 'demo',
        created_at: nowISO(),
      };
      const assistantMessage: ChatMessage = {
        id: uid('msg'),
        role: 'assistant',
        content: answer.content,
        language: answer.language,
        mode: 'demo',
        created_at: nowISO(),
        follow_ups: answer.follow_ups,
      };
      updateData((previous) => ({ ...previous, chat: [...previous.chat, userMessage, assistantMessage] }));
      return assistantMessage;
    },
    [profile, currentUser, nutritionPlan, workoutPlan, data, updateData],
  );

  const clearChat = useCallback(() => {
    if (!currentUser) return;
    const first = currentUser.name.split(' ')[0] || 'friend';
    updateData((previous) => ({ ...previous, chat: [welcomeMessage(first)] }));
  }, [currentUser, updateData]);

  const resetDemo = useCallback(() => {
    setState((previous) => ({
      ...previous,
      dataByUser: { ...previous.dataByUser, [DEMO_USER_ID]: buildDemoData() },
      currentUserId: DEMO_USER_ID,
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      currentUser,
      data,
      profile,
      workoutPlan,
      nutritionPlan,
      isAuthenticated: Boolean(currentUser),
      isOnboarded: Boolean(profile?.onboarding_completed),
      language,
      t,
      demoEmail: DEMO_EMAIL,
      demoPassword: DEMO_PASSWORD,
      register,
      login,
      loginDemo,
      logout,
      completeOnboarding,
      updateProfile,
      saveProfileAndRegenerate,
      regenerateWorkoutPlan,
      regenerateNutritionPlan,
      regenerateAllPlans,
      logWorkout,
      logMeal,
      addWeight,
      saveRecovery,
      toggleHabit,
      addHabit,
      deleteHabit,
      sendChat,
      clearChat,
      resetDemo,
    }),
    [
      state,
      currentUser,
      data,
      profile,
      workoutPlan,
      nutritionPlan,
      language,
      t,
      register,
      login,
      loginDemo,
      logout,
      completeOnboarding,
      updateProfile,
      saveProfileAndRegenerate,
      regenerateWorkoutPlan,
      regenerateNutritionPlan,
      regenerateAllPlans,
      logWorkout,
      logMeal,
      addWeight,
      saveRecovery,
      toggleHabit,
      addHabit,
      deleteHabit,
      sendChat,
      clearChat,
      resetDemo,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
