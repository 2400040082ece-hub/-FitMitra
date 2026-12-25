import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { Button, Input } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn, sleep } from '../lib/utils';

function passwordScore(password: string): { score: number; label: string; tone: string } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1;
  if (password.length >= 12 && /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 0) return { score, label: 'Too short', tone: 'bg-slate-600' };
  if (score === 1) return { score, label: 'Fair', tone: 'bg-amber-400' };
  if (score === 2) return { score, label: 'Good', tone: 'bg-brand-400' };
  return { score, label: 'Strong', tone: 'bg-brand-300' };
}

export function Register() {
  const { register, loginDemo } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const strength = useMemo(() => passwordScore(password), [password]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setSubmitting(true);
    await sleep(400);
    const result = register(name, email, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not create your account. Please try again.');
      return;
    }
    toast('Account created. Let’s build your plan.', 'success');
    navigate('/onboarding', { replace: true });
  };

  const handleDemo = () => {
    loginDemo();
    toast('Demo account loaded with realistic data.', 'success');
    navigate('/app', { replace: true });
  };

  return (
    <AuthLayout
      title="Create your FitMitra account"
      subtitle="Two minutes of onboarding, then a week of workouts and Indian meals built around you."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-300 hover:text-brand-200">
            Sign in
          </Link>
        </>
      }
    >
      <div className="card p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200" role="alert">
              {error}
            </div>
          )}
          <Input
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Ananya Rao"
            value={name}
            onChange={(event) => setName(event.target.value)}
            leading={<UserRound className="h-4 w-4" aria-hidden="true" />}
            required
          />
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            leading={<Mail className="h-4 w-4" aria-hidden="true" />}
            required
          />
          <div>
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              leading={<Lock className="h-4 w-4" aria-hidden="true" />}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="rounded-lg p-2 text-slate-500 transition hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              }
              hint="Use at least one letter and one number."
              required
            />
            {password && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex flex-1 gap-1" aria-hidden="true">
                  {[0, 1, 2].map((index) => (
                    <span key={index} className={cn('h-1 flex-1 rounded-full', index < strength.score ? strength.tone : 'bg-white/10')} />
                  ))}
                </div>
                <span className="w-14 text-right text-[11px] font-semibold text-slate-400">{strength.label}</span>
              </div>
            )}
          </div>
          <Input
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            leading={<Lock className="h-4 w-4" aria-hidden="true" />}
            required
          />
          <p className="text-[11px] leading-relaxed text-slate-500">
            By continuing you agree that FitMitra provides general fitness and nutrition guidance, not medical advice.
          </p>
          <Button type="submit" size="lg" fullWidth loading={submitting} rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
            Create my account
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-white/[0.08]" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">just looking?</span>
          <span className="h-px flex-1 bg-white/[0.08]" />
        </div>
        <Button type="button" variant="secondary" fullWidth onClick={handleDemo}>
          Open the demo account instead
        </Button>
      </div>
      <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-600">
        Frontend prototype only. New accounts and data stay in this browser; Day 2 adds the backend.
      </p>
    </AuthLayout>
  );
}
