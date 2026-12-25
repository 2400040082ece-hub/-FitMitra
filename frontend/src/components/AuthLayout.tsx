import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Languages, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from './Logo';

const BENEFITS = [
  'A weekly workout plan for home or gym',
  'Affordable Indian meals with portions and swaps',
  'A coach that answers in English, Telugu and Hindi',
];

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.02fr_0.98fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden border-r border-white/[0.07] bg-navy-900/60 p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 bg-grid-fade bg-grid [mask-image:linear-gradient(to_bottom,black,transparent_90%)]" aria-hidden="true" />
        <div className="relative">
          <Logo />
          <div className="mt-20 max-w-lg">
            <p className="eyebrow">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Your multilingual fitness companion
            </p>
            <h1 className="mt-5 text-balance font-display text-5xl font-extrabold leading-[1.05] tracking-[-0.035em] xl:text-6xl">
              Your fitness, <span className="text-gradient">in your language.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-300">
              FitMitra builds your week around your body, your kitchen and your budget — then helps you keep going, one small step at a time.
            </p>
            <ul className="mt-8 space-y-3">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative mt-12 max-w-lg">
          <div className="rounded-3xl border border-white/[0.08] bg-navy-950/50 p-5 backdrop-blur-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-400 text-navy-950">
                <Languages className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold text-brand-300">తెలుగు · हिंदी · English</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">“నాకు ప్రోటీన్ ఎక్కువగా కావాలి. ఏం తినాలి?”</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">Ask in your language. Get an answer with your numbers.</p>
              </div>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-brand-400" aria-hidden="true" />
            General fitness guidance, not medical advice.
          </div>
        </div>
      </aside>

      {/* Form panel */}
      <main className="relative flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
          <Link to="/" className="rounded-xl p-2 text-slate-400 transition hover:bg-white/[0.06] hover:text-white" aria-label="Back to home">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-7">
            <h2 className="text-balance text-3xl font-bold leading-tight">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{subtitle}</p>
          </div>
          {children}
          <div className="mt-6 text-center text-sm text-slate-400">{footer}</div>
        </div>
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 pb-2 text-[11px] text-slate-600">
          <Link to="/" className="inline-flex items-center gap-1.5 hover:text-slate-300">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to home
          </Link>
          <span>Day 1 prototype · v0.1.0</span>
        </div>
      </main>
    </div>
  );
}
