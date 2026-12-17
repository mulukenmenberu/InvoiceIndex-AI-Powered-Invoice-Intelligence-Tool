import React from 'react';
import { Cpu, Sliders, Building2 } from 'lucide-react';
import { config } from '../../lib/config';

export const SettingsView: React.FC = () => {
  const demoCompany = sessionStorage.getItem('invoiceindex_demo_company') || 'Personal Workspace';
  const demoName = sessionStorage.getItem('invoiceindex_demo_name') || 'Demo User';
  const demoEmail = sessionStorage.getItem('invoiceindex_demo_email') || '—';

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

      {/* Model & AI Settings Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <Cpu className="w-5 h-5 text-brand-600" />
          <h3 className="text-sm font-bold text-slate-900">Amazon Bedrock Intelligence Engine</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Bedrock Foundation Model</label>
            <input 
              type="text" 
              readOnly 
              value="anthropic.claude-3-5-sonnet-20241022-v2:0" 
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700"
            />
          </div>
          <div>
            <label className="block text-slate-500 font-semibold mb-1">AWS Region Target</label>
            <input 
              type="text" 
              readOnly 
              value="us-east-1" 
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700"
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
