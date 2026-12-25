import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Apple,
  BrainCircuit,
  CalendarDays,
  Dumbbell,
  HeartPulse,
  Home,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MoreHorizontal,
  Settings,
  Sparkles,
  TrendingUp,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { languageLabel } from '../lib/i18n';
import { cn, initials } from '../lib/utils';
import type { Language } from '../types';
import { Logo, LogoMark } from './Logo';
import { Badge } from './UI';

interface NavItem {
  to: string;
  key: 'dashboard' | 'ask' | 'workouts' | 'nutrition' | 'habits' | 'progress' | 'recovery' | 'profile';
  icon: LucideIcon;
}

const NAV_SECTIONS: { titleKey: 'sectionOverview' | 'sectionPlan' | 'sectionInsights' | 'sectionAccount'; items: NavItem[] }[] = [
  {
    titleKey: 'sectionOverview',
    items: [
      { to: '/app', key: 'dashboard', icon: LayoutDashboard },
      { to: '/app/ask', key: 'ask', icon: Sparkles },
    ],
  },
  {
    titleKey: 'sectionPlan',
    items: [
      { to: '/app/workouts', key: 'workouts', icon: Dumbbell },
      { to: '/app/nutrition', key: 'nutrition', icon: Apple },
      { to: '/app/habits', key: 'habits', icon: ListChecks },
    ],
  },
  {
    titleKey: 'sectionInsights',
    items: [
      { to: '/app/progress', key: 'progress', icon: TrendingUp },
      { to: '/app/recovery', key: 'recovery', icon: HeartPulse },
    ],
  },
  {
    titleKey: 'sectionAccount',
    items: [{ to: '/app/profile', key: 'profile', icon: Settings }],
  },
];

