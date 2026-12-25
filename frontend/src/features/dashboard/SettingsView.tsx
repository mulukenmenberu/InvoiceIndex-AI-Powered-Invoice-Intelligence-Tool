import React, { useState } from 'react';
import { Cpu, Sliders, Building2, KeyRound, Eye, EyeOff, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';
import { config } from '../../lib/config';

export const SettingsView: React.FC = () => {
  const demoCompany = sessionStorage.getItem('invoiceindex_demo_company') || 'Personal Workspace';
  const demoName = sessionStorage.getItem('invoiceindex_demo_name') || 'Demo User';
  const demoEmail = sessionStorage.getItem('invoiceindex_demo_email') || '—';
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError('New password must be different from the current password.');
      return;
    }

    setPasswordLoading(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setPasswordMessage('Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'Unable to change password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Workspace Settings</h2>
        <p className="text-xs text-slate-500">Configure AI model parameters and storage policies</p>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <Building2 className="w-5 h-5 text-brand-600" />
          <h3 className="text-sm font-bold text-slate-900">Workspace Identity</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div><label className="block text-slate-500 font-semibold mb-1">Workspace</label><input readOnly value={demoCompany} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700" /></div>
          <div><label className="block text-slate-500 font-semibold mb-1">Account Name</label><input readOnly value={demoName} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700" /></div>
          <div className="sm:col-span-2"><label className="block text-slate-500 font-semibold mb-1">Account Email</label><input readOnly value={demoEmail} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700" /></div>
        </div>
      </div>

      <form onSubmit={changePassword} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#155EEF] border border-[#D6E4FF] flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Password & Security</h3>
            <p className="text-xs text-slate-500 mt-1">Update your account password securely.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="sm:col-span-2">
            <label className="block text-slate-600 font-semibold mb-1.5">Current password</label>
            <div className="relative">
              <input type={showCurrent ? 'text' : 'password'} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required autoComplete="current-password" className="w-full p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#2563EB]" />
              <button type="button" onClick={() => setShowCurrent((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#155EEF]" aria-label={showCurrent ? 'Hide current password' : 'Show current password'}>
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-slate-600 font-semibold mb-1.5">New password</label>
            <div className="relative">
              <input type={showNew ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} autoComplete="new-password" className="w-full p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#2563EB]" />
              <button type="button" onClick={() => setShowNew((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#155EEF]" aria-label={showNew ? 'Hide new password' : 'Show new password'}>
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-slate-400">Minimum 8 characters.</p>
          </div>
          <div>
            <label className="block text-slate-600 font-semibold mb-1.5">Confirm new password</label>
            <div className="relative">
              <input type={showConfirm ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={8} autoComplete="new-password" className="w-full p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#2563EB]" />
              <button type="button" onClick={() => setShowConfirm((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#155EEF]" aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}>
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {passwordError && <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5"><AlertCircle className="w-4 h-4 shrink-0" />{passwordError}</div>}
        {passwordMessage && <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5"><CheckCircle2 className="w-4 h-4 shrink-0" />{passwordMessage}</div>}

        <div className="flex justify-end">
          <button type="submit" disabled={passwordLoading} className="px-5 py-2.5 rounded-xl bg-[#080F24] text-white text-xs font-bold shadow-sm hover:bg-[#155EEF] disabled:opacity-60 transition-colors flex items-center gap-2">
            {passwordLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {passwordLoading ? 'Updating...' : 'Change password'}
          </button>
        </div>
      </form>

      {/* Model & AI Settings Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <Cpu className="w-5 h-5 text-brand-600" />
          <h3 className="text-sm font-bold text-slate-900">Amazon Bedrock Intelligence Engine</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Bedrock Foundation Model</label>
            <div className="relative">
              <input
                type="text"
                readOnly
                value="us.amazon.nova-lite-v1:0"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700 cursor-not-allowed"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                read-only
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">You don't have permission to change the model at this time.</p>
          </div>
          <div>
            <label className="block text-slate-500 font-semibold mb-1">AWS Region Target</label>
            <input
              type="text"
              readOnly
              value="us-east-1"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700 cursor-not-allowed"
            />
          </div>
        </div>
      </div>

      {/* Environment Config Info Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <Sliders className="w-5 h-5 text-brand-600" />
          <h3 className="text-sm font-bold text-slate-900">Application Configuration</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Environment</label>
            <span className="font-mono px-3 py-1 bg-brand-50 text-brand-700 rounded-lg inline-block">
              {config.appEnv}
            </span>
          </div>
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Backend API Base URL</label>
            <span className="font-mono text-slate-700 block mt-1">
              {config.apiBaseUrl}
            </span>
          </div>
        </div>
      </div>

    </div>
  );
};
