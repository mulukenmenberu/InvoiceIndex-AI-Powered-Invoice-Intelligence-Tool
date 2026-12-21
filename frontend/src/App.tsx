import { useEffect, useState } from 'react';
import { LandingPage } from './features/landing/LandingPage';
import { DashboardLayout } from './features/dashboard/DashboardLayout';
import { DemoEntryPage } from './features/landing/DemoEntryPage';
import { hasValidSession } from './services/api';
import { UseCasesView } from './features/dashboard/UseCasesView';
import { InvoiceIndexLogo } from './components/common/InvoiceIndexLogo';
import { BrandText } from './components/common/BrandText';
import { Footer } from './components/layout/Footer';
import { SubmissionEvidenceView } from './features/landing/SubmissionEvidenceView';

export function App() {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    if (window.location.pathname === '/submission-evidence') {
      document.title = 'InvoiceIndex Submission Evidence | AWS Amplify';
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', 'Public InvoiceIndex submission evidence including AWS architecture, repository, deployment, Agent Toolkit proof, and cost controls.');
    }

    if (window.location.pathname === '/use-cases') {
      window.history.replaceState({}, '', '/invoiceindex-invoice-intelligency-tool-use-cases');
    }

    if (window.location.pathname === '/invoiceindex-invoice-intelligency-tool-use-cases') {
      document.title = 'Invoice Processing Use Cases | InvoiceIndex';
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', 'Explore InvoiceIndex use cases for small businesses, accounting, tax reporting, low-connectivity regions, procurement, and invoice document management.');
      let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.href = `${window.location.origin}/invoiceindex-invoice-intelligency-tool-use-cases`;

      let structured = document.querySelector('script[type="application/ld+json"]#invoiceindex-use-cases') as HTMLScriptElement | null;
      if (!structured) {
        structured = document.createElement('script');
        structured.type = 'application/ld+json';
        structured.id = 'invoiceindex-use-cases';
        document.head.appendChild(structured);
      }
      structured.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: 'InvoiceIndex Invoice Processing Use Cases',
        description: 'Real-world use cases for invoice digitization, search, tax reporting, procurement, and document recovery.',
        about: ['invoice management', 'invoice search', 'tax reporting', 'small business accounting', 'document management'],
        publisher: { '@type': 'Organization', name: 'InvoiceIndex' },
      });
    } else {
      document.title = 'InvoiceIndex — AI-Powered Invoice Intelligence & Content-Based Search';
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', 'InvoiceIndex is an AI-powered invoice intelligence platform built on AWS Amplify and Amazon Bedrock. Upload invoices, extract fields, and search every detail.');
      document.querySelector('script[type="application/ld+json"]#invoiceindex-use-cases')?.remove();
    }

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
  const isPublicUseCases = path === '/invoiceindex-invoice-intelligency-tool-use-cases';
  const isSubmissionEvidence = path === '/submission-evidence';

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
      {isSubmissionEvidence ? (
        <div className="min-h-screen bg-slate-50">
          <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
              <button onClick={() => navigate('/')} className="flex items-center gap-2.5"><InvoiceIndexLogo className="w-8 h-8" /><BrandText size="small" /></button>
              <button onClick={() => navigate('/')} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">Back to Landing</button>
            </div>
          </header>
          <main className="px-4 sm:px-6 py-8 sm:py-12"><SubmissionEvidenceView /></main>
          <Footer />
        </div>
      ) : isPublicUseCases ? (
        <div className="min-h-screen bg-slate-50">
          <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
              <button onClick={() => navigate('/')} className="flex items-center gap-2.5">
                <InvoiceIndexLogo className="w-8 h-8" />
                <BrandText size="small" />
              </button>
              <div className="flex items-center gap-2">
                <button onClick={() => navigate('/')} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">Back to Landing</button>
                <button onClick={() => navigate('/login')} className="rounded-xl bg-[#080F24] px-4 py-2 text-xs font-bold text-white hover:bg-[#155EEF]">Open InvoiceIndex</button>
              </div>
            </div>
          </header>
          <main className="px-4 sm:px-6 py-8 sm:py-12"><UseCasesView /></main>
          <Footer />
        </div>
      ) : isAuthPage ? (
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