const ALL_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);
const MOBILE_TABS: { to: string; label: string; icon: LucideIcon; match?: string[] }[] = [
  { to: '/app', label: 'Home', icon: Home },
  { to: '/app/ask', label: 'Ask', icon: Sparkles },
  { to: '/app/workouts', label: 'Workout', icon: Dumbbell },
  { to: '/app/nutrition', label: 'Food', icon: Apple },
  { to: '#more', label: 'More', icon: MoreHorizontal, match: ['/app/habits', '/app/progress', '/app/recovery', '/app/profile'] },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { currentUser, profile, t, logout, language, updateProfile } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const user = currentUser;
  const name = user?.name ?? 'FitMitra user';

  const handleLogout = () => {
    logout();
    toast('You have been logged out.', 'info');
    navigate('/');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-6">
        <Logo to="/app" />
      </div>

      <div className="mx-5 mt-5 flex items-center justify-between rounded-2xl border border-amber-400/15 bg-amber-400/[0.06] px-3 py-2.5">
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-4 w-4 text-amber-300" aria-hidden="true" />
          <span className="text-xs font-semibold text-amber-200">{t.common.demoMode}</span>
        </div>
        <span className="text-[10px] font-medium uppercase tracking-wider text-amber-300/70">Day 1</span>
      </div>

      <nav className="mt-6 flex-1 space-y-6 overflow-y-auto px-4 pb-4" aria-label="Main navigation">
        {NAV_SECTIONS.map((section) => (
          <div key={section.titleKey}>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">{t.nav[section.titleKey]}</p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/app'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition duration-200',
                        isActive
                          ? 'border-brand-400/20 bg-brand-400/[0.1] text-brand-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                          : 'border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg transition', isActive ? 'bg-brand-400/15 text-brand-300' : 'bg-white/[0.04] text-slate-500 group-hover:text-slate-300')}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="flex-1">{t.nav[item.key]}</span>
                        {item.key === 'ask' && <span className="rounded-full bg-brand-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-brand-300">AI</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mx-4 mb-4 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 font-display text-sm font-bold text-navy-950">
            {initials(name)}
            {user?.isDemo && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-navy-850 bg-amber-400" aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{name}</p>
            <p className="truncate text-[11px] text-slate-500">{user?.isDemo ? t.common.demoAccount : user?.email}</p>
          </div>
          <button type="button" onClick={handleLogout} className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.06] hover:text-rose-300" aria-label={t.common.logOut} title={t.common.logOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
          <span className="text-[10px] text-slate-600">v0.1.0 · Day 1 · 25 Dec 2026</span>
          <label className="sr-only" htmlFor="sidebar-language">
            Language
          </label>
          <select
            id="sidebar-language"
            value={language}
            onChange={(event) => updateProfile({ preferred_language: event.target.value as Language })}
            className="rounded-lg border border-white/10 bg-navy-900 px-2 py-1 text-[10px] font-semibold text-slate-300 outline-none focus:border-brand-400/50"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు</option>
            <option value="hi">हिंदी</option>
          </select>
        </div>
      </div>
      {!profile && <span className="sr-only">No profile loaded</span>}
    </div>
  );
}

export function AppShell() {
  const { currentUser, t, language, updateProfile, profile } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  const activeItem = ALL_ITEMS.find((item) => item.to === location.pathname);
  const moreActive = !['/app', '/app/ask', '/app/workouts', '/app/nutrition'].includes(location.pathname);

  return (
    <div className="min-h-screen">
      <a href="#main-content" className="sr-only z-[100] rounded-lg bg-brand-400 px-4 py-2 font-semibold text-navy-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] border-r border-white/[0.07] bg-navy-900/80 backdrop-blur-2xl lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button type="button" className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-label="Close navigation menu" />
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-[320px] border-r border-white/10 bg-navy-900 shadow-card animate-fade-in">
            <button type="button" onClick={() => setMobileOpen(false)} className="absolute right-4 top-5 z-10 rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Close navigation menu">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-[272px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-navy-950/75 backdrop-blur-2xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={() => setMobileOpen(true)} className="rounded-xl p-2 text-slate-300 transition hover:bg-white/[0.07] hover:text-white lg:hidden" aria-label="Open navigation menu">
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="lg:hidden">
                <Logo to="/app" compact />
              </div>
              <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
                <span className="text-slate-500">Workspace</span>
                <span className="text-slate-700">/</span>
                <span className="truncate font-semibold text-white">{activeItem ? t.nav[activeItem.key] : t.nav.dashboard}</span>
              </div>
              <div className="min-w-0 lg:hidden">
                <p className="truncate text-sm font-semibold text-white">{activeItem ? t.nav[activeItem.key] : t.nav.dashboard}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="hidden items-center gap-2 text-xs text-slate-400 md:inline-flex">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
              </span>
              <Badge tone="amber" dot className="hidden sm:inline-flex">
                {t.common.demoMode}
              </Badge>
              <label className="sr-only" htmlFor="topbar-language">
                Language
              </label>
              <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{languageLabel(language)}</span>
                <select
                  id="topbar-language"
                  value={language}
                  onChange={(event) => updateProfile({ preferred_language: event.target.value as Language })}
                  className="w-5 cursor-pointer appearance-none bg-transparent text-transparent outline-none"
                  aria-label="Change language"
                >
                  <option value="en" className="text-white">English</option>
                  <option value="te" className="text-white">తెలుగు</option>
                  <option value="hi" className="text-white">हिंदी</option>
                </select>
              </div>
              {currentUser && (
                <div className="hidden h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 font-display text-xs font-bold text-navy-950 sm:flex" title={currentUser.name}>
                  {initials(currentUser.name)}
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy-900/95 backdrop-blur-2xl lg:hidden" aria-label="Mobile navigation">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isMore = tab.to === '#more';
            const isActive = isMore ? moreActive : location.pathname === tab.to;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  if (isMore) setMobileOpen(true);
                  else navigate(tab.to);
                }}
                className={cn('flex flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-semibold transition', isActive ? 'text-brand-300' : 'text-slate-500 hover:text-slate-300')}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className={cn('flex h-7 w-10 items-center justify-center rounded-full transition', isActive && 'bg-brand-400/15')}>
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Small reminder for screen readers that the shell is a demo */}
      {profile && <span className="sr-only">FitMitra frontend prototype. Demo data is stored locally in this browser.</span>}
      {!currentUser && <span className="sr-only">No active user</span>}
    </div>
  );
}

// Re-export a few icons used by other modules from this file? Not needed; keep imports local.
export { LogoMark };
