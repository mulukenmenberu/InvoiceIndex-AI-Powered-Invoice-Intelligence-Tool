
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Play,
  Zap,
  Search,
  BarChart3,
  ShieldCheck,
  Cloud,
  Scale,
  UploadCloud,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { NAV_ITEMS } from '../dashboard/navItems';

interface HeroSectionProps {
  onOpenDemo: () => void;
  onNavigateDashboard: () => void;
}

import { BrandText } from '../../components/common/BrandText';

const TRUST_AVATARS = ['Test', 'Test'];

const PREVIEW_PATHS = [
  '/dashboard',
  '/dashboard/invoices',
  '/dashboard/invoices',
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  onOpenDemo,
  onNavigateDashboard,
}) => {
  const [previewStage, setPreviewStage] = useState(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setPreviewStage((stage) => (stage + 1) % PREVIEW_PATHS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, []);

  const previewTab = 'overview';

  return (
    <section className="relative min-h-screen flex flex-col overflow-hidden bg-[#eef0fb]">

      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/hero-bg.png')" }}
        aria-hidden="true"
      />

      {/* <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/bg.svg')" }}
        aria-hidden="true"
      /> */}

      {/* Soft overlay */}
      <div
        className="absolute inset-0 bg-white/30"
        aria-hidden="true"
      />

      {/* Main two-column layout */}
      <div className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-8 pt-32 pb-16 flex flex-col lg:flex-row items-center gap-12 lg:gap-8">

        {/* LEFT COLUMN */}
        <div className="flex-1 max-w-xl">

          {/* Breadcrumb pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 border border-[#D6E4FF] text-xs font-semibold text-slate-700 shadow-sm mb-7">
            <Zap className="w-3.5 h-3.5 text-[#155EEF]" />
            <span className="text-[#155EEF]">
              AI Invoice Intelligence
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500 font-normal">
              Content-Based Search
            </span>
          </div>

          {/* Premium geometric headline */}
          <h1
            className="
              text-4xl
              sm:text-5xl
              lg:text-[3.4rem]
              font-extrabold
              text-[#080F24]
              leading-[1.08]
              tracking-[-0.065em]
            "
            style={{
              fontFamily: "'Sora', sans-serif",
            }}
          >
            Take Full Control
            <br />
            of Your{' '}

            {/* Gradient highlighted word */}
            <span className="relative inline-block whitespace-nowrap">

              <span className="bg-gradient-to-r from-[#2563EB] via-[#2563EB] to-[#2563EB] bg-clip-text text-transparent">
                Invoices
              </span>

              {/* Custom curved underline */}
              <svg
                className="absolute -bottom-2 left-0 w-full h-3 overflow-visible"
                viewBox="0 0 300 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M3 9 C85 2, 205 1, 297 7"
                  stroke="url(#invoiceUnderline)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                <defs>
                  <linearGradient
                    id="invoiceUnderline"
                    x1="0"
                    y1="0"
                    x2="300"
                    y2="0"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#155EEF" />
                    <stop offset="0.5" stopColor="#2563EB" />
                    <stop offset="1" stopColor="#155EEF" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
          </h1>

          {/* Sub-headline */}
          <p className="mt-6 text-base sm:text-lg text-[#52617A] leading-relaxed max-w-md">
            Turning Invoice Documents into Searchable Workplace Knowledge. <br></br><hr></hr> Extract, search, and analyze your financial documents
            with the power of AI  instantly and accurately.
          </p>

          {/* Feature pills */}
          <div className="mt-7 flex flex-wrap gap-5">

            <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Zap className="w-4 h-4 text-[#155EEF]" />
              Extract<br />
              <span className="font-normal text-slate-500">
                Line Items
              </span>
            </span>

            <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Search className="w-4 h-4 text-[#155EEF]" />
              Search<br />
              <span className="font-normal text-slate-500">
                Every Word
              </span>
            </span>

            <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <BarChart3 className="w-4 h-4 text-[#155EEF]" />
              Get Insights<br />
              <span className="font-normal text-slate-500">
                with Ease
              </span>
            </span>

          </div>

          {/* CTA buttons */}
          <div className="mt-9 flex items-center gap-4 flex-wrap">

            <button
              onClick={onNavigateDashboard}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#080F24] text-white text-sm font-bold shadow-md shadow-[#155EEF]/10 hover:bg-[#155EEF] active:scale-95 transition-all"
            >
              Start for Free
              <ArrowRight className="w-4 h-4 text-[#60A5FA]" />
            </button>

            <button
              onClick={onOpenDemo}
              className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/70 border border-[#D6E4FF] text-[#080F24] text-sm font-semibold hover:bg-[#EFF6FF] hover:border-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 transition-colors"
            >
              <span className="flex items-center justify-center w-7 h-7 rounded-full border-2 border-[#2563EB]">
                <Play className="w-3 h-3 fill-[#155EEF] text-[#155EEF]" />
              </span>
              Watch Demo
            </button>

          </div>

          {/* Social proof */}
          <div className="mt-8 flex items-center gap-3">

            <div className="flex -space-x-2">
              {TRUST_AVATARS.map((initials) => (
                <div
                  key={initials}
                  className="w-8 h-8 rounded-full bg-[#DBEAFE] border-2 border-white text-[#1D4ED8] text-[10px] font-bold flex items-center justify-center"
                >
                  {initials}
                </div>
              ))}
            </div>

            <span className="text-xs text-slate-500 font-medium">
              Trusted by finance teams worldwide
            </span>

          </div>
        </div>

        {/* RIGHT COLUMN – Dashboard preview */}
        <div className="flex-1 w-full max-w-xl lg:max-w-2xl">

          <div className="relative">

            {/* Screen bezel */}
            <div className="bg-[#1e1e1e] rounded-t-2xl pt-3 pb-0 px-3 shadow-2xl">

              {/* Browser controls + URL */}
              <div className="flex items-center gap-2 mb-2 px-1">

                <span className="w-3 h-3 rounded-full bg-[#ff5f57] border border-[#e0443e] shadow-sm" />
                <span className="w-3 h-3 rounded-full bg-[#febc2e] border border-[#d89e24] shadow-sm" />
                <span className="w-3 h-3 rounded-full bg-[#28c840] border border-[#1aab29] shadow-sm" />

                <div className="flex-1 ml-3 bg-[#2c2c2c] rounded-md px-3 py-1 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span className="text-[10px] text-slate-400 font-mono truncate">
                    app.invoiceindex.ai/dashboard
                  </span>
                </div>

              </div>

              {/* Dashboard */}
              <div className="bg-white rounded-t-lg overflow-hidden">

                {/* App top bar */}
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 bg-slate-50">

                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-md bg-[#155EEF] flex items-center justify-center">
                      <BarChart3 className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-xs font-bold text-[#080F24]">
                      <BrandText size="small" />
                    </span>
                  </div>

                  <div className="w-6 h-6 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-bold flex items-center justify-center">
                    MM
                  </div>

                </div>

                {/* Sidebar + content */}
                <div className="flex">

                  {/* Mini sidebar */}
                  <div className="hidden sm:flex flex-col gap-0.5 px-2 py-3 bg-white border-r border-slate-100 w-32 shrink-0">

                    {NAV_ITEMS.map(({ tab, label, icon: Icon }) => (
                      <div
                        key={tab}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] font-semibold cursor-default
                          ${tab === previewTab
                            ? 'bg-[#EFF6FF] text-[#1D4ED8] transition-colors duration-500'

                            : 'text-slate-500'
                          }`}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span className="truncate">{label}</span>
                      </div>
                    ))}

                  </div>

                  {/* Main panel */}
                  <div className="relative flex-1 p-4 min-w-0 overflow-hidden">

                    <div className="flex items-start justify-between mb-3">

                      <div>
                        <h3 className="text-xs font-extrabold text-[#080F24]">
                          Invoice Intelligence Dashboard
                        </h3>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Find, analyze and understand your invoices at a glance.
                        </p>
                      </div>

                      <div className="flex items-center gap-1 text-[9px] text-slate-500 border border-slate-200 rounded-lg px-2 py-1 shrink-0">
                        Last 30 days ▾
                      </div>

                    </div>

                    {/* Stat cards */}
                    <div className="grid grid-cols-3 gap-2 mb-3">

                      <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                        <div className="text-[9px] font-semibold text-slate-400 mb-0.5">
                          Invoices Processed
                        </div>
                        <div className="text-base font-extrabold text-[#080F24]">
                          1,248
                        </div>
                      </div>

                      <div className="bg-emerald-50 rounded-lg p-2.5 border border-emerald-100">
                        <div className="text-[9px] font-semibold text-emerald-600 mb-0.5">
                          Total Amount
                        </div>
                        <div className="text-base font-extrabold text-[#080F24]">
                          $482,750
                        </div>
                      </div>

                      <div className="bg-[#EFF6FF] rounded-lg p-2.5 border border-[#D6E4FF]">
                        <div className="text-[9px] font-semibold text-[#155EEF] mb-0.5">
                          Accuracy
                        </div>
                        <div className="text-base font-extrabold text-[#080F24]">
                          98.7%
                        </div>
                      </div>

                    </div>

                    {/* Search bar */}
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 mb-3">

                      <Search className="w-3 h-3 text-slate-400 shrink-0" />

                      <span className="text-[10px] text-slate-400 flex-1 truncate">
                        Search across all invoices… (e.g. "AWS subscription" or "tax amount")
                      </span>

                      <span className="px-2 py-0.5 rounded-md bg-[#155EEF] text-white text-[9px] font-bold shrink-0">
                        Search
                      </span>

                    </div>

                    {/* Recent invoices */}
                    <div>

                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-bold text-[#080F24]">
                          Recent Invoices
                        </span>
                        <span className="text-[9px] text-[#155EEF] font-semibold cursor-default">
                          View all →
                        </span>
                      </div>

                      <div className="rounded-lg border border-slate-100 overflow-hidden">

                        <table className="w-full text-[9px]">

                          <thead>
                            <tr className="bg-slate-50 text-slate-400 font-semibold">
                              <th className="text-left px-2.5 py-1.5">Invoice #</th>
                              <th className="text-left px-2.5 py-1.5">Vendor</th>
                              <th className="text-right px-2.5 py-1.5">Amount</th>
                              <th className="text-right px-2.5 py-1.5 hidden sm:table-cell">Date</th>
                              <th className="text-right px-2.5 py-1.5">Status</th>
                            </tr>
                          </thead>

                          <tbody>
                            {[
                              {
                                id: 'INV-2026-1048',
                                vendor: 'Amazon Web Services',
                                amount: '$12,500.00',
                                date: 'Dec 14, 2026',
                              },
                              {
                                id: 'INV-2026-1047',
                                vendor: 'Microsoft Corporation',
                                amount: '$8,750.00',
                                date: 'Dec 13, 2026',
                              },
                              {
                                id: 'INV-2026-1046',
                                vendor: 'Google Cloud',
                                amount: '$7,200.00',
                                date: 'Dec 12, 2026',
                              },
                            ].map((row) => (
                              <tr
                                key={row.id}
                                className="border-t border-slate-50 hover:bg-slate-50/60"
                              >
                                <td className="px-2.5 py-1.5 font-mono font-semibold text-slate-700">
                                  {row.id}
                                </td>

                                <td className="px-2.5 py-1.5 text-[#52617A] truncate max-w-[80px]">
                                  {row.vendor}
                                </td>

                                <td className="px-2.5 py-1.5 text-right font-bold text-[#080F24]">
                                  {row.amount}
                                </td>

                                <td className="px-2.5 py-1.5 text-right text-slate-500 hidden sm:table-cell">
                                  {row.date}
                                </td>

                                <td className="px-2.5 py-1.5 text-right">
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-100">
                                    <span className="w-1 h-1 rounded-full bg-emerald-500" />
                                    Processed
                                  </span>
                                </td>

                              </tr>
                            ))}
                          </tbody>

                        </table>

                      </div>
                    </div>

                    {previewStage === 1 && (
                      <div className="preview-stage-enter absolute right-3 top-10 w-[220px] rounded-xl border border-slate-200 bg-white/95 p-2.5 shadow-[0_16px_40px_-18px_rgba(21,94,239,0.45)] backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5"><div className="w-6 h-6 rounded-lg bg-[#EFF6FF] text-[#155EEF] border border-[#D6E4FF] flex items-center justify-center"><UploadCloud className="w-3 h-3" /></div><p className="text-[9px] font-bold text-[#080F24]">Invoice uploaded</p></div>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-white p-2">
                          <div className="h-1.5 w-16 rounded bg-[#080F24]" />
                          <div className="mt-2 flex justify-between"><div className="space-y-1"><div className="h-1 w-12 rounded bg-slate-200" /><div className="h-1 w-16 rounded bg-slate-100" /></div><div className="h-5 w-8 rounded bg-[#EFF6FF] border border-[#D6E4FF]" /></div>
                          <div className="mt-2 grid grid-cols-3 gap-1"><div className="h-1 rounded bg-slate-200" /><div className="h-1 rounded bg-slate-200" /><div className="h-1 rounded bg-slate-200" /></div>
                          <div className="mt-2 space-y-1"><div className="h-1.5 w-full rounded bg-slate-100" /><div className="h-1.5 w-[88%] rounded bg-slate-100" /><div className="h-1.5 w-[72%] rounded bg-slate-100" /></div>
                        </div>
                        <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="preview-progress h-full rounded-full bg-[#155EEF]" /></div>
                      </div>
                    )}

                    {previewStage === 2 && (
                      <div className="preview-stage-enter absolute right-3 top-8 w-[250px] rounded-xl border border-[#D6E4FF] bg-white/95 p-2.5 shadow-[0_16px_40px_-18px_rgba(21,94,239,0.45)] backdrop-blur-xl">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 text-[#155EEF] animate-spin" /><p className="text-[9px] font-bold text-[#080F24]">Scanning &amp; extracting</p></div>
                          <span className="text-[8px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-1.5 py-0.5">AI</span>
                        </div>
                        <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white p-2 preview-invoice">
                          <div className="preview-invoice-scanline absolute left-0 right-0 z-10 h-[2px] bg-[#155EEF] shadow-[0_0_8px_rgba(21,94,239,0.7)]" />
                          <div className="flex items-start justify-between">
                            <div><div className="h-1.5 w-14 rounded bg-[#080F24]" /><div className="mt-1 h-1 w-9 rounded bg-slate-200" /></div>
                            <div className="text-right"><div className="h-1 w-8 rounded bg-slate-300 ml-auto" /><div className="mt-1 h-1 w-12 rounded bg-slate-100 ml-auto" /></div>
                          </div>
                          <div className="mt-2 grid grid-cols-2 gap-1.5">
                            <div className="preview-extracted rounded border border-[#93C5FD] bg-[#EFF6FF] px-1.5 py-1"><span className="block text-[7px] text-slate-400">Vendor</span><span className="block text-[8px] font-bold text-[#080F24]">Amazon AWS</span></div>
                            <div className="preview-extracted rounded border border-[#93C5FD] bg-[#EFF6FF] px-1.5 py-1"><span className="block text-[7px] text-slate-400">Invoice</span><span className="block text-[8px] font-bold text-[#080F24]">#1048</span></div>
                          </div>
                          <div className="mt-2 space-y-1">
                            <div className="grid grid-cols-[1fr_28px_38px] gap-1 text-[7px]"><span className="text-slate-400">EC2 Compute</span><span className="text-slate-400 text-right">2</span><span className="preview-extracted rounded bg-[#EFF6FF] text-[#080F24] text-right px-1">$8,500</span></div>
                            <div className="grid grid-cols-[1fr_28px_38px] gap-1 text-[7px]"><span className="text-slate-400">S3 Storage</span><span className="text-slate-400 text-right">1</span><span className="preview-extracted rounded bg-[#EFF6FF] text-[#080F24] text-right px-1">$2,000</span></div>
                            <div className="grid grid-cols-[1fr_28px_38px] gap-1 text-[7px]"><span className="text-slate-400">VAT 20%</span><span className="text-slate-400 text-right">—</span><span className="preview-extracted rounded bg-[#EFF6FF] text-[#080F24] text-right px-1">$2,100</span></div>
                          </div>
                          <div className="mt-2 flex justify-end"><span className="preview-extracted rounded border border-[#93C5FD] bg-[#EFF6FF] px-2 py-1 text-[8px] font-bold text-[#080F24]">Total $12,600</span></div>
                        </div>
                      </div>
                    )}


                    <div className="absolute left-1/2 -bottom-1 -translate-x-1/2 flex items-center gap-1">
                      {PREVIEW_PATHS.map((_, index) => <span key={index} className={`h-1 rounded-full transition-all duration-500 ${previewStage === index ? 'w-4 bg-[#155EEF]' : 'w-1 bg-slate-300'}`} />)}
                    </div>

                  </div>
                </div>

              </div>
            </div>

            {/* MacBook hinge / chin */}
            <div className="bg-[#2a2a2a] h-3 rounded-b-sm shadow-lg" />

            {/* MacBook base notch */}
            <div className="mx-auto w-24 h-2 bg-[#1a1a1a] rounded-b-xl shadow-md" />

          </div>
        </div>

      </div>

      {/* Bottom trust bar */}
      <div className="relative z-10 border-t border-slate-200/60 bg-white/60 backdrop-blur-sm">

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 grid grid-cols-2 sm:grid-cols-4 gap-4">

          {[
            {
              icon: ShieldCheck,
              title: 'Secure & Reliable',
              sub: 'Your data stays yours',
            },
            {
              icon: Cloud,
              title: 'Serverless Architecture',
              sub: 'Built on AWS',
            },
            {
              icon: Zap,
              title: 'Real-Time Insights',
              sub: 'Make faster decisions',
            },
            {
              icon: Scale,
              title: 'Built for Scale',
              sub: 'From small teams to enterprises',
            },
          ].map(({ icon: Icon, title, sub }) => (
            <div key={title} className="flex items-center gap-3">

              <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#D6E4FF] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-[#155EEF]" />
              </div>

              <div>
                <div className="text-xs font-bold text-[#080F24]">
                  {title}
                </div>
                <div className="text-[10px] text-slate-500">
                  {sub}
                </div>
              </div>

            </div>
          ))}

        </div>
      </div>

    </section>
  );
};
