import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BatteryCharging,
  Check,
  Clock,
  HeartPulse,
  Info,
  Moon,
  Save,
  TrendingUp,
} from 'lucide-react';
import { RecoveryChart } from '../components/Charts';
import { Badge, Button, Card, Input, PageHeader, ProgressRing, Textarea } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { computeAnalytics } from '../lib/analytics';
import { formatDate, todayISO } from '../lib/dates';
import { scoreRecovery } from '../lib/recovery';
import { cn } from '../lib/utils';

const SORENESS_LABELS = ['None', 'Mild', 'Noticeable', 'High', 'Severe'];
const ENERGY_LABELS = ['Drained', 'Low', 'Okay', 'Good', 'Buzzing'];
const STRESS_LABELS = ['Calm', 'Mild', 'Moderate', 'High', 'Overwhelmed'];

function ScalePicker({
  label,
  hint,
  value,
  onChange,
  labels,
  tone,
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
  labels: string[];
  tone: 'rose' | 'brand' | 'amber';
}) {
  const selectedClass = {
    rose: 'border-rose-400/50 bg-rose-400/15 text-rose-100',
    brand: 'border-brand-400/50 bg-brand-400/15 text-brand-100',
    amber: 'border-amber-400/50 bg-amber-400/15 text-amber-100',
  }[tone];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-white">{label}</p>
        <span className="text-[11px] text-slate-500">{hint}</span>
      </div>
      <div className="mt-2.5 grid grid-cols-5 gap-2" role="group" aria-label={label}>
        {labels.map((item, index) => {
          const score = index + 1;
          const selected = value === score;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onChange(score)}
              aria-pressed={selected}
              className={cn('flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2.5 text-[10px] font-semibold transition', selected ? selectedClass : 'border-white/[0.08] bg-white/[0.025] text-slate-500 hover:border-white/20 hover:text-slate-200')}
            >
              <span className={cn('flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold', selected ? 'bg-white/15' : 'bg-white/[0.05]')}>{score}</span>
              {item}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Recovery() {
  const { data, profile, t, saveRecovery } = useApp();
  const { toast } = useToast();
  const today = todayISO();
  const todayLog = data.recoveryLogs.find((log) => log.date === today);
  const [sleepHours, setSleepHours] = useState(todayLog?.sleep_hours ?? 7);
  const [soreness, setSoreness] = useState(todayLog?.soreness ?? 2);
  const [energy, setEnergy] = useState(todayLog?.energy ?? 3);
  const [stress, setStress] = useState(todayLog?.stress ?? 2);
  const [restingHr, setRestingHr] = useState(todayLog?.resting_hr ? String(todayLog.resting_hr) : '');
  const [notes, setNotes] = useState(todayLog?.notes ?? '');

  const analytics = useMemo(() => computeAnalytics(data, 14, today), [data, today]);
  const preview = useMemo(() => scoreRecovery({ sleep_hours: sleepHours, soreness, energy, stress, resting_hr: restingHr ? Number(restingHr) : null }), [sleepHours, soreness, energy, stress, restingHr]);
  const history = [...data.recoveryLogs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  if (!profile) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-bold">No profile yet</h1>
        <p className="mt-2 text-sm text-slate-400">Complete onboarding to use the Recovery Coach.</p>
      </Card>
    );
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!Number.isFinite(sleepHours) || sleepHours < 0 || sleepHours > 14) {
      toast('Enter sleep between 0 and 14 hours.', 'error');
      return;
    }
    const hr = restingHr.trim() === '' ? null : Number(restingHr);
    if (hr !== null && (!Number.isFinite(hr) || hr < 30 || hr > 220)) {
      toast('Enter a resting heart rate between 30 and 220 bpm, or leave it blank.', 'error');
      return;
    }
    saveRecovery({ date: today, sleep_hours: sleepHours, soreness, energy, stress, resting_hr: hr, notes });
    toast(todayLog ? 'Today’s check-in updated. Today’s effort guidance is now based on this score.' : 'Check-in saved. Today’s effort guidance is ready.', 'success');
  };

  const ringTone = preview.score >= 60 ? 'brand' : preview.score >= 45 ? 'amber' : 'rose';
  const statusTone = preview.status === 'Primed' ? 'brand' : preview.status === 'Ready with care' ? 'amber' : preview.status === 'Take it easy' ? 'amber' : 'rose';
  const guidance =
    preview.score >= 80
      ? 'Green light. Train as planned and keep 1–2 reps in reserve.'
      : preview.score >= 60
        ? 'Amber light. Train as planned, but drop one set if you feel sluggish.'
        : preview.score >= 45
          ? 'Take it easy. Do the mobility day or a 15–20 minute easy walk; skip hard intervals.'
          : 'Recover today. Easy walk, stretching, hydration and sleep. Re-check tomorrow.';

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.recovery.title}
        subtitle={t.recovery.subtitle}
        eyebrow="Listen to your body"
        actions={<Badge tone={statusTone} dot>{todayLog ? 'Today’s check-in saved' : 'Preview — not saved yet'}</Badge>}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Check-in form */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300">30-second check-in</p>
              <h2 className="mt-1.5 text-xl font-bold">{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">Answer for last night and how you feel right now. There are no wrong answers.</p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-400/10 text-sky-300"><HeartPulse className="h-5 w-5" aria-hidden="true" /></span>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="card-soft p-4">
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="sleep-range" className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Moon className="h-4 w-4 text-sky-300" aria-hidden="true" />
                  Hours slept last night
                </label>
                <span className="font-display text-2xl font-extrabold text-sky-300">{sleepHours.toFixed(1)} <span className="text-xs font-semibold text-slate-500">hrs</span></span>
              </div>
              <input id="sleep-range" type="range" min={0} max={12} step={0.5} value={sleepHours} onChange={(event) => setSleepHours(Number(event.target.value))} className="mt-4 w-full" />
              <div className="mt-1 flex justify-between text-[10px] text-slate-600">
                <span>0</span><span>4</span><span>7</span><span>9</span><span>12</span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">Most adults do best with 7–9 hours. If you are pregnant, unwell or sleeping poorly for weeks, speak to a clinician.</p>
            </div>

            <ScalePicker label="Muscle soreness" hint="1 = none · 5 = severe" value={soreness} onChange={setSoreness} labels={SORENESS_LABELS} tone="rose" />
            <ScalePicker label="Energy right now" hint="1 = drained · 5 = buzzing" value={energy} onChange={setEnergy} labels={ENERGY_LABELS} tone="brand" />
            <ScalePicker label="Stress today" hint="1 = calm · 5 = overwhelmed" value={stress} onChange={setStress} labels={STRESS_LABELS} tone="amber" />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Resting heart rate (optional)"
                type="number"
                inputMode="numeric"
                min={30}
                max={220}
                placeholder="e.g. 68"
                value={restingHr}
                onChange={(event) => setRestingHr(event.target.value)}
                trailing={<span className="pr-3 text-xs text-slate-500">bpm</span>}
                hint="Tracked as a trend; one reading is not a diagnosis."
              />
              <Textarea label="Notes (optional)" placeholder="Anything else? A niggle, a late night, a stressful day…" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={400} />
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                The score is a coaching aid, not a medical assessment. Persistent fatigue or pain deserves professional advice.
              </p>
              <Button type="submit" size="lg" leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}>
                {todayLog ? 'Update today’s check-in' : 'Save check-in'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Score card */}
        <aside className="space-y-4">
          <Card className="relative overflow-hidden p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-sky-500/10 blur-3xl" aria-hidden="true" />
            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300">Your recovery score</p>
                  <p className="mt-1 text-[11px] text-slate-500">{todayLog ? 'Saved for today' : 'Live preview — save to keep it'}</p>
                </div>
                <Badge tone={statusTone} dot>{preview.status}</Badge>
              </div>
              <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                <ProgressRing value={preview.score} max={100} size={132} stroke={10} tone={ringTone} label="Recovery score">
                  <span className="font-display text-4xl font-extrabold text-white">{preview.score}</span>
                  <span className="text-[10px] text-slate-500">out of 100</span>
                </ProgressRing>
                <div className="text-center sm:text-left">
                  <p className="text-sm font-semibold text-white">{guidance}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">Score combines sleep (30), soreness (25), energy (25) and stress (20). Resting heart rate is shown as context, not scored.</p>
                </div>
              </div>
              <div className="mt-5 space-y-2 border-t border-white/[0.07] pt-4">
                {preview.advice.map((item) => (
                  <p key={item} className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-400" aria-hidden="true" />
                    {item}
                  </p>
                ))}
              </div>
              <Link to="/app/workouts" className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-300 hover:text-brand-200">
                See today’s session <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300"><BatteryCharging className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-bold text-white">How to read it</p>
                <p className="text-[11px] text-slate-500">Use it to choose today’s effort</p>
              </div>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              {[
                ['80–100', 'Primed', 'Train as planned; push the main lifts slightly.'],
                ['60–79', 'Ready with care', 'Train as planned; reduce one set if sluggish.'],
                ['45–59', 'Take it easy', 'Mobility day or an easy 15–20 minute walk.'],
                ['0–44', 'Recover today', 'Rest, hydrate, sleep and re-check tomorrow.'],
              ].map(([range, label, action]) => (
                <div key={range} className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5">
                  <span className="w-14 shrink-0 font-display text-[11px] font-bold text-slate-200">{range}</span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold text-slate-200">{label}</span>
                    <span className="mt-0.5 block text-[10px] leading-relaxed text-slate-500">{action}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>

      {/* History */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300">Recovery trend</p>
              <h2 className="mt-1.5 text-xl font-bold">Last 14 days</h2>
              <p className="mt-1 text-xs text-slate-500">{analytics.recovery.avgScore !== null ? `Average ${analytics.recovery.avgScore}/100 across ${analytics.recovery.series.length} check-ins` : 'No check-ins yet'}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300"><TrendingUp className="h-4 w-4" aria-hidden="true" /></span>
          </div>
          <div className="mt-3">
            <RecoveryChart data={analytics.recovery.series} height={230} />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-slate-300"><Clock className="h-4 w-4" aria-hidden="true" /></span>
            <div>
              <p className="text-sm font-bold text-white">Recent check-ins</p>
              <p className="text-[11px] text-slate-500">Newest first</p>
            </div>
          </div>
          {history.length ? (
            <div className="mt-4 space-y-2">
              {history.map((log) => (
                <div key={log.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3">
                  <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold', log.score >= 60 ? 'bg-brand-400/15 text-brand-300' : log.score >= 45 ? 'bg-amber-400/15 text-amber-300' : 'bg-rose-400/15 text-rose-300')}>
                    {log.score}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-200">{formatDate(log.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {log.status}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{log.sleep_hours} h sleep · soreness {log.soreness}/5 · energy {log.energy}/5 · stress {log.stress}/5</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs leading-relaxed text-slate-500">No check-ins yet. Save today’s check-in and it will appear here.</p>
          )}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <Activity className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-slate-500">Two low scores in a row? Keep the next session light and protect sleep before adding load.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
