import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Analytics } from '../lib/analytics';
import { cn } from '../lib/utils';

const TOOLTIP_STYLE = {
  backgroundColor: '#0A1626',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '14px',
  color: '#E2E8F0',
  fontSize: '12px',
  boxShadow: '0 18px 40px -18px rgba(0,0,0,0.8)',
};
const LABEL_STYLE = { color: '#94A3B8', fontSize: '11px', marginBottom: '4px' };
const AXIS_TICK = { fill: '#64748B', fontSize: 11 };

export function WeightChart({ data, target, height = 220 }: { data: { date: string; weightKg: number }[]; target?: number | null; height?: number }) {
  if (!data.length) {
    return <div className="flex h-[180px] items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-500">No weigh-ins in this range yet.</div>;
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="weight-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#34D399" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
          <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={(value: string) => value.slice(5)} minTickGap={24} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} domain={['auto', 'auto']} width={48} tickFormatter={(value: number) => `${value}`} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={LABEL_STYLE} cursor={{ stroke: 'rgba(255,255,255,0.1)' }} />
          {typeof target === 'number' && <ReferenceLine y={target} stroke="#FBBF24" strokeDasharray="5 5" strokeOpacity={0.8} ifOverflow="extendDomain" />}
          <Area type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#34D399" strokeWidth={2.5} fill="url(#weight-fill)" dot={{ r: 2.5, fill: '#34D399', strokeWidth: 0 }} activeDot={{ r: 5, fill: '#A7F3D0', stroke: '#059669', strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function NutritionChart({ data, height = 240 }: { data: Analytics['nutrition']['series']; height?: number }) {
  const hasData = data.some((row) => row.calories > 0);
  if (!hasData) {
    return <div className="flex h-[200px] items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-500">Log meals for a few days to see your nutrition trend.</div>;
  }
  const target = data[0]?.calorieTarget ?? 0;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 0, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <YAxis yAxisId="left" tick={AXIS_TICK} tickLine={false} axisLine={false} width={48} />
          <YAxis yAxisId="right" orientation="right" tick={AXIS_TICK} tickLine={false} axisLine={false} width={36} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={LABEL_STYLE} cursor={{ fill: 'rgba(255,255,255,0.035)' }} />
          {target > 0 && <ReferenceLine yAxisId="left" y={target} stroke="#FBBF24" strokeDasharray="5 5" strokeOpacity={0.8} />}
          <Bar yAxisId="left" dataKey="calories" name="Calories" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={26} />
          <Line yAxisId="right" type="monotone" dataKey="protein" name="Protein (g)" stroke="#FBBF24" strokeWidth={2.5} dot={{ r: 2.5, fill: '#FBBF24', strokeWidth: 0 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WorkoutChart({ data, height = 200 }: { data: Analytics['workouts']['series']; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={42} allowDecimals={false} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={LABEL_STYLE} cursor={{ fill: 'rgba(255,255,255,0.035)' }} />
          <Bar dataKey="minutes" name="Active minutes" fill="#34D399" radius={[6, 6, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RecoveryChart({ data, height = 220 }: { data: Analytics['recovery']['series']; height?: number }) {
  if (!data.length) {
    return <div className="flex h-[190px] items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-500">Complete a recovery check-in to start your trend.</div>;
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={20} />
          <YAxis domain={[0, 100]} tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={LABEL_STYLE} cursor={{ stroke: 'rgba(255,255,255,0.1)' }} />
          <ReferenceLine y={80} stroke="#34D399" strokeDasharray="4 4" strokeOpacity={0.6} />
          <ReferenceLine y={45} stroke="#FB7185" strokeDasharray="4 4" strokeOpacity={0.6} />
          <Line type="monotone" dataKey="score" name="Recovery score" stroke="#38BDF8" strokeWidth={2.5} dot={{ r: 3, fill: '#38BDF8', strokeWidth: 0 }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HabitHeatmap({ data }: { data: Analytics['habits']['series'] }) {
  const cellTone = (completed: number, total: number) => {
    if (!total || completed === 0) return 'bg-white/[0.04] text-slate-600';
    const ratio = completed / total;
    if (ratio >= 0.99) return 'bg-brand-400 text-navy-950';
    if (ratio >= 0.6) return 'bg-brand-500/70 text-white';
    if (ratio >= 0.3) return 'bg-brand-500/40 text-brand-100';
    return 'bg-brand-500/20 text-brand-200';
  };
  return (
    <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-10 lg:grid-cols-[repeat(14,minmax(0,1fr))]" role="img" aria-label="Daily habit completion heatmap">
      {data.map((day) => (
        <div
          key={day.date}
          title={`${day.date}: ${day.completed} of ${day.total} habits`}
          className={cn('flex aspect-square flex-col items-center justify-center rounded-lg text-[9px] font-bold leading-none transition hover:scale-105', cellTone(day.completed, day.total))}
        >
          <span>{day.completed}</span>
          <span className="mt-0.5 text-[8px] font-medium opacity-70">{day.label}</span>
        </div>
      ))}
    </div>
  );
}
