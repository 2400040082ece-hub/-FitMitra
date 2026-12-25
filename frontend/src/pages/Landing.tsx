import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Check,
  Dumbbell,
  HeartPulse,
  Languages,
  Mic,
  Play,
  Salad,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Utensils,
  Volume2,
  Waves,
} from 'lucide-react';
import { Logo, LogoMark } from '../components/Logo';
import { Badge, Button, ProgressRing } from '../components/UI';
import { WeightChart } from '../components/Charts';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { isSpeechSynthesisSupported, speakText } from '../lib/voice';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Onboarding that listens',
    body: 'Goal, schedule, food preferences, budget and limitations become the context for every plan.',
  },
  {
    icon: Dumbbell,
    title: 'Workouts that fit your week',
    body: 'Home or gym, 15–60 minutes, with sets, reps, rest, warm-ups and beginner alternatives.',
  },
  {
    icon: Salad,
    title: 'Indian meals, real portions',
    body: 'Idli, dal, roti, paneer, eggs and rice — scaled to your calories and protein, not a US template.',
  },
  {
    icon: Sparkles,
    title: 'Ask FitMitra, in your language',
    body: 'A calm coach for protein, weight, training, sleep and habits in English, Telugu and Hindi.',
  },
  {
    icon: Mic,
    title: 'Talk, don’t type',
    body: 'Voice input and spoken replies make the coach usable for everyone, including low-literacy users.',
  },
  {
    icon: TrendingUp,
    title: 'Progress you can trust',
    body: 'Weight trends, workout consistency and habit streaks — never a plan change from one reading.',
  },
];

const STEPS = [
  { title: 'Tell us about you', body: 'Six quick steps cover your body, goal, schedule and food. No medical jargon.' },
  { title: 'Get your week', body: 'A workout split and an Indian meal plan are generated instantly, with swaps for every meal.' },
  { title: 'Log the small stuff', body: 'Tick a habit, mark a workout, log lunch. Every entry sharpens the next recommendation.' },
  { title: 'Adjust with evidence', body: 'After a week of data, FitMitra suggests one achievable change — not a whole-life overhaul.' },
];

const MODULES = [
  'Personalised onboarding',
  'Workout plan generator',
  'Indian nutrition planner',
  'Ask FitMitra assistant',
  'Voice interaction',
  'Calorie & protein estimator',
  'Daily habit tracker',
  'Progress analytics',
  'Adaptive recommendations',
  'Smart Recovery Coach',
];

const DEMO_WEIGHTS = [
  { date: '2026-12-01', weightKg: 79.4 },
  { date: '2026-12-05', weightKg: 79.0 },
  { date: '2026-12-09', weightKg: 78.7 },
  { date: '2026-12-13', weightKg: 78.6 },
  { date: '2026-12-17', weightKg: 78.3 },
  { date: '2026-12-21', weightKg: 78.2 },
];

const TELUGU_QUESTION = 'నాకు ప్రోటీన్ ఎక్కువగా కావాలి. ఏం తినాలి?';
const TELUGU_ANSWER =
  'మీ లక్ష్యానికి రోజుకు సుమారు 140 గ్రా ప్రోటీన్ కావాలి. ఉదయం గుడ్లు, మధ్యాహ్నం చికెన్, రాత్రి పనీర్ తినండి. ప్రతి భోజనంలో ఒక ప్రోటీన్ వంతు ఉంచండి.';

