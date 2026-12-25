import React, { useEffect, useState } from 'react';
import { Sparkles, ArrowRight, Menu, X, LayoutDashboard } from 'lucide-react';
import { InvoiceIndexLogo } from '../common/InvoiceIndexLogo';
import { BrandText } from '../common/BrandText';
import { hasValidSession } from '../../services/api';

interface NavbarProps {
  onOpenDemo?: () => void;
  onNavigateDashboard?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenDemo, onNavigateDashboard }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const sessionActive = hasValidSession();

  useEffect(() => {
    if (window.location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    const sectionIds = ['features', 'how-it-works', 'use-cases', 'pricing', 'demo'];
    const updateActiveSection = () => {
      const marker = window.scrollY + 180;
      let current = '';
      for (const id of sectionIds) {
        const element = document.getElementById(id);
        if (element && element.offsetTop <= marker) current = id;
      }
      setActiveSection(current);
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('popstate', updateActiveSection);
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('popstate', updateActiveSection);
    };
  }, []);

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Use Cases', href: '/invoiceindex-invoice-intelligency-tool-use-cases' },
    // { label: 'Search Preview', href: '#preview' },
    { label: 'Pricing', href: '#pricing' },
    ...(!sessionActive ? [{ label: 'Demo', href: '#demo' }] : []),
  ];

  return (
    <header className="fixed top-4 left-0 right-0 z-50 px-4 sm:px-6">
      <nav className="max-w-5xl mx-auto glass-pill rounded-full px-5 py-2 flex items-center justify-between transition-all duration-300">
        {/* Brand Logo */}
        <a
          href="/"
          onClick={(event) => {
            event.preventDefault();
            window.history.pushState({}, '', '/');
            window.dispatchEvent(new PopStateEvent('popstate'));
            window.scrollTo(0, 0);
          }}
          className="flex items-center gap-2.5 group"
        >
          <InvoiceIndexLogo className="w-8 h-8" />
          <BrandText size="small" className="group-hover:opacity-80 transition-opacity" />
        </a>

        {/* Desktop Nav Links */}
        <div className="hidden md:flex items-center gap-7">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={link.href === '/invoiceindex-invoice-intelligency-tool-use-cases' ? (event) => {
                event.preventDefault();
                window.history.pushState({}, '', '/invoiceindex-invoice-intelligency-tool-use-cases');
                window.dispatchEvent(new PopStateEvent('popstate'));
                window.scrollTo(0, 0);
              } : link.href.startsWith('#') && window.location.pathname !== '/' ? (event) => {
                event.preventDefault();
                const sectionId = link.href.slice(1);
                window.history.pushState({}, '', `/#${sectionId}`);
                window.dispatchEvent(new PopStateEvent('popstate'));
                window.requestAnimationFrame(() => {
                  window.setTimeout(() => {
                    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 180);
                });
              } : undefined}
              className={`relative text-xs font-semibold transition-colors duration-150 ${
                (link.href === '/invoiceindex-invoice-intelligency-tool-use-cases' && typeof window !== 'undefined' && window.location.pathname === '/invoiceindex-invoice-intelligency-tool-use-cases') ||
                (link.href.startsWith('#') && activeSection === link.href.slice(1))
                  ? 'text-[#155EEF]' : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {link.label}
              {(
                (link.href === '/invoiceindex-invoice-intelligency-tool-use-cases' && typeof window !== 'undefined' && window.location.pathname === '/invoiceindex-invoice-intelligency-tool-use-cases') ||
                (link.href.startsWith('#') && activeSection === link.href.slice(1))
              ) && (
                <span className="absolute left-1/2 -bottom-2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-[#155EEF]" />
              )}
            </a>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="hidden md:flex items-center gap-2">
          {!sessionActive && (
            <button
              onClick={onOpenDemo}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 px-3.5 py-1.5 rounded-full transition-colors"
            >
              Request Demo
            </button>
          )}
          <button
            onClick={sessionActive ? onNavigateDashboard : onNavigateDashboard}
            className="group relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 hover:shadow transition-all duration-150 active:scale-95"
          >
            {sessionActive ? (
              <>
                <LayoutDashboard className="w-3 h-3 text-slate-300" />
                <span>Dashboard</span>
              </>
            ) : (
              <>
                <span>Login</span>
                <ArrowRight className="w-3 h-3 text-slate-300 group-hover:translate-x-0.5 group-hover:text-white transition-all" />
              </>
            )}
          </button>
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-3 max-w-sm mx-auto rounded-2xl p-5 shadow-xl animate-in fade-in slide-in-from-top-2"
          style={{
            background: 'rgba(238, 240, 251, 0.72)',
            backdropFilter: 'blur(28px) saturate(1.4)',
            WebkitBackdropFilter: 'blur(28px) saturate(1.4)',
            border: '1px solid rgba(199, 210, 254, 0.50)',
            boxShadow: '0 8px 32px -6px rgba(99,102,241,0.12), 0 1px 3px -1px rgba(15,23,42,0.07), inset 0 1px 0 rgba(255,255,255,0.65)',
          }}
        >
          <div className="flex flex-col gap-3">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-slate-700 hover:text-slate-950 py-2 px-3 rounded-lg hover:bg-slate-100/70 transition-colors"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              {!sessionActive && (
                <button
                  onClick={() => { setMobileMenuOpen(false); onOpenDemo?.(); }}
                  className="w-full py-2 text-sm font-medium text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Request Demo
                </button>
              )}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (sessionActive) window.location.assign('/dashboard');
                  else onNavigateDashboard?.();
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold shadow-sm hover:bg-slate-800 flex items-center justify-center gap-1.5 transition-colors"
              >
                {sessionActive ? (
                  <><LayoutDashboard className="w-4 h-4" /><span>Dashboard</span></>
                ) : (
                  <><span>Login</span><Sparkles className="w-4 h-4 text-brand-300" /></>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
