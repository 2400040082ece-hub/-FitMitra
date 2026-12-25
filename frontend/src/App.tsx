import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { RedirectIfAuthed, RequireAuth, RequireOnboarded } from './components/RouteGuards';
import { AskFitMitra } from './pages/AskFitMitra';
import { Dashboard } from './pages/Dashboard';
import { HabitTracker } from './pages/HabitTracker';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { NotFound } from './pages/NotFound';
import { NutritionPlanner } from './pages/NutritionPlanner';
import { Onboarding } from './pages/Onboarding';
import { Profile } from './pages/Profile';
import { Progress } from './pages/Progress';
import { Recovery } from './pages/Recovery';
import { Register } from './pages/Register';
import { WorkoutPlanner } from './pages/WorkoutPlanner';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/login"
          element={
            <RedirectIfAuthed>
              <Login />
            </RedirectIfAuthed>
          }
        />
        <Route
          path="/register"
          element={
            <RedirectIfAuthed>
              <Register />
            </RedirectIfAuthed>
          }
        />
        <Route element={<RequireAuth />}>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route element={<RequireOnboarded />}>
            <Route element={<AppShell />}>
              <Route path="/app" element={<Dashboard />} />
              <Route path="/app/ask" element={<AskFitMitra />} />
              <Route path="/app/workouts" element={<WorkoutPlanner />} />
              <Route path="/app/nutrition" element={<NutritionPlanner />} />
              <Route path="/app/habits" element={<HabitTracker />} />
              <Route path="/app/progress" element={<Progress />} />
              <Route path="/app/recovery" element={<Recovery />} />
              <Route path="/app/profile" element={<Profile />} />
            </Route>
          </Route>
        </Route>

        <Route path="/dashboard" element={<Navigate to="/app" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