export function Landing() {
  const { isAuthenticated, isOnboarded, loginDemo } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [speaking, setSpeaking] = useState(false);

  const handleDemo = () => {
    loginDemo();
    toast('Demo account loaded with 21 days of realistic data. Explore freely — it is stored only in this browser.', 'success');
    navigate('/app');
  };

  const handlePlayTelugu = () => {
    if (!isSpeechSynthesisSupported()) {
      toast('Browser speech is not available here. The Telugu answer is shown as text.', 'info');
      return;
    }
    setSpeaking(true);
    const started = speakText(TELUGU_ANSWER, 'te', () => setSpeaking(false));
    if (!started) {
      setSpeaking(false);
      toast('Browser speech is not available here. The Telugu answer is shown as text.', 'info');
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-navy-950/75 backdrop-blur-2xl">
        <div className="section-pad flex h-[72px] items-center justify-between gap-4 py-3">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Landing page navigation">
            {[
              ['Features', '#features'],
              ['How it works', '#how-it-works'],
              ['Voice', '#voice'],
              ['Modules', '#modules'],
            ].map(([label, href]) => (
              <a key={href} href={href} className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/[0.05] hover:text-white">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />} onClick={() => navigate(isOnboarded ? '/app' : '/onboarding')}>
                {isOnboarded ? 'Open dashboard' : 'Continue onboarding'}
              </Button>
            ) : (
              <>
                <Link to="/login" className="hidden rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.05] hover:text-white sm:inline-flex">
                  Sign in
                </Link>
                <Button size="sm" onClick={handleDemo} leftIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}>
                  Try demo
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-hero-glow" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 -z-10 bg-grid-fade bg-grid [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true" />
          <div className="section-pad grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-28 lg:pt-24">
            <div className="relative z-10 max-w-2xl">
              <div className="eyebrow animate-fade-up">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-400" aria-hidden="true" />
                Built for India · తెలుగు · हिंदी · English
              </div>
              <h1 className="mt-6 animate-fade-up text-balance font-display text-[2.6rem] font-extrabold leading-[1.04] tracking-[-0.035em] animation-delay-100 sm:text-6xl lg:text-[4.4rem]">
                Fitness that speaks <span className="text-gradient">your language.</span>
              </h1>
              <p className="mt-6 max-w-xl animate-fade-up text-base leading-relaxed text-slate-300 animation-delay-200 sm:text-lg">
                FitMitra turns your goal, schedule and budget into a weekly workout plan, an affordable Indian meal plan and a coach you can actually talk to — in Telugu, Hindi or English.
              </p>
              <div className="mt-8 flex animate-fade-up flex-col gap-3 animation-delay-300 sm:flex-row sm:items-center">
                {isAuthenticated ? (
                  <Button size="lg" onClick={() => navigate(isOnboarded ? '/app' : '/onboarding')} rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                    {isOnboarded ? 'Open my dashboard' : 'Continue onboarding'}
                  </Button>
                ) : (
                  <>
                    <Link to="/register" className="block w-full sm:w-auto">
                      <Button size="lg" className="w-full sm:w-auto" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                        Start free
                      </Button>
                    </Link>
                    <Button size="lg" variant="secondary" className="w-full sm:w-auto" onClick={handleDemo} leftIcon={<Play className="h-4 w-4" aria-hidden="true" />}>
                      Explore the demo
                    </Button>
                  </>
                )}
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" />
                  No card needed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" />
                  Demo account included
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Languages className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" />
                  3 languages, text + voice
                </span>
              </div>
            </div>

            {/* Hero product preview */}
            <div className="relative mx-auto w-full max-w-[560px] animate-fade-up animation-delay-200">
              <div className="absolute -inset-8 -z-10 rounded-[3rem] bg-brand-500/15 blur-3xl" aria-hidden="true" />
              <div className="relative rotate-[0.8deg] rounded-[2rem] border border-white/10 bg-navy-900/90 p-4 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <LogoMark className="h-9 w-9 rounded-xl" />
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Friday, 25 December</p>
                      <p className="font-display text-sm font-bold text-white">Good morning, Aarav</p>
                    </div>
                  </div>
                  <Badge tone="brand" dot>
                    On track
                  </Badge>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  {[
                    { label: 'Calories', value: '1,780', unit: 'kcal', tone: 'text-brand-300' },
                    { label: 'Protein', value: '138', unit: 'g', tone: 'text-amber-300' },
                    { label: 'Recovery', value: '76', unit: '/100', tone: 'text-sky-300' },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{stat.label}</p>
                      <p className={`mt-1 font-display text-xl font-bold ${stat.tone}`}>
                        {stat.value}
                        <span className="ml-0.5 text-[10px] font-semibold text-slate-500">{stat.unit}</span>
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-[1.15fr_0.85fr]">
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-400">Today’s workout</p>
                        <p className="mt-1 font-display text-base font-bold text-white">Lower-body strength</p>
                      </div>
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/15 text-brand-300">
                        <Dumbbell className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="mt-4 space-y-2.5">
                      {[
                        ['Bodyweight squat', '3 × 10–12'],
                        ['Glute bridge', '3 × 12–15'],
                        ['Step-up', '3 × 8 each leg'],
                      ].map(([name, detail]) => (
                        <div key={name} className="flex items-center justify-between gap-2 rounded-xl bg-navy-900/60 px-3 py-2 text-xs">
                          <span className="flex items-center gap-2 text-slate-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-brand-400" aria-hidden="true" />
                            {name}
                          </span>
                          <span className="font-semibold text-slate-400">{detail}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                      <span>45 min · 5 movements</span>
                      <span className="font-semibold text-brand-300">Start session →</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3.5">
                      <ProgressRing value={138} max={140} size={74} stroke={7} label="Protein">
                        <span className="font-display text-lg font-bold text-white">138</span>
                        <span className="text-[9px] text-slate-500">of 140 g</span>
                      </ProgressRing>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Protein today</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">Almost there. Add curd or a boiled egg.</p>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Weight trend</p>
                        <span className="text-[10px] font-semibold text-brand-300">−1.2 kg / 3 wks</span>
                      </div>
                      <WeightChart data={DEMO_WEIGHTS} height={118} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating voice bubble */}
              <div className="absolute -bottom-7 -left-3 z-20 w-[250px] animate-float rounded-2xl border border-brand-400/25 bg-navy-800/95 p-3.5 shadow-glow backdrop-blur-xl sm:-left-8 sm:w-[280px]">
                <div className="flex items-start gap-2.5">
                  <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-400 text-navy-950">
                    <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand-400/50" aria-hidden="true" />
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-300">FitMitra · తెలుగు</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">“నమస్తే! ఈరోజు వర్కౌట్ 45 నిమిషాలు. మనం మొదలుపెడదాం.”</p>
                  </div>
                </div>
                <div className="mt-2.5 flex h-5 items-end gap-1" aria-hidden="true">
                  {[0.4, 0.9, 0.6, 1, 0.5, 0.8, 0.35, 0.7, 0.45, 0.95, 0.55, 0.75].map((h, index) => (
                    <span key={index} className="w-1 origin-bottom animate-wave rounded-full bg-brand-400/70" style={{ height: `${h * 100}%`, animationDelay: `${index * 70}ms` }} />
                  ))}
                </div>
              </div>

              <div className="absolute -right-3 top-24 z-20 hidden animate-float rounded-2xl border border-white/10 bg-navy-800/95 px-3.5 py-3 shadow-card backdrop-blur-xl animation-delay-500 sm:block lg:-right-7">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <Utensils className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Lunch · 540 kcal</p>
                    <p className="text-xs font-semibold text-white">Rice · dal · chicken curry</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stat strip */}
          <div className="section-pad pb-16">
            <div className="grid grid-cols-2 gap-3 rounded-3xl border border-white/[0.07] bg-white/[0.025] p-4 sm:grid-cols-4 sm:p-6">
              {[
                ['3', 'languages: English, Telugu, Hindi'],
                ['10', 'core modules in one companion'],
                ['35', 'Indian foods in the estimator'],
                ['0', 'plan changes from a single reading'],
              ].map(([value, label]) => (
                <div key={label} className="px-2 py-1 sm:px-4">
                  <p className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{value}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="section-pad scroll-mt-24 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Everything in one calm place</p>
            <h2 className="mt-4 text-balance text-3xl font-bold leading-tight sm:text-4xl">A fitness companion that understands Indian life.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-400">
              Not a generic template. Every plan starts from your body, your kitchen, your budget and your week.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="card card-hover animate-fade-up p-6" style={{ animationDelay: `${Math.min(index, 5) * 90}ms` }}>
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-400/10 text-brand-300 ring-1 ring-brand-400/15">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{feature.body}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="relative scroll-mt-24 border-y border-white/[0.06] bg-white/[0.018] py-20">
          <div className="section-pad">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
              <div>
                <p className="eyebrow">How it works</p>
                <h2 className="mt-4 text-balance text-3xl font-bold leading-tight sm:text-4xl">From “I want to get fit” to a plan you can follow tonight.</h2>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-400">
                  FitMitra keeps the first step small. You do not need a smartwatch, a gym membership or a pantry full of imported food.
                </p>
                <div className="mt-7 flex items-center gap-3">
                  <div className="flex -space-x-2" aria-hidden="true">
                    {['A', 'P', 'R', 'S'].map((initial, index) => (
                      <span key={initial} className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-navy-900 text-[11px] font-bold text-navy-950 ${['bg-brand-300', 'bg-amber-300', 'bg-sky-300', 'bg-violet-300'][index]}`}>
                        {initial}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-500">Built for the Indian plate, the Indian gym and the Indian family kitchen.</p>
                </div>
              </div>
              <ol className="relative space-y-3">
                <span className="absolute left-[27px] top-6 hidden h-[calc(100%-48px)] w-px bg-gradient-to-b from-brand-400/40 via-white/10 to-transparent sm:block" aria-hidden="true" />
                {STEPS.map((step, index) => (
                  <li key={step.title} className="card-soft relative flex gap-4 p-4 sm:p-5">
                    <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brand-400/25 bg-navy-800 font-display text-sm font-extrabold text-brand-300">
                      0{index + 1}
                    </span>
                    <div>
                      <h3 className="text-base font-bold">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-400">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Voice showcase */}
        <section id="voice" className="section-pad scroll-mt-24 py-20">
          <div className="relative overflow-hidden rounded-[2rem] border border-brand-400/15 bg-gradient-to-br from-navy-800 via-navy-850 to-navy-900 p-6 shadow-card sm:p-10 lg:p-14">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-500/15 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" aria-hidden="true" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr]">
              <div>
                <Badge tone="amber" dot>
                  Voice demo · browser speech
                </Badge>
                <h2 className="mt-5 text-balance text-3xl font-bold leading-tight sm:text-4xl">
                  Ask in Telugu. <span className="text-gradient">Hear it in Telugu.</span>
                </h2>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-300">
                  Type or speak your question in your language. FitMitra answers with your numbers — your protein target, today’s workout, your weight trend — and can read the answer aloud.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {['English', 'తెలుగు', 'हिंदी'].map((lang) => (
                    <span key={lang} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-200">
                      <Languages className="h-3.5 w-3.5 text-brand-300" aria-hidden="true" />
                      {lang}
                    </span>
                  ))}
                </div>
                <p className="mt-5 text-xs leading-relaxed text-slate-500">
                  Day 1 uses your browser’s speech engine and a clearly-labelled rule-based demo coach. Day 2 connects Sarvam 105B, Saaras v4 and Bulbul v4 Flash through the backend.
                </p>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-navy-950/60 p-4 shadow-soft backdrop-blur-xl sm:p-5">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-3">
                  <div className="flex items-center gap-2.5">
                    <LogoMark className="h-8 w-8 rounded-xl" />
                    <div>
                      <p className="text-sm font-bold text-white">Ask FitMitra</p>
                      <p className="text-[10px] text-slate-500">Demo coach · తెలుగు</p>
                    </div>
                  </div>
                  <Badge tone="slate">Text + voice</Badge>
                </div>
                <div className="space-y-4 py-5">
                  <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-brand-400 px-4 py-3 text-sm font-medium leading-relaxed text-navy-950">
                    {TELUGU_QUESTION}
                  </div>
                  <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-white/[0.08] bg-white/[0.045] px-4 py-3">
                    <p className="text-sm leading-relaxed text-slate-200">{TELUGU_ANSWER}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePlayTelugu}
                        className="inline-flex items-center gap-1.5 rounded-full border border-brand-400/25 bg-brand-400/10 px-3 py-1.5 text-[11px] font-semibold text-brand-300 transition hover:bg-brand-400/20"
                      >
                        {speaking ? <Waves className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                        {speaking ? 'Playing…' : 'Play demo voice'}
                      </button>
                      <span className="text-[10px] text-slate-500">Browser speech</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-navy-900/70 px-4 py-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-400/15 text-brand-300">
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="flex-1 text-xs text-slate-500">Ask about protein, workouts, sleep or habits…</p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-400 text-navy-950">
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Modules */}
        <section id="modules" className="section-pad scroll-mt-24 pb-20">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div>
              <p className="eyebrow">10 modules, one companion</p>
              <h2 className="mt-4 text-balance text-3xl font-bold leading-tight sm:text-4xl">Everything you need to start — and keep going.</h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-400">
                No scattered apps, no guilt. FitMitra connects your plan, your plate, your habits and your recovery in one place.
              </p>
              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-xs leading-relaxed text-slate-400">
                  FitMitra offers general fitness guidance, not medical advice. Stop if you feel pain, and review plans with a clinician if you have a medical condition.
                </p>
              </div>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {MODULES.map((module, index) => (
                <div key={module} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3.5 transition hover:border-brand-400/20 hover:bg-white/[0.05]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-400/10 text-[10px] font-bold text-brand-300">{String(index + 1).padStart(2, '0')}</span>
                  <span className="text-sm font-medium text-slate-200">{module}</span>
                  <Check className="ml-auto h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="section-pad pb-20">
          <div className="relative overflow-hidden rounded-[2rem] border border-brand-400/20 bg-gradient-to-br from-brand-500 via-brand-600 to-emerald-800 px-6 py-12 text-center shadow-glow sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute inset-0 bg-grid-fade bg-grid opacity-30" aria-hidden="true" />
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-navy-950/15 bg-navy-950/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-navy-950">
                <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />
                Your first week starts here
              </span>
              <h2 className="mt-5 text-balance font-display text-3xl font-extrabold leading-tight text-navy-950 sm:text-5xl">One small step today. A healthier year ahead.</h2>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-navy-900/80 sm:text-base">
                Start with your real numbers and your real kitchen. FitMitra will handle the rest — one week at a time.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link to="/register" className="block w-full sm:w-auto">
                  <Button size="lg" className="w-full bg-navy-950 text-white shadow-xl hover:bg-navy-900 sm:w-auto" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                    Create my free account
                  </Button>
                </Link>
                <Button size="lg" variant="secondary" className="w-full border-navy-950/20 bg-navy-950/10 text-navy-950 hover:bg-navy-950/15 sm:w-auto" onClick={handleDemo} leftIcon={<Play className="h-4 w-4" aria-hidden="true" />}>
                  Open the demo account
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] py-10">
        <div className="section-pad flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              FitMitra is a multilingual fitness and nutrition companion built for the Sarvam AI Hackathon. General guidance only — not a substitute for medical care.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-10 gap-y-4 text-xs">
            <div>
              <p className="mb-2 font-semibold text-slate-300">Product</p>
              <div className="space-y-1.5 text-slate-500">
                <a href="#features" className="block hover:text-brand-300">Features</a>
                <a href="#voice" className="block hover:text-brand-300">Voice</a>
                <a href="#modules" className="block hover:text-brand-300">Modules</a>
              </div>
            </div>
            <div>
              <p className="mb-2 font-semibold text-slate-300">Get started</p>
              <div className="space-y-1.5 text-slate-500">
                <Link to="/register" className="block hover:text-brand-300">Create account</Link>
                <Link to="/login" className="block hover:text-brand-300">Sign in</Link>
                <button type="button" onClick={handleDemo} className="block text-left hover:text-brand-300">Demo account</button>
              </div>
            </div>
            <div>
              <p className="mb-2 font-semibold text-slate-300">Prototype</p>
              <div className="space-y-1.5 text-slate-500">
                <p>Day 1 · Frontend only</p>
                <p>v0.1.0 · 25 Dec 2026</p>
                <p className="inline-flex items-center gap-1.5 text-amber-300/80">
                  <BrainCircuit className="h-3.5 w-3.5" aria-hidden="true" />
                  Local demo data
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="section-pad mt-8 flex flex-col gap-2 border-t border-white/[0.05] pt-5 text-[11px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 FitMitra. Built with React, Vite, TypeScript and Tailwind CSS.</p>
          <p className="inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            Fitness that speaks your language
          </p>
        </div>
      </footer>
    </div>
  );
}
