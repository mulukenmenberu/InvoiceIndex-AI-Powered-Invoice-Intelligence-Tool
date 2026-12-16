import React, { useState } from 'react';
import { 
  ArrowRight, 
  CheckCircle2, 
  MousePointer2, 
  Mail, 
  Sparkles 
} from 'lucide-react';
import { RainEffect } from '../../components/common/RainEffect';

interface HeroSectionProps {
  onOpenDemo: () => void;
  onNavigateDashboard: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onOpenDemo, onNavigateDashboard }) => {
  const [email, setEmail] = useState('');
  const [waitlistSuccess, setWaitlistSuccess] = useState(false);

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setWaitlistSuccess(true);
    setTimeout(() => {
      setWaitlistSuccess(false);
      setEmail('');
    }, 4000);
  };

  return (
    <section className="relative pt-32 pb-24 md:pt-40 md:pb-36 overflow-hidden bg-stripe-mesh">
      {/* Background ambient lighting with smooth continuous float animation */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[550px] bg-gradient-to-tr from-indigo-200/25 via-slate-200/20 to-purple-100/15 blur-3xl rounded-full pointer-events-none -z-10 animate-orb-slow" />
      <div className="absolute top-16 left-8 w-80 h-80 bg-indigo-100/25 blur-3xl rounded-full pointer-events-none -z-10 animate-orb-reverse" />
      <div className="absolute top-24 right-8 w-80 h-80 bg-purple-100/25 blur-3xl rounded-full pointer-events-none -z-10 animate-orb-slow" />

      {/* Subtle floating ambient particle markers */}
      <div className="absolute top-48 left-[15%] w-1.5 h-1.5 bg-slate-400 rounded-full blur-[0.5px] opacity-40 animate-pulse" />
      <div className="absolute top-36 right-[18%] w-1.5 h-1.5 bg-indigo-400 rounded-full blur-[0.5px] opacity-40 animate-pulse" style={{ animationDuration: '4s' }} />
      <div className="absolute top-72 right-[12%] w-1.5 h-1.5 bg-slate-300 rounded-full blur-[0.5px] opacity-40" />

      {/* Atmospheric digital light rain effect */}
      <RainEffect dropCount={75} speedMultiplier={1.15} angleDeg={14} color="indigo" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 text-center">
        
        {/* Top Badges: Crisp, monochromatic fintech pill */}
        <div className="inline-flex items-center gap-2 mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 border border-slate-200/90 shadow-sm text-xs font-semibold text-slate-800">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
            <span>AI Invoice Intelligence</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500 font-normal">Content-Based Search</span>
            <ArrowRight className="w-3 h-3 text-slate-400 ml-0.5" />
          </div>

          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900 text-white text-[11px] font-medium shadow-sm">
            <Sparkles className="w-3 h-3 text-indigo-300" />
            <span>v0.1</span>
          </div>
        </div>

        {/* Hero Title: Crisp, balanced typography with creative cash-register monospaced highlight */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight max-w-3xl mx-auto leading-[1.18]">
          Take Full Control of Your Invoices <br />
          <span className="hero-fill-reveal font-receipt text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-indigo-700 px-3.5 py-1 rounded-2xl border border-indigo-200/80 inline-block mt-2 shadow-sm">
            <span className="hero-fill-content">Search &amp; Audit Like a Pro</span>
          </span>
        </h1>

        {/* Subtitle */}
        <p className="mt-4 text-sm sm:text-base md:text-lg text-slate-600 max-w-xl mx-auto leading-relaxed">
          Instantly extract line items, verify taxes, and query every word inside your financial documents with AI precision.
        </p>

        {/* Floating Waitlist / Quick Access input bar */}
        <div className="mt-8 max-w-md mx-auto relative z-20">
          <form 
            onSubmit={handleWaitlistSubmit}
            className="glass-card rounded-2xl p-1.5 flex items-center gap-2 border border-slate-200/90 shadow-lg shadow-slate-900/5 hover:border-slate-300 transition-all"
          >
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 ml-1">
              <Mail className="w-4 h-4" />
            </div>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Write your E-mail address"
              required
              className="flex-1 bg-transparent border-none text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none px-2"
            />

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 transition-colors shadow-sm shrink-0 active:scale-95"
            >
              {waitlistSuccess ? 'Joined!' : 'Join Waitlist'}
            </button>
          </form>

          {/* Mouse cursor pointer pointing at the button */}
          <div className="hidden sm:inline-flex absolute -bottom-6 right-2 items-center gap-1 bg-slate-900 text-white text-[10px] font-semibold py-0.5 px-2 rounded-full shadow-md animate-float-slow">
            <MousePointer2 className="w-2.5 h-2.5 -rotate-45 fill-white" />
            <span>Instant Access</span>
          </div>
        </div>

        {/* Quick action buttons */}
        <div className="mt-7 flex items-center justify-center gap-3">
          <button
            onClick={onNavigateDashboard}
            className="px-5 py-2.5 rounded-full bg-slate-900 text-white font-semibold text-xs shadow-md shadow-slate-900/10 hover:bg-slate-800 transition-all flex items-center gap-1.5"
          >
            <span>Explore Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onOpenDemo}
            className="px-5 py-2.5 rounded-full bg-white text-slate-700 border border-slate-200/90 text-xs font-semibold hover:bg-slate-50 hover:text-slate-900 transition-all shadow-sm"
          >
            Request a Demo
          </button>
        </div>

        {/* ============================================================== */}
        {/* RECTANGULAR INTELLIGENCE CONSOLE - APPLE / MAC OS WINDOW FRAME */}
        {/* ============================================================== */}
        <div className="relative mt-16 max-w-5xl mx-auto">
          
          {/* Subtle Backlight glow */}
          <div className="absolute inset-x-12 -top-6 h-64 bg-gradient-to-r from-indigo-200/40 via-purple-200/30 to-blue-200/40 blur-3xl rounded-3xl -z-10" />

          {/* Clean Modern Apple macOS Window Container */}
          <div className="relative rounded-3xl glass-card border border-white/95 shadow-2xl overflow-hidden bg-gradient-to-b from-white/95 via-white/90 to-slate-50/60">
            
            {/* macOS Window Title Bar */}
            <div className="px-3 sm:px-5 py-2.5 sm:py-3.5 bg-slate-100/80 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              {/* Apple Mac Traffic Light Window Buttons */}
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-full bg-[#ff5f57] border border-[#e0443e] inline-block shadow-sm"></span>
                <span className="w-3 h-3 rounded-full bg-[#febc2e] border border-[#d89e24] inline-block shadow-sm"></span>
                <span className="w-3 h-3 rounded-full bg-[#28c840] border border-[#1aab29] inline-block shadow-sm"></span>
                <span className="ml-1 sm:ml-3 font-mono text-[10px] sm:text-[11px] text-slate-500 font-medium flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-400 shrink-0">⌘</span>
                  <span className="truncate">InvoiceIndex — Universal Document Ingestion</span>
                </span>
              </div>

              {/* Status pill tags */}
              <div className="flex items-center gap-2 pl-4 sm:pl-0 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] sm:text-[11px] font-semibold whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Bedrock Vision 38ms</span>
                </span>
                <span className="hidden sm:inline-flex text-[11px] font-medium text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200 whitespace-nowrap">
                  PDF &amp; Images
                </span>
              </div>
            </div>

            {/* Window Content Body */}
            <div className="p-5 sm:p-7">
              {/* Section Sub-header */}
              <div className="flex flex-wrap items-center justify-between pb-5 border-b border-slate-200/70 gap-3">
                <div className="text-left">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Universal Document Ingestion
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Native digital PDFs, mobile camera captures, and scanned receipts auto-deskewed and indexed
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 bg-slate-50 px-3 py-1 rounded-xl border border-slate-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>Optical OCR Active</span>
                </div>
              </div>

              {/* 3-Column Deck */}
              <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                
                {/* Column 1 (Left 3 cols): Clean Minimalist Accepted Formats */}
                <div className="lg:col-span-3 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm text-left flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block mb-1">Accepted Formats</span>
                    <p className="text-[11px] text-slate-400 mb-3.5">Zero template pre-configuration</p>

                    <div className="space-y-2">
                      {/* Format 1: Vector PDF */}
                      <div className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100/70 transition-colors border border-slate-100">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-800 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-rose-50 text-rose-600 font-bold text-[9px] flex items-center justify-center font-mono border border-rose-200/60">PDF</span>
                            Digital PDF
                          </span>
                          <span className="text-[9px] font-medium text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">Native</span>
                        </div>
                      </div>

                      {/* Format 2: Scanned Photos */}
                      <div className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100/70 transition-colors border border-slate-100">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-800 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-indigo-50 text-indigo-600 font-bold text-[9px] flex items-center justify-center font-mono border border-indigo-200/60">IMG</span>
                            JPG / PNG Photos
                          </span>
                          <span className="text-[9px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/60">Deskewed</span>
                        </div>
                      </div>

                      {/* Format 3: Mobile & Thermal Receipts */}
                      <div className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100/70 transition-colors border border-slate-100">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-800 flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-amber-50 text-amber-700 font-bold text-[9px] flex items-center justify-center font-mono border border-amber-200/60">CAM</span>
                            Mobile &amp; Thermal
                          </span>
                          <span className="text-[9px] font-medium text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">Filtered</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clean Drop Zone */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="border border-dashed border-slate-300 rounded-xl p-3 text-center bg-slate-50/70 hover:bg-slate-50 transition-colors cursor-pointer">
                      <span className="text-[11px] font-bold text-slate-700 block">Drag &amp; Drop File</span>
                      <span className="text-[10px] text-slate-400">PDF, PNG, JPG up to 25MB</span>
                    </div>
                  </div>
                </div>

                {/* Column 2 (Center 6 cols): Realistic Scanned Invoice with Depth Blur & OCR Bounding Boxes */}
                <div className="lg:col-span-6 bg-slate-100/70 rounded-2xl p-4 border border-slate-200/90 shadow-inner flex flex-col justify-between relative overflow-hidden">
                  
                  {/* Header tag */}
                  <div className="flex items-center justify-between mb-2 z-10">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                      <span className="text-[11px] font-bold text-slate-700">Live OCR &amp; Vision Scanner</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 bg-white/80 px-2 py-0.5 rounded-full border border-slate-200">
                      Scanned_Photo_Invoice.jpg
                    </span>
                  </div>

                  {/* Realistic Scanned Cash Register Paper Invoice on Desk */}
                  <div className="relative my-auto mx-auto w-full max-w-sm sm:max-w-md receipt-paper rounded-xl p-4 sm:p-5 shadow-2xl border border-slate-300 transform sm:-rotate-[1deg] hover:rotate-0 transition-transform duration-300 font-receipt">
                    
                    {/* Active Laser Scan Line */}
                    <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_12px_#6366f1] z-30 pointer-events-none animate-scanner" />

                    {/* Faint scanned texture overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white via-slate-50/20 to-slate-100/40 pointer-events-none rounded-xl" />

                    {/* Cash Register / Thermal Receipt Header Strip */}
                    <div className="text-center pb-2.5 mb-2.5 border-b border-dashed border-slate-300">
                      <div className="text-[10px] font-bold tracking-widest text-slate-800 uppercase">
                        *** REGISTER TAX INVOICE ***
                      </div>
                      <div className="text-[8px] text-slate-400 tracking-wider">
                        POS-TERM: #04 · TXN: 8842-II · STORE #108
                      </div>
                    </div>

                    {/* Paper Header */}
                    <div className="flex items-start justify-between border-b border-slate-200 pb-2.5 mb-2.5 text-left">
                      <div>
                        {/* Bounding Box: Vendor Name -> InvoiceIndex PLC */}
                        <div className="relative inline-block border-2 border-emerald-500/80 bg-emerald-50/40 rounded px-1.5 py-0.5">
                          <span className="text-[11px] font-bold text-slate-900 block font-receipt">
                            InvoiceIndex PLC
                          </span>
                          <span className="absolute -top-3 left-1 text-[8px] font-bold text-emerald-800 bg-emerald-100 px-1 rounded uppercase tracking-wider font-sans">
                            Vendor (99.9%)
                          </span>
                        </div>
                        <p className="text-[9px] text-slate-400 mt-1 font-receipt">450 Mission St, San Francisco, CA</p>
                      </div>

                      <div className="text-right">
                        {/* Bounding Box: Invoice ID */}
                        <div className="relative inline-block border-2 border-indigo-500/80 bg-indigo-50/40 rounded px-1.5 py-0.5">
                          <span className="text-[10px] font-bold text-slate-900 block font-receipt">
                            #INV-2024-8842
                          </span>
                          <span className="absolute -top-3 right-1 text-[8px] font-bold text-indigo-800 bg-indigo-100 px-1 rounded uppercase tracking-wider font-sans">
                            Invoice ID
                          </span>
                        </div>
                        <p className="text-[9px] text-slate-400 mt-1 font-receipt">Date: Aug 15, 2024</p>
                      </div>
                    </div>

                    {/* Paper Body Table with Bounding Box on Line Items */}
                    <div className="space-y-1.5 text-left text-[10px] mb-2.5 font-receipt">
                      <div className="flex justify-between font-bold text-slate-400 border-b border-dashed border-slate-200 pb-1 text-[9px]">
                        <span>ITEM DESCRIPTION</span>
                        <span>QTY</span>
                        <span className="text-right">AMOUNT</span>
                      </div>

                      {/* Line 1 - Highlighted with AI Bounding Box */}
                      <div className="relative border border-indigo-400/60 bg-indigo-50/30 rounded px-1.5 py-1 flex items-center justify-between">
                        <span className="font-bold text-slate-800 text-[10px]">
                          Enterprise Compute Instances (c6i.4xlarge)
                        </span>
                        <span className="text-slate-500">×4</span>
                        <span className="font-bold text-slate-900">$940.00</span>
                        <span className="absolute -top-2.5 left-2 text-[8px] font-bold text-indigo-700 bg-indigo-100 px-1 rounded font-sans">
                          Line Item 1
                        </span>
                      </div>

                      {/* Line 2 */}
                      <div className="flex items-center justify-between px-1.5 py-1 text-slate-600">
                        <span>High-Performance SSD Volumes (io2 500GB)</span>
                        <span className="text-slate-400">×1</span>
                        <span className="font-bold text-slate-800">$534.00</span>
                      </div>

                      {/* Line 3 */}
                      <div className="flex items-center justify-between px-1.5 py-1 text-slate-600">
                        <span>CloudWatch Real-Time APM Ingestion</span>
                        <span className="text-slate-400">×1</span>
                        <span className="font-bold text-slate-800">$120.00</span>
                      </div>
                    </div>

                    {/* Paper Footer with Grand Total Bounding Box */}
                    <div className="pt-2 border-t border-dashed border-slate-300 flex items-center justify-between font-receipt">
                      <div className="text-[9px] text-slate-400 text-left">
                        <span>TAX ID: GB-928109</span>
                      </div>

                      {/* Bounding Box: Total */}
                      <div className="relative border-2 border-emerald-500/90 bg-emerald-50/50 rounded px-2 py-0.5 text-right">
                        <span className="text-[9px] text-slate-500 font-semibold mr-1 font-sans">TOTAL (+20% VAT):</span>
                        <span className="font-extrabold text-xs text-slate-950">$1,912.80</span>
                        <span className="absolute -top-2.5 right-1 text-[8px] font-bold text-emerald-800 bg-emerald-100 px-1 rounded font-sans">
                          Total Amount
                        </span>
                      </div>
                    </div>

                    {/* Barcode strip at the bottom of the printed receipt */}
                    <div className="mt-2.5 pt-2 border-t border-dashed border-slate-200 text-center">
                      <div className="flex items-center justify-center gap-0.5 opacity-60 h-4">
                        {[2,1,3,1,1,2,1,3,2,1,1,3,1,2,1,1,3,2,1,2,1,3,1].map((bar, bIdx) => (
                          <div 
                            key={bIdx} 
                            className="bg-slate-900 h-full rounded-2xs" 
                            style={{ width: `${bar * 1.4}px` }} 
                          />
                        ))}
                      </div>
                      <span className="text-[8px] text-slate-400 font-receipt tracking-widest mt-0.5 block">
                        *8842-INVOICEINDEX-PLC*
                      </span>
                    </div>

                    {/* Subtle Stamp Overlay */}
                    <div className="absolute bottom-10 left-6 -rotate-12 border-2 border-emerald-600/35 text-emerald-700/60 font-black text-[9px] px-2 py-0.5 rounded tracking-widest pointer-events-none uppercase font-receipt">
                      AI Verified &amp; Extracted
                    </div>
                  </div>

                  {/* Bottom status badge */}
                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-500 z-10 px-1">
                    <span>📸 300 DPI Mobile Capture · Auto-deskewed</span>
                    <span className="font-semibold text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Clean OCR Geometry
                    </span>
                  </div>
                </div>

                {/* Column 3 (Right 3 cols): Extracted Structured Result */}
                <div className="lg:col-span-3 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm text-left flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900">Extracted Key Values</span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        99.8% Conf.
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mb-3">Structured metadata indexed for search</p>

                    <div className="space-y-2 text-xs">
                      <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="text-[9px] font-bold text-slate-400 block uppercase font-sans">Vendor</span>
                        <span className="font-bold text-slate-800 text-xs font-receipt">InvoiceIndex PLC</span>
                      </div>

                      <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="text-[9px] font-bold text-slate-400 block uppercase font-sans">Invoice Number</span>
                        <span className="font-bold text-slate-800 text-xs font-receipt">INV-2024-8842</span>
                      </div>

                      <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                        <span className="text-[9px] font-bold text-slate-400 block uppercase font-sans">Subtotal + VAT</span>
                        <div className="flex justify-between font-bold text-slate-700 text-[11px] mt-0.5 font-receipt">
                          <span>Net: $1,594.00</span>
                          <span>VAT (20%): $318.80</span>
                        </div>
                      </div>

                      <div className="p-2.5 bg-slate-900 text-white rounded-xl shadow-sm">
                        <span className="text-[9px] font-bold text-slate-400 block uppercase font-sans">Total Indexed Amount</span>
                        <span className="font-extrabold text-base text-white block mt-0.5 font-receipt">$1,912.80</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
                    <span>3 Line Items Parsed</span>
                    <span className="font-bold text-slate-700">Searchable Instantly</span>
                  </div>
                </div>

              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
