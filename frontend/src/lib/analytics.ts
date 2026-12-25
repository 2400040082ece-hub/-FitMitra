import type { Habit, NutritionTargets, Profile, UserData } from '../types';
import { addDaysISO, diffDays, lastNDates, parseISODate, startOfWeekISO, todayISO } from './dates';
import { calculateTargets } from './engines';
import { clamp } from './utils';

export interface Recommendation {
  id: string;
  category: 'workout' | 'nutrition' | 'habit' | 'recovery' | 'weight' | 'start';
  title: string;
  body: string;
  priority: 'high' | 'medium' | 'low';
  evidence: string;
}

export interface Analytics {
  rangeDays: number;
  startDate: string;
  endDate: string;
  targets: NutritionTargets | null;
  workouts: {
    completed: number;
    target: number;
    consistencyPct: number;
    minutes: number;
    caloriesBurned: number;
    completedThisWeek: number;
    targetThisWeek: number;
    streakWeeks: number;
    series: { date: string; label: string; minutes: number; completed: boolean }[];
  };
  weight: {
    start: number | null;
    current: number | null;
    changeKg: number | null;
    trendKgPerWeek: number | null;
    direction: 'down' | 'up' | 'stable' | 'insufficient';
    measurements: number;
    sufficient: boolean;
    series: { date: string; weightKg: number }[];
    targetWeightKg: number | null;
  };
  nutrition: {
    avgCalories: number;
    avgProtein: number;
    calorieAdherencePct: number;
    proteinAdherencePct: number;
    loggedDays: number;
    mealLogs: number;
    series: { date: string; label: string; calories: number; protein: number; calorieTarget: number; proteinTarget: number }[];
  };
  habits: {
    completionPct: number;
    completed: number;
    possible: number;
    missed: { habitId: string; name: string; completionPct: number; completed: number }[];
    series: { date: string; label: string; completed: number; total: number }[];
  };
  recovery: {
    latestScore: number | null;
    avgScore: number | null;
    series: { date: string; label: string; score: number }[];
  };
  weeklySummary: { headline: string; body: string; wins: string[]; focus: string[] };
  recommendations: Recommendation[];
  hasEnoughData: boolean;
}

const PRIORITY_ORDER: Record<Recommendation['priority'], number> = { high: 0, medium: 1, low: 2 };

