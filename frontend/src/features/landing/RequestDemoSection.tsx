import React, { useState } from 'react';
import { Send, CheckCircle2, Sparkles, Building, Mail, User, Lock, Loader2, Eye, EyeOff } from 'lucide-react';
import { api } from '../../services/api';
export const RequestDemoSection: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    password: '',
    volume: '500-2,000',
    notes: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  // Demo credentials always open the local dashboard session, even when the
  // deployed API is unreachable or unconfigured.
  const isDemoAccount = ['demo', 'demo@demo.com'].includes(formData.email.trim().toLowerCase()) || formData.name.trim().toLowerCase() === 'demo';
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.name) return;
    setError('');
    if (api.startLocalDemo(formData.email, formData.name)) {
      sessionStorage.setItem('invoiceindex_demo_company', formData.company.trim() || 'Personal Workspace');
      window.location.assign('/dashboard');
      return;
    }
    // Without a deployed API (local development), keep the pure lead-capture behavior.
    if (!api.isConfigured()) {
      setSubmitted(true);
      return;
    }
    setLoading(true);
    try {
      const trimmedEmail = formData.email.trim().toLowerCase();
      try {
        await api.register(formData.name.trim(), trimmedEmail, formData.password);
      } catch (registrationError) {
        if (!String(registrationError).includes('already exists')) throw registrationError;
        await api.login(trimmedEmail, formData.password);
      }
      sessionStorage.setItem('invoiceindex_demo_name', formData.name.trim());
      sessionStorage.setItem('invoiceindex_demo_company', formData.company.trim() || 'Personal Workspace');
      window.location.assign('/dashboard');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to create the demo workspace');
    } finally {
      setLoading(false);
    }
  };
  return (
    <section id="demo" className="py-24 relative bg-white border-t border-slate-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="glass-card rounded-3xl p-6 sm:p-12 shadow-xl border border-slate-200/90 relative overflow-hidden">
          {submitted ? (
            <div className="text-center py-12 animate-in fade-in zoom-in-95">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-800 flex items-center justify-center mx-auto mb-4 border border-slate-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-bold text-[#080F24]">Demo Request Received!</h3>
              <p className="mt-2 text-sm text-[#52617A] max-w-md mx-auto">
                Thank you for your interest in InvoiceIndex, <strong>{formData.name}</strong>. Our solutions team will reach out to <strong>{formData.email}</strong> within 24 hours.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-6 text-xs font-semibold text-slate-700 hover:text-[#080F24] underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <div>
              {/* Header */}
              <div className="text-center max-w-xl mx-auto mb-10">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-slate-800" />
                  <span>Enterprise Pilot</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#080F24] tracking-tight">
                  Request a Personalized Demo
                </h2>
                <p className="mt-2 text-[#52617A] text-xs sm:text-sm">
                  Set a password to create your live workspace now. Your account is saved and you can sign in again anytime from the login page.
                </p>
              </div>
              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4 max-w-xl mx-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Alex Morgan"
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-[#080F24] focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Work or Personal Email *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="alex@company.com"
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-[#080F24] focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Password *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required={!isDemoAccount}
                        minLength={isDemoAccount ? undefined : 8}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder={isDemoAccount ? 'Any password works for the demo' : 'At least 8 characters'}
                        className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-[#080F24] focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white"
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
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Monthly Invoice Volume
                    </label>
                    <select
                      value={formData.volume}
                      onChange={(e) => setFormData({ ...formData, volume: e.target.value })}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-[#080F24] focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white"
                    >
                      <option value="< 500">&lt; 500 invoices / month</option>
                      <option value="500-2,000">500 - 2,000 invoices / month</option>
                      <option value="2,000-10,000">2,000 - 10,000 invoices / month</option>
                      <option value="10,000+">10,000+ enterprise volume</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Company Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Building className="w-4 h-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      placeholder="Acme Financial"
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-[#080F24] focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Specific Use Case / Questions
                  </label>
                  <div className="relative">
                    <textarea
                      rows={3}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Tell us about your document formats or specific ERP integrations..."
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-[#080F24] focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white resize-none"
                    />
                  </div>
                </div>
                {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{error}</div>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-slate-900 text-white font-semibold text-xs sm:text-sm shadow-md hover:bg-slate-800 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{loading ? 'Creating your workspace...' : 'Create Demo Workspace'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
