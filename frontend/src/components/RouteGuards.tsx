import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function RequireAuth() {
  const { isAuthenticated } = useApp();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

export function RequireOnboarded() {
  const { isOnboarded } = useApp();
  if (!isOnboarded) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { isAuthenticated, isOnboarded } = useApp();
  if (isAuthenticated) return <Navigate to={isOnboarded ? '/app' : '/onboarding'} replace />;
  return <>{children}</>;
}