function average(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function uniqueDates(dates: string[]): string[] {
  return [...new Set(dates)];
}

function linearTrend(points: { date: string; weightKg: number }[]): number | null {
  if (points.length < 3) return null;
  const firstDate = points[0].date;
  const span = diffDays(points[points.length - 1].date, firstDate);
  if (span < 7) return null;
  const xs = points.map((p) => diffDays(p.date, firstDate));
  const ys = points.map((p) => p.weightKg);
  const xMean = average(xs);
  const yMean = average(ys);
  const numerator = xs.reduce((sum, x, i) => sum + (x - xMean) * (ys[i] - yMean), 0);
  const denominator = xs.reduce((sum, x) => sum + (x - xMean) ** 2, 0);
  if (denominator === 0) return null;
  return round1((numerator / denominator) * 7);
}

export function computeAnalytics(data: UserData, rangeDays = 14, endISO: string = todayISO()): Analytics {
  const profile = data.profile;
  const targets = profile ? data.nutritionPlan?.targets ?? calculateTargets(profile) : null;
  const dates = lastNDates(rangeDays, endISO);
  const startDate = dates[0];
  const targetSessions = data.workoutPlan?.summary.sessions_per_week ?? profile?.workout_days_per_week ?? 3;

  // Workouts
  const workoutLogs = data.exerciseLogs.filter((log) => log.date >= startDate && log.date <= endISO);
  const workoutDates = uniqueDates(workoutLogs.map((log) => log.date));
  const workoutTarget = (targetSessions * rangeDays) / 7;
  const workoutSeries = dates.map((date) => ({
    date,
    label: parseISODate(date).toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2),
    minutes: workoutLogs.filter((log) => log.date === date).reduce((sum, log) => sum + log.duration_minutes, 0),
    completed: workoutDates.includes(date),
  }));
  const currentWeekStart = startOfWeekISO(endISO);
  const completedThisWeek = uniqueDates(
    data.exerciseLogs.filter((log) => log.date >= currentWeekStart && log.date <= endISO).map((log) => log.date),
  ).length;
  let streakWeeks = 0;
  let cursor = currentWeekStart;
  if (completedThisWeek >= targetSessions) streakWeeks += 1;
  for (let i = 0; i < 8; i += 1) {
    cursor = addDaysISO(cursor, -7);
    const weekDates = lastNDates(7, addDaysISO(cursor, 6));
    const count = uniqueDates(data.exerciseLogs.filter((log) => weekDates.includes(log.date)).map((log) => log.date)).length;
    if (count >= targetSessions) streakWeeks += 1;
    else break;
  }
  const workouts = {
    completed: workoutDates.length,
    target: round1(workoutTarget),
    consistencyPct: clamp(Math.round((workoutDates.length / Math.max(workoutTarget, 1)) * 100), 0, 100),
    minutes: workoutLogs.reduce((sum, log) => sum + log.duration_minutes, 0),
    caloriesBurned: workoutLogs.reduce((sum, log) => sum + log.calories_burned, 0),
    completedThisWeek,
    targetThisWeek: targetSessions,
    streakWeeks,
    series: workoutSeries,
  };

  // Weight: use all measurements in the last 30 days for the trend, and the selected range for the chart.
  const trendWindowStart = addDaysISO(endISO, -29);
  const allWeightLogs = [...data.weightLogs]
    .filter((log) => log.date >= trendWindowStart && log.date <= endISO)
    .sort((a, b) => a.date.localeCompare(b.date));
  const weightSeries = allWeightLogs.filter((log) => log.date >= startDate).map((log) => ({ date: log.date, weightKg: log.weight_kg }));
  const trend = linearTrend(allWeightLogs.map((log) => ({ date: log.date, weightKg: log.weight_kg })));
  const startWeight = weightSeries[0]?.weightKg ?? null;
  const currentWeight = weightSeries[weightSeries.length - 1]?.weightKg ?? null;
  const changeKg = startWeight !== null && currentWeight !== null ? round1(currentWeight - startWeight) : null;
  let direction: 'down' | 'up' | 'stable' | 'insufficient' = 'insufficient';
  if (trend !== null) direction = trend <= -0.1 ? 'down' : trend >= 0.1 ? 'up' : 'stable';
  const weight = {
    start: startWeight,
    current: currentWeight,
    changeKg,
    trendKgPerWeek: trend,
    direction,
    measurements: allWeightLogs.length,
    sufficient: trend !== null,
    series: weightSeries,
    targetWeightKg: profile?.target_weight_kg ?? null,
  };

  // Nutrition
  const mealLogs = data.mealLogs.filter((log) => log.date >= startDate && log.date <= endISO);
  const calorieTarget = targets?.target_calories ?? 0;
  const proteinTarget = targets?.protein_g ?? 0;
  const nutritionSeries = dates.map((date) => {
    const logs = mealLogs.filter((log) => log.date === date);
    return {
      date,
      label: parseISODate(date).toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2),
      calories: Math.round(logs.reduce((sum, log) => sum + log.calories, 0)),
      protein: Math.round(logs.reduce((sum, log) => sum + log.protein_g, 0)),
      calorieTarget,
      proteinTarget,
    };
  });
  const loggedNutritionDays = nutritionSeries.filter((row) => row.calories > 0);
  const avgCalories = Math.round(average(loggedNutritionDays.map((row) => row.calories)));
  const avgProtein = Math.round(average(loggedNutritionDays.map((row) => row.protein)));
  const calorieAdherencePct = loggedNutritionDays.length
    ? Math.round(
        average(
          loggedNutritionDays.map((row) => {
            if (!calorieTarget || row.calories <= 0) return 0;
            return Math.min(row.calories / calorieTarget, calorieTarget / row.calories) * 100;
          }),
        ),
      )
    : 0;
  const proteinAdherencePct = loggedNutritionDays.length && proteinTarget
    ? Math.round(average(loggedNutritionDays.map((row) => Math.min(1, row.protein / proteinTarget) * 100)))
    : 0;
  const nutrition = {
    avgCalories,
    avgProtein,
    calorieAdherencePct,
    proteinAdherencePct,
    loggedDays: loggedNutritionDays.length,
    mealLogs: mealLogs.length,
    series: nutritionSeries,
  };

  // Habits
  const activeHabits = data.habits.filter((habit) => habit.is_active);
  const habitLogSet = new Set(data.habitLogs.map((log) => `${log.habit_id}|${log.date}`));
  const habitSeries = dates.map((date) => ({
    date,
    label: parseISODate(date).toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2),
    completed: activeHabits.filter((habit) => habitLogSet.has(`${habit.id}|${date}`)).length,
    total: activeHabits.length,
  }));
  const habitCompleted = habitSeries.reduce((sum, row) => sum + row.completed, 0);
  const habitPossible = activeHabits.length * rangeDays;
  const missed = activeHabits
    .map((habit) => {
      const completed = dates.filter((date) => habitLogSet.has(`${habit.id}|${date}`)).length;
      return { habitId: habit.id, name: habit.name, completionPct: Math.round((completed / rangeDays) * 100), completed };
    })
    .sort((a, b) => a.completionPct - b.completionPct)
    .filter((habit) => habit.completionPct < 75);
  const habits = {
    completionPct: habitPossible ? Math.round((habitCompleted / habitPossible) * 100) : 0,
    completed: habitCompleted,
    possible: habitPossible,
    missed,
    series: habitSeries,
  };

  // Recovery
  const recoveryLogs = data.recoveryLogs
    .filter((log) => log.date >= startDate && log.date <= endISO)
    .sort((a, b) => a.date.localeCompare(b.date));
  const recovery = {
    latestScore: recoveryLogs.length ? recoveryLogs[recoveryLogs.length - 1].score : null,
    avgScore: recoveryLogs.length ? Math.round(average(recoveryLogs.map((log) => log.score))) : null,
    series: recoveryLogs.map((log) => ({
      date: log.date,
      label: parseISODate(log.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      score: log.score,
    })),
  };

  const hasEnoughData = workoutLogs.length + mealLogs.length + data.weightLogs.length + data.habitLogs.length > 0;
  const weeklySummary = buildWeeklySummary({ workouts, weight, nutrition, habits, recovery }, profile, rangeDays);
  const recommendations = buildRecommendations({ workouts, weight, nutrition, habits, recovery, targets, profile }, rangeDays);
  const focus = recommendations.slice(0, 2).map((rec) => rec.title);

  return {
    rangeDays,
    startDate,
    endDate: endISO,
    targets,
    workouts,
    weight,
    nutrition,
    habits,
    recovery,
    weeklySummary: { ...weeklySummary, focus },
    recommendations,
    hasEnoughData,
  };
}

