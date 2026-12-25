import { clamp } from './utils';

export interface RecoveryInput {
  sleep_hours: number;
  soreness: number;
  energy: number;
  stress: number;
  resting_hr?: number | null;
  notes?: string;
}

export interface RecoveryResult {
  score: number;
  status: 'Primed' | 'Ready with care' | 'Take it easy' | 'Recover today';
  advice: string[];
}

export function scoreRecovery(input: RecoveryInput): RecoveryResult {
  const sleep = clamp(input.sleep_hours, 0, 14);
  const sleepPenalty = sleep < 7 ? (7 - sleep) * 14 : sleep > 9 ? (sleep - 9) * 6 : 0;
  const sleepScore = clamp(30 - sleepPenalty, 0, 30);
  const sorenessScore = ((5 - clamp(input.soreness, 1, 5)) / 4) * 25;
  const energyScore = ((clamp(input.energy, 1, 5) - 1) / 4) * 25;
  const stressScore = ((5 - clamp(input.stress, 1, 5)) / 4) * 20;
  const score = Math.round(clamp(sleepScore + sorenessScore + energyScore + stressScore, 0, 100));

  let status: RecoveryResult['status'];
  if (score >= 80) status = 'Primed';
  else if (score >= 60) status = 'Ready with care';
  else if (score >= 45) status = 'Take it easy';
  else status = 'Recover today';

  const advice: string[] = [];
  if (score >= 80) advice.push('Green light: train as planned and keep 1–2 reps in reserve on every set.');
  else if (score >= 60) advice.push('Amber light: train as planned, but drop one set if you feel sluggish.');
  else if (score >= 45) advice.push('Do the mobility day or a 15–20 minute easy walk; skip hard intervals today.');
  else advice.push('Rest today: easy walk, stretching, hydration and sleep. Re-check tomorrow.');

  if (sleep < 7) advice.push('Aim for 7–9 hours tonight; set a consistent wind-down alarm 30 minutes before bed.');
  if (sleep > 9) advice.push('Long sleep can sometimes leave you groggy — get some morning daylight and move gently.');
  if (input.soreness >= 4) advice.push('Soreness is high: use the beginner alternative and avoid loading the sore area hard.');
  if (input.energy <= 2) advice.push('Energy is low: keep the session short and conversational, and skip the finisher.');
  if (input.stress >= 4) advice.push('Stress is high: add 5 minutes of slow nasal breathing or a short walk outdoors.');
  if (typeof input.resting_hr === 'number' && input.resting_hr >= 100) {
    advice.push('Your resting heart rate is high today. If it stays high or you feel unwell, rest and consider speaking to a doctor.');
  }
  if (input.resting_hr) advice.push('Resting heart rate is tracked as a trend over time; one reading is not a diagnosis.');
  return { score, status, advice };
}
