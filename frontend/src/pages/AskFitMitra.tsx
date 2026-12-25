import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BrainCircuit,
  CheckCircle2,
  Dumbbell,
  Flame,
  HeartPulse,
  Info,
  Languages,
  ListChecks,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Target,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LogoMark } from '../components/Logo';
import { Badge, Button, Card, Segmented, Toggle } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { computeAnalytics } from '../lib/analytics';
import { todayISO } from '../lib/dates';
import { followUpsFor } from '../lib/demoCoach';
import { calculateTargets, getWorkoutDay } from '../lib/engines';
import { languageLabel } from '../lib/i18n';
import { cn, sleep } from '../lib/utils';
import { isDictationSupported, isSpeechSynthesisSupported, speakText, startDictation, stopSpeaking, type DictationHandle } from '../lib/voice';
import type { ChatMessage, Language } from '../types';

const EXTRA_SUGGESTIONS: Record<Language, string[]> = {
  en: ['How much water should I drink?', 'What is a good Indian breakfast?', 'I feel tired today — should I train?', 'How do I build a habit?'],
  te: ['రోజుకి ఎంత నీరు తాగాలి?', 'మంచి భారతీయ టిఫిన్ ఏమిటి?', 'నేను అలసటగా ఉన్నాను — వర్కౌట్ చేయాలా?', 'అలవాటు ఎలా పెంచుకోవాలి?'],
  hi: ['रोज़ कितना पानी पिऊँ?', 'अच्छा भारतीय नाश्ता क्या है?', 'मैं थका हुआ हूँ — वर्कआउट करूँ?', 'आदत कैसे बनाएँ?'],
};

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function AskFitMitra() {
  const { data, profile, nutritionPlan, workoutPlan, language, t, sendChat, clearChat, updateProfile } = useApp();
  const { toast } = useToast();
  const [params] = useSearchParams();
  const initialQuestion = params.get('q') ?? '';
  const [chatLanguage, setChatLanguage] = useState<Language>(language);
  const [input, setInput] = useState(initialQuestion);
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(profile?.voice_enabled ?? true);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const dictationRef = useRef<DictationHandle | null>(null);
  const autoSentRef = useRef(false);
  const messages = data.chat;
  const lastAssistantId = [...messages].reverse().find((message) => message.role === 'assistant')?.id ?? null;

  const targets = nutritionPlan?.targets ?? (profile ? calculateTargets(profile) : null);
  const todayDay = getWorkoutDay(workoutPlan);
  const analytics = useMemo(() => computeAnalytics(data, 14), [data]);
  const latestRecovery = [...data.recoveryLogs].sort((a, b) => a.date.localeCompare(b.date)).slice(-1)[0] ?? null;
  const suggestions = useMemo(() => {
    const base = followUpsFor(chatLanguage);
    const extra = EXTRA_SUGGESTIONS[chatLanguage];
    return [...new Set([...base, ...extra])].slice(0, 6);
  }, [chatLanguage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, thinking]);

  useEffect(() => {
    return () => {
      dictationRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    setChatLanguage(language);
  }, [language]);

  const stopVoice = () => {
    stopSpeaking();
    setSpeakingId(null);
  };

  const speak = (message: ChatMessage) => {
    if (speakingId === message.id) {
      stopVoice();
      return;
    }
    setSpeakingId(message.id);
    const started = speakText(message.content, message.language, () => setSpeakingId(null));
    if (!started) {
      setSpeakingId(null);
      toast('Browser speech is not available here. The answer is shown as text.', 'info');
    }
  };

  async function handleSend(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || thinking) return;
    if (listening) {
      dictationRef.current?.stop();
      setListening(false);
    }
    stopVoice();
    setInput('');
    setThinking(true);
    await sleep(480);
    const response = sendChat(text, chatLanguage);
    setThinking(false);
    if (!response) {
      toast('Could not get an answer. Please try again.', 'error');
      return;
    }
    if (voiceEnabled) {
      setSpeakingId(response.id);
      const started = speakText(response.content, response.language, () => setSpeakingId(null));
      if (!started) setSpeakingId(null);
    }
  }

  useEffect(() => {
    if (initialQuestion && !autoSentRef.current) {
      autoSentRef.current = true;
      void handleSend(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleSend();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const handleLanguageChange = (next: Language) => {
    setChatLanguage(next);
    updateProfile({ preferred_language: next });
    stopVoice();
    toast(`Coach language set to ${languageLabel(next)}.`, 'info');
  };

  const handleVoiceToggle = (checked: boolean) => {
    setVoiceEnabled(checked);
    updateProfile({ voice_enabled: checked });
    if (!checked) stopVoice();
  };

  const handleMic = () => {
    if (listening) {
      dictationRef.current?.stop();
      dictationRef.current = null;
      setListening(false);
      return;
    }
    if (!isDictationSupported()) {
      toast(t.ask.micUnsupported, 'info');
      return;
    }
    stopVoice();
    setListening(true);
    const handle = startDictation(chatLanguage, {
      onInterim: (text) => setInput(text),
      onFinal: (text) => {
        setInput(text);
        setListening(false);
        dictationRef.current = null;
        toast('Voice captured. Press Send to ask your question.', 'success');
      },
      onError: (error) => {
        setListening(false);
        dictationRef.current = null;
        toast(error === 'not-allowed' || error === 'service-not-allowed' ? t.ask.micDenied : t.ask.micUnsupported, 'error');
      },
      onEnd: () => {
        setListening(false);
        dictationRef.current = null;
      },
    });
    if (!handle) {
      setListening(false);
      toast(t.ask.micUnsupported, 'info');
    } else {
      dictationRef.current = handle;
    }
  };

  const handleClear = () => {
    stopVoice();
    clearChat();
    toast('Started a new chat. Your history was cleared.', 'info');
  };

  if (!profile || !targets) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-2xl font-bold">Complete onboarding first</h1>
        <p className="mt-2 text-sm text-slate-400">FitMitra needs your profile before it can give personalised answers.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-400">Multilingual coach</p>
          <h1 className="mt-2 text-balance font-display text-3xl font-extrabold leading-tight sm:text-4xl">{t.ask.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{t.ask.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="amber" dot>Demo coach · rule-based</Badge>
          <Badge tone="sky" dot>Browser voice</Badge>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Chat panel */}
        <Card className="flex h-[calc(100dvh-320px)] min-h-[460px] flex-col overflow-hidden xl:h-auto xl:min-h-[620px]">
          <div className="flex flex-col gap-3 border-b border-white/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-center gap-3">
              <LogoMark className="h-10 w-10" />
              <div>
                <p className="text-sm font-bold text-white">FitMitra</p>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-400" aria-hidden="true" />
                  Online · demo mode
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Languages className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <Segmented
                  ariaLabel="Coach language"
                  size="sm"
                  value={chatLanguage}
                  onChange={(value) => handleLanguageChange(value as Language)}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'te', label: 'తెలుగు' },
                    { value: 'hi', label: 'हिंदी' },
                  ]}
                />
              </div>
              <Button variant="ghost" size="sm" onClick={handleClear} leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />} aria-label={t.ask.newChat}>
                <span className="hidden sm:inline">{t.ask.newChat}</span>
              </Button>
            </div>
          </div>

          <div className="border-b border-amber-400/10 bg-amber-400/[0.045] px-4 py-3 sm:px-5">
            <div className="flex items-start gap-2.5">
              <BrainCircuit className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <p className="text-[11px] leading-relaxed text-amber-100/70 sm:text-xs">{t.ask.demoNotice}</p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5" aria-live="polite" aria-label="Chat messages">
            {messages.map((message) => {
              const isUser = message.role === 'user';
              const isAssistant = !isUser;
              const isLastAssistant = message.id === lastAssistantId;
              return (
                <div key={message.id} className={cn('flex gap-3', isUser ? 'justify-end' : 'justify-start')}>
                  {isAssistant && (
                    <span className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-navy-800 ring-1 ring-white/10 sm:flex">
                      <LogoMark className="h-7 w-7 rounded-lg" />
                    </span>
                  )}
                  <div className={cn('max-w-[88%] sm:max-w-[80%]', isUser && 'flex flex-col items-end')}>
                    <div
                      className={cn(
                        'rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-soft',
                        isUser
                          ? 'rounded-br-md bg-brand-400 font-medium text-navy-950'
                          : 'rounded-tl-md border border-white/[0.08] bg-white/[0.045] text-slate-200',
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    </div>
                    <div className={cn('mt-1.5 flex flex-wrap items-center gap-2 px-1 text-[10px] text-slate-600', isUser && 'justify-end')}>
                      <span>{formatTime(message.created_at)}</span>
                      {isAssistant && (
                        <>
                          <span>·</span>
                          <span>{languageLabel(message.language)}</span>
                          <span>·</span>
                          <span className="text-amber-400/80">Demo coach</span>
                          <button
                            type="button"
                            onClick={() => speak(message)}
                            className="ml-1 inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-slate-300 transition hover:border-brand-400/30 hover:text-brand-200"
                            aria-label={speakingId === message.id ? t.ask.stop : t.ask.speak}
                          >
                            {speakingId === message.id ? <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" /> : <Volume2 className="h-3 w-3" aria-hidden="true" />}
                            {speakingId === message.id ? t.ask.stop : t.ask.speak}
                          </button>
                        </>
                      )}
                    </div>
                    {isAssistant && isLastAssistant && message.follow_ups && message.follow_ups.length > 0 && !thinking && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {message.follow_ups.map((followUp) => (
                          <button
                            key={followUp}
                            type="button"
                            onClick={() => void handleSend(followUp)}
                            className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-left text-[11px] font-medium text-slate-300 transition hover:border-brand-400/30 hover:bg-brand-400/[0.08] hover:text-brand-100"
                          >
                            {followUp}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {thinking && (
              <div className="flex gap-3">
                <span className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-navy-800 ring-1 ring-white/10 sm:flex">
                  <LogoMark className="h-7 w-7 rounded-lg" />
                </span>
                <div className="rounded-2xl rounded-tl-md border border-white/[0.08] bg-white/[0.045] px-4 py-3.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {[0, 1, 2].map((index) => (
                      <span key={index} className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: `${index * 120}ms` }} />
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">{t.ask.thinking}</p>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions + composer */}
          <div className="border-t border-white/[0.07] bg-navy-900/40 p-3.5 sm:p-4">
            <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto pb-1">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void handleSend(suggestion)}
                  disabled={thinking}
                  className="shrink-0 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-brand-400/30 hover:bg-brand-400/[0.08] hover:text-brand-100 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {listening && (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-3.5 py-2.5" role="status">
                <span className="flex h-6 items-end gap-0.5" aria-hidden="true">
                  {[0.5, 1, 0.7, 0.9, 0.45].map((height, index) => (
                    <span key={index} className="w-0.5 origin-bottom animate-wave rounded-full bg-rose-300" style={{ height: `${height * 100}%`, animationDelay: `${index * 80}ms` }} />
                  ))}
                </span>
                <p className="flex-1 text-xs font-medium text-rose-100">{t.ask.listening} Speak now, then pause.</p>
                <button type="button" onClick={handleMic} className="rounded-lg bg-rose-400/20 px-2.5 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-400/30">
                  Stop
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-end gap-2">
              <button
                type="button"
                onClick={handleMic}
                className={cn(
                  'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition',
                  listening ? 'border-rose-400/50 bg-rose-400/15 text-rose-200' : 'border-white/10 bg-white/[0.05] text-slate-300 hover:border-brand-400/30 hover:text-brand-200',
                )}
                aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                title={listening ? 'Stop voice input' : 'Start voice input'}
              >
                {listening && <span className="absolute inset-0 animate-pulse-ring rounded-xl bg-rose-400/30" aria-hidden="true" />}
                {listening ? <MicOff className="relative h-4 w-4" aria-hidden="true" /> : <Mic className="relative h-4 w-4" aria-hidden="true" />}
              </button>
              <label htmlFor="ask-input" className="sr-only">Your question</label>
              <textarea
                id="ask-input"
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t.ask.placeholder}
                className="input-base max-h-32 min-h-[44px] flex-1 resize-none py-3"
                disabled={thinking}
              />
              <Button type="submit" size="icon" className="h-11 w-11" loading={thinking} disabled={!input.trim() || thinking} aria-label={t.ask.send}>
                {!thinking && <Send className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </form>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-slate-600">
              <span>Enter to send · Shift + Enter for a new line</span>
              <span className="inline-flex items-center gap-1.5">
                {voiceEnabled ? <Volume2 className="h-3 w-3 text-brand-400" aria-hidden="true" /> : <VolumeX className="h-3 w-3" aria-hidden="true" />}
                {voiceEnabled ? t.ask.voiceOn : t.ask.voiceOff}
              </span>
            </div>
          </div>
        </Card>

        {/* Context sidebar */}
        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-400/10 text-brand-300">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">Your coach knows</p>
                <p className="text-[11px] text-slate-500">Context used for every answer</p>
              </div>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              {[
                { icon: Target, label: 'Goal', value: profile.goal.replace(/_/g, ' ') },
                { icon: Flame, label: 'Calorie target', value: `${targets.target_calories} kcal` },
                { icon: CheckCircle2, label: 'Protein target', value: `${targets.protein_g} g` },
                { icon: Dumbbell, label: 'Today’s session', value: `${todayDay?.title ?? 'Recovery'} · ${todayDay?.estimated_minutes ?? 20} min` },
                { icon: TrendingUp, label: 'Weight trend', value: analytics.weight.sufficient && analytics.weight.trendKgPerWeek !== null ? `${analytics.weight.trendKgPerWeek > 0 ? '+' : ''}${analytics.weight.trendKgPerWeek.toFixed(1)} kg/week` : 'Need 3+ weigh-ins' },
                { icon: ListChecks, label: 'Habits today', value: `${data.habits.filter((habit) => data.habitLogs.some((log) => log.habit_id === habit.id && log.date === todayISO())).length} of ${data.habits.length} done` },
                { icon: HeartPulse, label: 'Recovery', value: latestRecovery ? `${latestRecovery.score}/100 · ${latestRecovery.status}` : 'No check-in yet' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-start gap-2.5">
                    <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                    <div className="flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">{item.label}</p>
                      <p className="mt-0.5 font-medium text-slate-300 first-letter:uppercase">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300">
                  {voiceEnabled ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
                </span>
                <div>
                  <p className="text-sm font-bold text-white">Voice replies</p>
                  <p className="text-[11px] text-slate-500">Browser speech in this demo</p>
                </div>
              </div>
              <Toggle checked={voiceEnabled} onChange={handleVoiceToggle} ariaLabel="Read answers aloud" />
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              {isSpeechSynthesisSupported()
                ? 'Answers can be read aloud using your browser’s speech engine. Telugu and Hindi voices depend on what is installed on your device.'
                : 'This browser does not expose speech synthesis. Answers stay as text.'}
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300">
                <Info className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">How this demo works</p>
                <p className="text-[11px] text-slate-500">No hidden API calls</p>
              </div>
            </div>
            <ul className="mt-3.5 space-y-2.5 text-[11px] leading-relaxed text-slate-400">
              <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />The coach matches your question to an intent and fills a response template with your profile, plan and progress.</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />It is clearly labelled “Demo coach” and never pretends to be a live model.</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />Day 2 replaces this with Sarvam 105B, Saaras v4 and Bulbul v4 Flash through the backend.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