function buildWeeklySummary(
  metrics: Pick<Analytics, 'workouts' | 'weight' | 'nutrition' | 'habits' | 'recovery'>,
  profile: Profile | null,
  rangeDays: number,
): { headline: string; body: string; wins: string[]; focus: string[] } {
  const { workouts, weight, nutrition, habits, recovery } = metrics;
  const wins: string[] = [];
  if (workouts.completed > 0) wins.push(`${workouts.completed} of ${workouts.target} planned sessions completed (${workouts.consistencyPct}%)`);
  if (nutrition.loggedDays > 0) wins.push(`Nutrition logged on ${nutrition.loggedDays} of ${rangeDays} days · protein ${nutrition.proteinAdherencePct}% of target`);
  if (habits.possible > 0) wins.push(`Habits completed ${habits.completionPct}% of the time`);
  if (weight.sufficient && weight.changeKg !== null) {
    const directionWord = weight.changeKg < 0 ? 'down' : weight.changeKg > 0 ? 'up' : 'steady';
    wins.push(`Weight ${directionWord} ${Math.abs(weight.changeKg).toFixed(1)} kg over ${rangeDays} days (${weight.measurements} weigh-ins)`);
  }
  if (recovery.latestScore !== null) wins.push(`Latest recovery score ${recovery.latestScore}/100`);

  let headline = 'A steady start — keep the basics boring and consistent';
  if (!workouts.completed && !nutrition.loggedDays) headline = 'Your first week starts with one small log';
  else if (workouts.consistencyPct >= 80 && nutrition.proteinAdherencePct >= 80) headline = 'Strong week: training and protein are both on track';
  else if (workouts.consistencyPct >= 80) headline = 'Training is consistent — now make protein just as repeatable';
  else if (workouts.consistencyPct < 50 && workouts.completed > 0) headline = 'A lighter week — let us make the next session easier to start';
  else if (profile?.goal === 'lose_fat' && weight.sufficient && weight.direction === 'down') headline = 'The trend is moving in the right direction — protect it with patience';

  const bodyParts: string[] = [];
  bodyParts.push(
    workouts.completed > 0
      ? `You completed ${workouts.completed} workout${workouts.completed === 1 ? '' : 's'} (${workouts.consistencyPct}% of the ${rangeDays}-day target) and logged ${workouts.minutes} active minutes.`
      : 'No workouts are logged yet. Start with two short sessions rather than waiting for a perfect week.',
  );
  if (nutrition.loggedDays > 0) {
    bodyParts.push(`On logged days you averaged ${nutrition.avgCalories} kcal and ${nutrition.avgProtein} g protein; protein landed at ${nutrition.proteinAdherencePct}% of target.`);
  } else {
    bodyParts.push('No meals are logged yet, so nutrition recommendations are waiting for a little more data.');
  }
  if (weight.sufficient) {
    bodyParts.push(`Weight trend is ${weight.trendKgPerWeek?.toFixed(1)} kg/week from ${weight.measurements} readings over 30 days. We never change your plan from a single measurement.`);
  } else {
    bodyParts.push('Log at least three weigh-ins across a week before reading a weight trend.');
  }
  if (recovery.latestScore !== null) bodyParts.push(`Recovery is ${recovery.latestScore >= 80 ? 'green' : recovery.latestScore >= 60 ? 'amber' : 'red'} at ${recovery.latestScore}/100.`);
  return { headline, body: bodyParts.join(' '), wins, focus: [] };
}

