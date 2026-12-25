import { useEffect, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2, X } from 'lucide-react';
import { cn } from '../lib/utils';

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-400 text-navy-950 hover:bg-brand-300 active:bg-brand-500 shadow-[0_12px_34px_-14px_rgba(52,211,153,0.85)]',
  secondary: 'border border-white/10 bg-white/[0.06] text-white hover:border-white/20 hover:bg-white/[0.1]',
  ghost: 'text-slate-300 hover:bg-white/[0.07] hover:text-white',
  outline: 'border border-brand-400/35 bg-brand-400/[0.06] text-brand-300 hover:bg-brand-400/[0.12]',
  danger: 'bg-rose-500/90 text-white hover:bg-rose-500',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-11 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-[52px] gap-2.5 rounded-2xl px-6 text-[15px]',
  icon: 'h-10 w-10 rounded-xl p-0',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950 disabled:cursor-not-allowed disabled:opacity-50',
        fullWidth ? 'w-full' : 'shrink-0',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Card / Badge / Section heading
// ---------------------------------------------------------------------------
export function Card({ children, className, hover = false }: { children: ReactNode; className?: string; hover?: boolean }) {
  return <div className={cn('card', hover && 'card-hover', className)}>{children}</div>;
}

type BadgeTone = 'brand' | 'amber' | 'sky' | 'rose' | 'slate' | 'violet';

const BADGE_TONES: Record<BadgeTone, string> = {
  brand: 'border-brand-400/25 bg-brand-400/10 text-brand-300',
  amber: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  sky: 'border-sky-400/25 bg-sky-400/10 text-sky-300',
  rose: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
  slate: 'border-white/10 bg-white/[0.05] text-slate-300',
  violet: 'border-violet-400/25 bg-violet-400/10 text-violet-300',
};

