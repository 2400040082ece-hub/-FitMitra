import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('relative inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-navy-800 ring-1 ring-white/10', className)} aria-hidden="true">
      <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none">
        <defs>
          <linearGradient id="logo-leaf" x1="8" y1="28" x2="32" y2="8" gradientUnits="userSpaceOnUse">
            <stop stopColor="#34D399" />
            <stop offset="1" stopColor="#059669" />
          </linearGradient>
        </defs>
        <path d="M9 29c0-9.4 6.6-17 17.4-18.6C26.4 21 20 29 9 29Z" fill="url(#logo-leaf)" />
        <path d="M9 29c4.8-6.6 9.6-10.6 17.4-13.6" stroke="#A7F3D0" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="30.5" cy="8.5" r="3.2" fill="#FBBF24" />
      </svg>
    </span>
  );
}

export function Logo({ to = '/', compact = false, className }: { to?: string; compact?: boolean; className?: string }) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300', className)} aria-label="FitMitra home">
      <LogoMark className="transition duration-300 group-hover:ring-brand-400/40" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-xl font-extrabold tracking-tight text-white">
            Fit<span className="text-brand-400">Mitra</span>
          </span>
          <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.24em] text-slate-500">AI fitness · India</span>
        </span>
      )}
    </Link>
  );
}