function buildRecommendations(
  input: {
    workouts: Analytics['workouts'];
    weight: Analytics['weight'];
    nutrition: Analytics['nutrition'];
    habits: Analytics['habits'];
    recovery: Analytics['recovery'];
    targets: NutritionTargets | null;
    profile: Profile | null;
  },
  rangeDays: number,
): Recommendation[] {
  const { workouts, weight, nutrition, habits, recovery, profile } = input;
  const recs: Recommendation[] = [];
  const goal = profile?.goal ?? 'general_fitness';
  const anyData = workouts.completed + nutrition.mealLogs + weight.measurements + habits.completed > 0;

  if (!anyData) {
    recs.push({
      id: 'rec_start_small',
      category: 'start',
      title: 'Start with one workout and one meal log',
      body: 'Do the first session at an easy effort, log it, and log your next meal. Two data points are enough for us to begin personalising your week.',
      priority: 'medium',
      evidence: 'No activity logged yet.',
    });
  }

  if (rangeDays >= 7) {
    if (workouts.completed === 0) {
      recs.push({
        id: 'rec_workout_first',
        category: 'workout',
        title: 'Make the first session deliberately tiny',
        body: `Put two 15-minute sessions on the calendar this week. Use the "Beginner alternative" on every exercise and count the session as done even if you only finish half.`,
        priority: 'high',
        evidence: '0 workouts logged in the selected range.',
      });
    } else if (workouts.consistencyPct < 50) {
      recs.push({
        id: 'rec_workout_reduce',
        category: 'workout',
        title: 'Aim for one extra session — not a perfect week',
        body: `You completed ${workouts.completed} of about ${Math.round(workouts.target)} planned sessions. Pick the shortest day on your plan and repeat it once this week; keep every other day as it is.`,
        priority: 'high',
        evidence: `${workouts.consistencyPct}% workout consistency over ${rangeDays} days.`,
      });
    } else if (workouts.consistencyPct >= 80) {
      recs.push({
        id: 'rec_workout_progress',
        category: 'workout',
        title: 'Add one small progression to your main lift',
        body: 'Your training is consistent. On the first exercise of each strength day, add one rep per set (or a small load) only if every set felt controlled. Leave the rest of the plan unchanged.',
        priority: 'low',
        evidence: `${workouts.completed} sessions completed · ${workouts.consistencyPct}% consistency.`,
      });
    }
  }

  if (weight.sufficient && weight.trendKgPerWeek !== null) {
    const trend = weight.trendKgPerWeek;
    if (goal === 'lose_fat') {
      if (trend > -0.05) {
        recs.push({
          id: 'rec_weight_plateau',
          category: 'weight',
          title: 'Hold your meals for one more week; add a daily walk',
          body: 'Your weight trend is flat across multiple readings. Keep the meal plan as it is for another week, add a 10-minute walk after your largest meal, and only consider a small calorie reduction if the trend is still flat after two weeks.',
          priority: 'medium',
          evidence: `${weight.measurements} weigh-ins over 30 days · trend ${trend.toFixed(1)} kg/week.`,
        });
      } else if (trend < -1.0) {
        recs.push({
          id: 'rec_weight_too_fast',
          category: 'weight',
          title: 'You are losing faster than 1 kg per week',
          body: 'Add one snack from your plan (fruit with curd, or buttermilk with peanuts) on training days. Faster is not better: a slower loss protects energy and muscle.',
          priority: 'high',
          evidence: `${weight.measurements} weigh-ins · trend ${trend.toFixed(1)} kg/week.`,
        });
      } else {
        recs.push({
          id: 'rec_weight_on_track',
          category: 'weight',
          title: 'Your weight trend matches your goal — change nothing',
          body: 'Keep meals, steps and training exactly as they are for another week. We will re-check the trend after at least three new weigh-ins.',
          priority: 'low',
          evidence: `${weight.measurements} weigh-ins · trend ${trend.toFixed(1)} kg/week.`,
        });
      }
    } else if (goal === 'build_muscle') {
      if (trend < 0.05) {
        recs.push({
          id: 'rec_weight_gain_slow',
          category: 'weight',
          title: 'Add a protein snack and a small calorie surplus',
          body: 'Your weight is not trending up. Add one planned snack — curd with banana, or a glass of milk with peanuts — and keep training loads progressing. Expect roughly 0.2–0.4 kg per week.',
          priority: 'medium',
          evidence: `${weight.measurements} weigh-ins · trend ${trend.toFixed(1)} kg/week.`,
        });
      } else if (trend > 0.6) {
        recs.push({
          id: 'rec_weight_gain_fast',
          category: 'weight',
          title: 'Slow the gain to protect lean mass',
          body: 'Your gain is faster than 0.6 kg per week. Trim one calorie-dense extra (ghee, nuts or a second serving of rice) and keep protein and training the same.',
          priority: 'medium',
          evidence: `${weight.measurements} weigh-ins · trend ${trend.toFixed(1)} kg/week.`,
        });
      } else {
        recs.push({
          id: 'rec_weight_gain_good',
          category: 'weight',
          title: 'Lean-gain pace looks right',
          body: 'Keep the surplus and protein steady. Progress one exercise per session and re-check weight after three more morning weigh-ins.',
          priority: 'low',
          evidence: `${weight.measurements} weigh-ins · trend ${trend.toFixed(1)} kg/week.`,
        });
      }
    } else if (Math.abs(trend) > 0.4) {
      recs.push({
        id: 'rec_weight_maintain',
        category: 'weight',
        title: 'Your weight is drifting — check portions for a week',
        body: 'Log your meals for five days without changing anything, then compare the average with your target. Make one swap instead of an overhaul.',
        priority: 'medium',
        evidence: `${weight.measurements} weigh-ins · trend ${trend.toFixed(1)} kg/week.`,
      });
    }
  } else {
    recs.push({
      id: 'rec_weight_more_data',
      category: 'weight',
      title: 'Log weight two to three times a week',
      body: 'We will not change your plan from a single reading. Weigh yourself in the morning, after the toilet and before food, and look at the weekly trend instead of day-to-day ups and downs.',
      priority: 'low',
      evidence: `${weight.measurements} weigh-in${weight.measurements === 1 ? '' : 's'} in the last 30 days; at least 3 across 7 days are needed.`,
    });
  }

  if (nutrition.loggedDays >= 2) {
    if (nutrition.proteinAdherencePct < 80) {
      recs.push({
        id: 'rec_protein_anchor',
        category: 'nutrition',
        title: 'Add one protein anchor to breakfast',
        body: `Protein averaged ${nutrition.proteinAdherencePct}% of target on logged days. Add curd, paneer, eggs, or a bowl of dal to breakfast — whichever fits your diet — and keep the rest of the day the same.`,
        priority: 'medium',
        evidence: `Avg ${nutrition.avgProtein} g protein vs target on ${nutrition.loggedDays} logged days.`,
      });
    }
    if (nutrition.calorieAdherencePct < 70) {
      recs.push({
        id: 'rec_meal_rhythm',
        category: 'nutrition',
        title: 'Repeat two meals you already like',
        body: 'Calorie intake is swinging away from target. Choose the same breakfast and lunch on weekdays; it removes decisions and makes portions easier to keep consistent.',
        priority: 'medium',
        evidence: `Calorie adherence ${nutrition.calorieAdherencePct}% on ${nutrition.loggedDays} logged days.`,
      });
    }
  } else if (nutrition.loggedDays > 0) {
    recs.push({
      id: 'rec_log_more_meals',
      category: 'nutrition',
      title: 'Log two more days before changing the meal plan',
      body: 'One day of meals is a snapshot, not a pattern. Keep the plan as it is and log your next two days so the nutrition advice is based on a trend.',
      priority: 'low',
      evidence: `${nutrition.loggedDays} logged day${nutrition.loggedDays === 1 ? '' : 's'} in the selected range.`,
    });
  }

  if (habits.missed.length > 0) {
    const habit = habits.missed[0];
    recs.push({
      id: `rec_habit_${habit.habitId}`,
      category: 'habit',
      title: `Shrink "${habit.name}" to a two-minute version`,
      body: `This habit was completed ${habit.completionPct}% of days. Halve it — 10 minutes of walking, one glass of water, or 3 minutes of mobility — and attach it to something you already do every day.`,
      priority: 'medium',
      evidence: `${habit.completed} of ${rangeDays} days completed.`,
    });
  }

  if (recovery.latestScore !== null) {
    if (recovery.latestScore < 45) {
      recs.push({
        id: 'rec_recovery_rest',
        category: 'recovery',
        title: 'Take a lighter day today',
        body: 'Your recovery check-in is in the red zone. Do an easy walk or the mobility day instead of a hard session, aim for 7–9 hours of sleep, and re-check tomorrow.',
        priority: 'high',
        evidence: `Latest recovery score ${recovery.latestScore}/100.`,
      });
    } else if (recovery.avgScore !== null && recovery.avgScore < 55) {
      recs.push({
        id: 'rec_recovery_sleep',
        category: 'recovery',
        title: 'Protect sleep before adding training load',
        body: 'Recovery has averaged below 55 this range. Keep workout volume the same for a week and set a consistent wind-down time; add load only when you wake up feeling ready.',
        priority: 'medium',
        evidence: `Average recovery score ${recovery.avgScore}/100 across ${recovery.series.length} check-ins.`,
      });
    }
  }

  if (!recs.length) {
    recs.push({
      id: 'rec_keep_logging',
      category: 'start',
      title: 'Keep logging for one more week',
      body: 'There is not enough data for a specific change yet. Keep your plan as it is and log workouts, meals and 2–3 weigh-ins this week.',
      priority: 'low',
      evidence: 'More data needed before changing the plan.',
    });
  }
  return recs.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]).slice(0, 5);
}

