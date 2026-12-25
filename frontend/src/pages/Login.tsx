import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Play, Sparkles } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { Button, Input } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { sleep } from '../lib/utils';

interface LocationState {
  from?: string;
}

export function Login() {
  const { login, loginDemo, demoEmail, demoPassword, isOnboarded } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    await sleep(350);
    const result = login(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not sign in. Please try again.');
      return;
    }
    toast('Welcome back!', 'success');
    navigate(from && from !== '/login' ? from : isOnboarded ? '/app' : '/onboarding', { replace: true });
  };

  const handleDemo = () => {
    loginDemo();
    toast('Demo account loaded with realistic data.', 'success');
    navigate('/app', { replace: true });
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up your plan, your habits and your progress."
      footer={
        <>
          New to FitMitra?{' '}
          <Link to="/register" className="font-semibold text-brand-300 hover:text-brand-200">
            Create an account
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
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            leading={<Mail className="h-4 w-4" aria-hidden="true" />}
            required
          />
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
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
            required
          />
          <Button type="submit" size="lg" fullWidth loading={submitting} rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
            Sign in
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-white/[0.08]" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">or</span>
          <span className="h-px flex-1 bg-white/[0.08]" />
        </div>

        <Button type="button" variant="secondary" size="lg" fullWidth onClick={handleDemo} leftIcon={<Play className="h-4 w-4" aria-hidden="true" />}>
          Explore the demo account
        </Button>
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] px-3.5 py-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <p className="text-[11px] leading-relaxed text-amber-100/70">
            Demo login: <span className="font-mono text-amber-200">{demoEmail}</span> · <span className="font-mono text-amber-200">{demoPassword}</span>. Loaded with 21 days of sample data.
          </p>
        </div>
      </div>
      <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-600">
        Frontend prototype only. Accounts and data stay in this browser; Day 2 adds secure backend authentication.
      </p>
    </AuthLayout>
  );
}
