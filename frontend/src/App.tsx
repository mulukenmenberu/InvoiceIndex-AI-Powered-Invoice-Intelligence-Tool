import { useEffect, useState } from 'react';
import { LandingPage } from './features/landing/LandingPage';
import { DashboardLayout } from './features/dashboard/DashboardLayout';
import { DemoEntryPage } from './features/landing/DemoEntryPage';
import { hasValidSession } from './services/api';
export function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const syncPath = () => setPath(window.location.pathname);
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);
  const navigate = (nextPath: string) => {
    window.history.pushState({}, '', nextPath);
    setPath(nextPath);
    window.scrollTo(0, 0);
  };
  const sessionValid = hasValidSession();
  const requiresSession = path === '/dashboard' || path.startsWith('/dashboard/');
  const isAuthPage = path === '/login' || path === '/demo';
  // A visitor with an unexpired session always lands on the dashboard instead of
  // being asked to sign in again, including when returning to the landing page.
  useEffect(() => {
    if (sessionValid && (path === '/' || isAuthPage)) {
      navigate('/dashboard');
    }
  });
  return (
    <div className="min-h-screen text-slate-900 bg-white selection:bg-brand-200 selection:text-brand-900">
      {isAuthPage ? (
        <DemoEntryPage onBack={() => navigate('/')} />
      ) : requiresSession ? (
        sessionValid ? (
          <DashboardLayout onBackToLanding={() => navigate('/')} />
        ) : (
          <DemoEntryPage onBack={() => navigate('/')} />
        )
      ) : (
        <LandingPage onNavigateDashboard={() => navigate('/login')} />
      )}
    </div>
  );
}
export default App;