export function getTodayNutrition(data: UserData, date: string = todayISO()): { calories: number; protein: number; carbs: number; fat: number; mealsLogged: string[] } {
  const logs = data.mealLogs.filter((log) => log.date === date);
  return {
    calories: Math.round(logs.reduce((sum, log) => sum + log.calories, 0)),
    protein: Math.round(logs.reduce((sum, log) => sum + log.protein_g, 0)),
    carbs: Math.round(logs.reduce((sum, log) => sum + log.carbs_g, 0)),
    fat: Math.round(logs.reduce((sum, log) => sum + log.fat_g, 0)),
    mealsLogged: [...new Set(logs.map((log) => log.meal_type))],
  };
}

export function getHabitStreak(habitId: string, data: UserData, endISO: string = todayISO()): number {
  const set = new Set(data.habitLogs.filter((log) => log.habit_id === habitId).map((log) => log.date));
  let cursor = set.has(endISO) ? endISO : addDaysISO(endISO, -1);
  let streak = 0;
  while (set.has(cursor) && streak < 365) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function habitWeekMatrix(habits: Habit[], data: UserData, endISO: string = todayISO()): { dates: string[]; rows: { habit: Habit; cells: { date: string; done: boolean }[]; streak: number }[] } {
  const dates = lastNDates(7, endISO);
  const set = new Set(data.habitLogs.map((log) => `${log.habit_id}|${log.date}`));
  return {
    dates,
    rows: habits
      .filter((habit) => habit.is_active)
      .map((habit) => ({
        habit,
        cells: dates.map((date) => ({ date, done: set.has(`${habit.id}|${date}`) })),
        streak: getHabitStreak(habit.id, data, endISO),
      })),
  };
}
