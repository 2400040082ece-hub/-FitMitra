import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button } from '../components/UI';

export function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-12 text-center">
      <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-grid-fade bg-grid [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden="true" />
      <div className="relative">
        <Logo to="/" />
        <p className="mt-12 font-display text-[7rem] font-extrabold leading-none tracking-tighter text-white/[0.08] sm:text-[10rem]">404</p>
        <h1 className="-mt-8 text-balance text-3xl font-extrabold sm:text-4xl">This page took a rest day.</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">The link may be old, or the page may have moved. Your plan is still waiting on the dashboard.</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="block w-full sm:w-auto">
            <Button variant="secondary" className="w-full sm:w-auto" leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>Back to home</Button>
          </Link>
          <Link to="/app" className="block w-full sm:w-auto">
            <Button className="w-full sm:w-auto" leftIcon={<Home className="h-4 w-4" aria-hidden="true" />}>Open dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
