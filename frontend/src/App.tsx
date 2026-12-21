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

  // Only redirect to dashboard when the user explicitly hits a login/demo page
  // while already authenticated. The landing page (/) is always accessible —
  // the navbar button there changes to "Dashboard" when a session exists.
  useEffect(() => {
    if (sessionValid && isAuthPage) {
      navigate('/dashboard');
    }
  }, [sessionValid, isAuthPage]);

  return (
    <div className="min-h-screen text-slate-900 bg-white selection:bg-brand-200 selection:text-brand-900">
      {isAuthPage ? (
        <DemoEntryPage onBack={() => navigate('/')} />
      ) : requiresSession ? (
        sessionValid ? (
          <DashboardLayout
            onBackToLanding={() => navigate('/')}
            onNavigateTab={(tab) => navigate(tab === 'overview' ? '/dashboard' : `/dashboard/${tab}`)}
          />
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
