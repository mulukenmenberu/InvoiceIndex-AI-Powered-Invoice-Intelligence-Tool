import React, { useState } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import { SITE_GATE } from '../../config/siteGate';

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hasValidGateSession(): boolean {
  const until = Number(sessionStorage.getItem(SITE_GATE.storageKey));
  if (Number.isFinite(until) && until > Date.now()) return true;
  sessionStorage.removeItem(SITE_GATE.storageKey);
  return false;
}

export const SiteGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [unlocked, setUnlocked] = useState(() => !SITE_GATE.enabled || hasValidGateSession());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [denied, setDenied] = useState(false);
  const [checking, setChecking] = useState(false);

  if (unlocked) return <>{children}</>;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setChecking(true);
    const emailOk = email.trim().toLowerCase() === SITE_GATE.email.toLowerCase();
    const passwordOk = (await sha256Hex(password)) === SITE_GATE.passwordSha256;
    setChecking(false);
    if (emailOk && passwordOk) {
      sessionStorage.setItem(SITE_GATE.storageKey, String(Date.now() + SITE_GATE.sessionHours * 60 * 60 * 1000));
      setUnlocked(true);
    } else {
      setDenied(true);
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-xl p-7 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-slate-900">Restricted access</h1>
            <p className="text-xs text-slate-500">Enter your credentials to view this site.</p>
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setDenied(false); }}
            required
            autoFocus
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setDenied(false); }}
            required
            className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>
        {denied && (
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            You are not allowed to access this page.
          </div>
        )}
        <button
          type="submit"
          disabled={checking}
          className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-60"
        >
          {checking ? 'Checking...' : 'Continue'}
        </button>
      </form>
    </div>
  );
};