export function Badge({ children, tone = 'slate', dot = false, className }: { children: ReactNode; tone?: BadgeTone; dot?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none', BADGE_TONES[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-400">{eyebrow}</p>}
        <h1 className="text-balance text-2xl font-bold leading-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-[15px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Form fields
// ---------------------------------------------------------------------------
interface FieldShellProps {
  label?: string;
  hint?: string;
  error?: string;
  id: string;
  children: ReactNode;
  className?: string;
}

function FieldShell({ label, hint, error, id, children, className }: FieldShellProps) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label-base">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-rose-300" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-slate-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  wrapperClassName?: string;
}

export function Input({ label, hint, error, leading, trailing, wrapperClassName, className, id, ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} id={inputId} className={wrapperClassName}>
      <div className="relative">
        {leading && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">{leading}</span>}
        <input
          id={inputId}
          className={cn('input-base', Boolean(leading) && 'pl-10', Boolean(trailing) && 'pr-11', error && 'border-rose-400/50 focus:border-rose-400/70 focus:ring-rose-400/20', className)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          {...rest}
        />
        {trailing && <span className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</span>}
      </div>
    </FieldShell>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export function Textarea({ label, hint, error, wrapperClassName, className, id, ...rest }: TextareaProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} id={inputId} className={wrapperClassName}>
      <textarea
        id={inputId}
        className={cn('input-base min-h-[96px] resize-y leading-relaxed', error && 'border-rose-400/50', className)}
        aria-invalid={Boolean(error)}
        {...rest}
      />
    </FieldShell>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: { value: string; label: string }[];
  wrapperClassName?: string;
}

export function Select({ label, hint, error, options, wrapperClassName, className, id, ...rest }: SelectProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} id={inputId} className={wrapperClassName}>
      <select id={inputId} className={cn('input-base appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-10', className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")" }} {...rest}>
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-navy-900 text-white">
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

// ---------------------------------------------------------------------------
// Segmented control
// ---------------------------------------------------------------------------
interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  className,
  ariaLabel,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={cn('inline-flex rounded-xl border border-white/10 bg-navy-900/70 p-1', className)} role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg font-semibold transition duration-200',
              size === 'sm' ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs',
              active ? 'bg-brand-400 text-navy-950 shadow-sm' : 'text-slate-400 hover:text-white',
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------
export function ProgressBar({
  value,
  max = 100,
  tone = 'brand',
  className,
  label,
}: {
  value: number;
  max?: number;
  tone?: 'brand' | 'amber' | 'sky' | 'rose' | 'violet';
  className?: string;
  label?: string;
}) {
  const pct = Math.min(100, Math.max(0, max ? (value / max) * 100 : 0));
  const toneClass = {
    brand: 'bg-gradient-to-r from-brand-500 to-brand-300',
    amber: 'bg-gradient-to-r from-amber-500 to-amber-300',
    sky: 'bg-gradient-to-r from-sky-500 to-sky-300',
    rose: 'bg-gradient-to-r from-rose-500 to-rose-300',
    violet: 'bg-gradient-to-r from-violet-500 to-violet-300',
  }[tone];
  return (
    <div className={className}>
      {label && <p className="mb-1.5 text-xs text-slate-400">{label}</p>}
      <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Progress'}>
        <div className={cn('h-full rounded-full transition-[width] duration-700 ease-out', toneClass)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ProgressRing({
  value,
  max = 100,
  size = 92,
  stroke = 8,
  tone = 'brand',
  children,
  label,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  tone?: 'brand' | 'amber' | 'sky' | 'rose' | 'violet';
  children?: ReactNode;
  label?: string;
}) {
  const id = useId().replace(/:/g, '');
  const pct = Math.min(100, Math.max(0, max ? (value / max) * 100 : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;
  const colors: Record<string, [string, string]> = {
    brand: ['#34D399', '#059669'],
    amber: ['#FBBF24', '#D97706'],
    sky: ['#38BDF8', '#0284C7'],
    rose: ['#FB7185', '#E11D48'],
    violet: ['#A78BFA', '#7C3AED'],
  };
  const [from, to] = colors[tone];
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${label ?? 'Progress'}: ${Math.round(pct)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#ring-${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 800ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function MacroBar({ label, value, target, unit = 'g', tone = 'brand' }: { label: string; value: number; target: number; unit?: string; tone?: 'brand' | 'amber' | 'sky' | 'violet' }) {
  const pct = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
  const barColor = { brand: 'bg-brand-400', amber: 'bg-amber-400', sky: 'bg-sky-400', violet: 'bg-violet-400' }[tone];
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-slate-300">{label}</span>
        <span className="text-slate-500">
          <span className="font-semibold text-white">{Math.round(value)}</span> / {Math.round(target)} {unit}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
        <div className={cn('h-full rounded-full transition-[width] duration-700', barColor)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modal
// ---------------------------------------------------------------------------
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  const maxWidth = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' }[size];
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto bg-navy-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={onClose} role="presentation">
      <div
        className={cn('relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-navy-850 p-5 shadow-card animate-fade-up sm:rounded-3xl sm:p-6', maxWidth)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-bold">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm leading-relaxed text-slate-400">{description}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-slate-400 transition hover:bg-white/[0.07] hover:text-white" aria-label="Close dialog">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {children}
        {footer && <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-white/[0.06]', className)} aria-hidden="true" />;
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center">
      {icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-400/10 text-brand-300">{icon}</div>}
      <h3 className="text-base font-semibold">{title}</h3>
      {body && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-400">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description, id, ariaLabel }: { checked: boolean; onChange: (checked: boolean) => void; label?: string; description?: string; id?: string; ariaLabel?: string }) {
  const autoId = useId();
  const toggleId = id ?? autoId;
  return (
    <div className="flex items-start justify-between gap-4">
      {(label || description) && (
        <div>
          {label && (
            <label htmlFor={toggleId} className="cursor-pointer text-sm font-semibold text-white">
              {label}
            </label>
          )}
          {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{description}</p>}
        </div>
      )}
      <button
        id={toggleId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel ?? label}
        onClick={() => onChange(!checked)}
        className={cn('relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors duration-200', checked ? 'border-brand-400 bg-brand-400' : 'border-white/15 bg-white/[0.08]')}
      >
        <span className={cn('absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow transition-transform duration-200', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
      </button>
    </div>
  );
}

export function InfoTile({ icon, label, value, hint }: { icon: ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="card-soft flex items-start gap-3 p-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300">{icon}</div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-white">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}
