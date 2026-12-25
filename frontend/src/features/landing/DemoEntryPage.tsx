import React, { useState } from 'react';
import { ArrowRight, Loader2, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { api } from '../../services/api';
import { InvoiceIndexLogo } from '../../components/common/InvoiceIndexLogo';
import { BrandText } from '../../components/common/BrandText';
interface DemoEntryPageProps {
  onBack: () => void;
}
export const DemoEntryPage: React.FC<DemoEntryPageProps> = ({ onBack }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Demo credentials (demo / demo in the email, or name "demo") always open the
  // local dashboard session, regardless of password rules or API availability.
  const isDemoAccount =
    ['demo', 'demo@demo.com'].includes(email.trim().toLowerCase()) ||
    (mode === 'signup' && name.trim().toLowerCase() === 'demo');
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Always try the local demo session first so demo/demo works even when
      // the API is unreachable or unconfigured.
      if (api.startLocalDemo(email, name)) {
        window.location.assign('/dashboard');
        return;
      }
      if (!api.isConfigured()) {
        throw new Error('The deployed API is not configured. Deploy the Amplify backend or set VITE_API_BASE_URL, then redeploy.');
      }
      const trimmedEmail = email.trim().toLowerCase();
      if (mode === 'signup') {
        try {
          await api.register(name.trim(), trimmedEmail, password);
        } catch (registrationError) {
          if (!String(registrationError).includes('already exists')) throw registrationError;
          await api.login(trimmedEmail, password);
        }
        sessionStorage.setItem('invoiceindex_demo_name', name.trim());
      } else {
        await api.login(trimmedEmail, password);
        const storedName = sessionStorage.getItem('invoiceindex_demo_name');
        sessionStorage.setItem('invoiceindex_demo_name', storedName || trimmedEmail.split('@')[0]);
      }
      window.location.assign('/dashboard');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-xl p-7 sm:p-9">
        <button onClick={onBack} className="text-xs font-semibold text-slate-500 hover:text-[#080F24]">← Back to website</button>
        <div className="mt-6 flex items-center gap-3">
          <InvoiceIndexLogo className="w-10 h-10" />
          <div>
            <h1 className="text-xl font-extrabold text-[#080F24]">
              {mode === 'signin' ? (
                <span className="flex items-center gap-1.5"><span>Sign in to</span><BrandText size="xsmall" /></span>
              ) : 'Create your workspace'}
            </h1>
            <p className="text-xs text-slate-500">
              {mode === 'signin' ? 'Access your invoice intelligence console' : 'A private workspace connected to AWS'}
            </p>
          </div>
        </div>
        <div className="mt-6 flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button
            onClick={() => { setMode('signin'); setError(''); }}
            className={`flex-1 py-2 rounded-lg transition-colors ${mode === 'signin' ? 'bg-white text-[#080F24] shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Sign in
          </button>
          <button
            onClick={() => { setMode('signup'); setError(''); }}
            className={`flex-1 py-2 rounded-lg transition-colors ${mode === 'signup' ? 'bg-white text-[#080F24] shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Create account
          </button>
        </div>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} className="w-full px-3 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30" />
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Work email</label>
            <input type="text" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-3 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!isDemoAccount}
              minLength={isDemoAccount ? undefined : 8}
              placeholder={isDemoAccount ? 'Any password works for the demo' : 'At least 8 characters'}
              className="w-full px-3 py-3 pr-10 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#155EEF]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            </div>
          </div>
          {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{error}</div>}
          <button disabled={loading} type="submit" className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            {loading ? 'Working...' : mode === 'signin' ? 'Sign in' : 'Create account and enter'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
        {mode === 'signin' && (
          <p className="mt-4 text-[11px] text-slate-400 text-center">
            Local preview demo: enter <strong>demo</strong> (or demo@demo.com) as the email with any password to open the offline dashboard.
          </p>
        )}
        <p className="mt-2 text-[11px] text-slate-400 text-center">Accounts created here also work from the landing page demo form.</p>
      </div>
    </div>
  );
};
