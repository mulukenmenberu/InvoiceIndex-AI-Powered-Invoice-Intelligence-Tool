import { useEffect, useState } from 'react';
import { LandingPage } from './features/landing/LandingPage';
import { DashboardLayout } from './features/dashboard/DashboardLayout';
import { DemoEntryPage } from './features/landing/DemoEntryPage';

export function App() {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const syncPath = () => setPath(window.location.pathname);
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  const navigate = (nextPath: string) => {
    if (nextPath === '/') localStorage.removeItem('invoiceindex_access_token');
    window.history.pushState({}, '', nextPath);
    setPath(nextPath);
    window.scrollTo(0, 0);
  };

  const requiresSession = path === '/dashboard' || path.startsWith('/dashboard/');

  return (
    <div className="min-h-screen text-slate-900 bg-white selection:bg-brand-200 selection:text-brand-900">
      {path === '/login' || path === '/demo' ? (
        <DemoEntryPage onBack={() => navigate('/')} />
      ) : requiresSession ? (
        localStorage.getItem('invoiceindex_access_token') ? (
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
