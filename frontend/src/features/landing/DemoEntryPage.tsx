import React, { useState } from 'react';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { InvoiceIndexLogo } from '../../components/common/InvoiceIndexLogo';

interface DemoEntryPageProps {
  onBack: () => void;
}

export const DemoEntryPage: React.FC<DemoEntryPageProps> = ({ onBack }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (api.startLocalDemo(name, email)) {
        sessionStorage.setItem('invoiceindex_demo_name', name.trim());
        sessionStorage.setItem('invoiceindex_demo_company', 'Demo Company');
        window.location.assign('/dashboard');
        return;
      }

      if (!api.isConfigured()) {
        throw new Error('The deployed API is not configured. Set VITE_API_BASE_URL and redeploy Amplify Hosting.');
      }

      const demoPassword = sessionStorage.getItem('invoiceindex_demo_password') || `Demo-${crypto.randomUUID()}-A9`;
      sessionStorage.setItem('invoiceindex_demo_password', demoPassword);
      const demoEmail = email.trim().toLowerCase();
      try {
        await api.register(name.trim(), demoEmail, demoPassword);
      } catch (registrationError) {
        if (!String(registrationError).includes('already exists')) throw registrationError;
        await api.login(demoEmail, demoPassword);
      }

      sessionStorage.setItem('invoiceindex_demo_name', name.trim());
      sessionStorage.setItem('invoiceindex_demo_company', email.trim().toLowerCase() === 'demo@demo.com' ? 'Demo Company' : (company.trim() || 'Personal Workspace'));
      window.location.assign('/dashboard');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to start the demo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-xl p-7 sm:p-9">
        <button onClick={onBack} className="text-xs font-semibold text-slate-500 hover:text-slate-900">← Back to website</button>
        <div className="mt-6 flex items-center gap-3">
          <InvoiceIndexLogo className="w-10 h-10" />
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Start a live demo</h1>
            <p className="text-xs text-slate-500">A private workspace connected to AWS</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} className="w-full px-3 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Company name</label>
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Demo Company" className="w-full px-3 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Work email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-3 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30" />
          </div>
          {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{error}</div>}
          <button disabled={loading} type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            {loading ? 'Creating workspace...' : 'Enter live dashboard'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <p className="mt-4 text-[11px] text-slate-400 text-center">This creates a real API-authenticated workspace. Demo uploads use the live AWS S3 and Bedrock pipeline.</p>
      </div>
    </div>
  );
};
