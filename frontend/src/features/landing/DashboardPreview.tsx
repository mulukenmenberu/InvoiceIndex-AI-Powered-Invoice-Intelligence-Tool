import React, { useState } from 'react';
import { 
  FileText, 
  Search, 
  UploadCloud, 
  Settings, 
  CheckCircle2, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { InvoiceIndexLogo } from '../../components/common/InvoiceIndexLogo';
import { BrandText } from '../../components/common/BrandText';

interface DashboardPreviewProps {
  onNavigateDashboard: () => void;
}

export const DashboardPreview: React.FC<DashboardPreviewProps> = ({ onNavigateDashboard }) => {
  const [activeTab, setActiveTab] = useState<'invoices' | 'search'>('invoices');

  return (
    <section className="py-24 relative bg-white overflow-hidden">
      {/* Transition layer: bleeds the hero lavender into white over ~120px at the very top */}
      <div
        className="absolute inset-x-0 top-0 h-32 pointer-events-none"
        style={{
          background:
            'linear-gradient(to bottom, rgba(199,210,254,0.28) 0%, rgba(224,231,255,0.12) 45%, rgba(255,255,255,0) 100%)',
        }}
        aria-hidden="true"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-slate-800" />
            <span>Product Experience</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#080F24] tracking-tight">
            Designed for Financial Clarity
          </h2>
          <p className="mt-3 text-[#52617A] text-sm sm:text-base">
            An intuitive dashboard built for rapid search, bulk invoice management, and instant drill-downs.
          </p>
        </div>

        {/* Dashboard Shell Frame — ambient glow sits behind, not inside the frame */}
        <div className="relative max-w-5xl mx-auto">
          {/* Very soft ambient lavender pulse behind the frame only */}
          <div
            className="absolute -inset-6 rounded-[3rem] pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(199,210,254,0.22) 0%, rgba(255,255,255,0) 70%)',
            }}
            aria-hidden="true"
          />

        <div className="rounded-3xl border border-slate-200 bg-slate-900 shadow-2xl p-2 sm:p-4 overflow-hidden relative z-10">
          
          {/* Window Control Bar */}
          <div className="flex items-center justify-between px-3 py-2 text-slate-400 text-xs border-b border-slate-800 mb-3">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-slate-700 inline-block"></span>
              <span className="w-3 h-3 rounded-full bg-slate-700 inline-block"></span>
              <span className="w-3 h-3 rounded-full bg-slate-700 inline-block"></span>
              <span className="ml-3 font-mono text-[11px] text-slate-400">app.invoiceindex.io/dashboard</span>
            </div>
            <button
              onClick={onNavigateDashboard}
              className="text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
            >
              <span>Open Full App</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* Internal Dashboard Mock UI */}
          <div className="bg-slate-50 rounded-2xl overflow-hidden border border-slate-200/80 flex flex-col md:flex-row min-h-[480px]">
            
            {/* Sidebar Mock */}
            <div className="w-full md:w-56 bg-white border-r border-slate-200 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 px-2 mb-6">
                  <InvoiceIndexLogo className="w-7 h-7" size={28} />
                  <BrandText size="small" />
                </div>

                <div className="space-y-1">
                  <button 
                    onClick={() => setActiveTab('invoices')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      activeTab === 'invoices' ? 'bg-slate-900 text-white shadow-sm' : 'text-[#52617A] hover:bg-slate-50'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Invoices</span>
                  </button>

                  <button 
                    onClick={() => setActiveTab('search')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      activeTab === 'search' ? 'bg-slate-900 text-white shadow-sm' : 'text-[#52617A] hover:bg-slate-50'
                    }`}
                  >
                    <Search className="w-4 h-4" />
                    <span>Content Search</span>
                  </button>

                  <button 
                    onClick={onNavigateDashboard}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#52617A] hover:bg-slate-50"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>Upload Invoice</span>
                  </button>

                  <button 
                    onClick={onNavigateDashboard}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#52617A] hover:bg-slate-50"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </button>
                </div>
              </div>

              {/* Sidebar bottom plan status */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px]">
                <p className="font-bold text-slate-800">Workspace: Pro</p>
                <p className="text-slate-400 mt-0.5">85% quota used this month</p>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 p-5 sm:p-6 bg-slate-50 overflow-y-auto">
              
              {/* Stats Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase">Processed Invoices</span>
                  <div className="text-lg font-black text-[#080F24] mt-0.5 font-mono">1,482</div>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase">Indexed Amount</span>
                  <div className="text-lg font-black text-[#080F24] mt-0.5 font-mono">$384,290</div>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase">Search Speed</span>
                  <div className="text-lg font-black text-[#080F24] mt-0.5 font-mono">42ms</div>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase">AI Accuracy</span>
                  <div className="text-lg font-black text-[#080F24] mt-0.5 font-mono">99.8%</div>
                </div>
              </div>

              {/* Tab: Invoices List View */}
              {activeTab === 'invoices' ? (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Recent Invoice Documents</span>
                    <button 
                      onClick={onNavigateDashboard}
                      className="text-[11px] font-semibold text-slate-700 hover:text-[#080F24]"
                    >
                      View All
                    </button>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Vendor</th>
                        <th className="p-3">Invoice #</th>
                        <th className="p-3">Date</th>
                        <th className="p-3 text-right">Amount</th>
                        <th className="p-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        { vendor: 'Amazon Web Services', num: 'INV-2024-8842', date: '2024-08-15', amount: '$1,842.50', status: 'Extracted' },
                        { vendor: 'Dell Technologies', num: 'INV-990231', date: '2024-07-22', amount: '$8,450.00', status: 'Extracted' },
                        { vendor: 'Datadog Observability', num: 'DD-55102', date: '2024-07-31', amount: '$620.00', status: 'Extracted' },
                        { vendor: 'Google Cloud EMEA', num: 'GCP-009941', date: '2024-06-30', amount: '$3,120.40', status: 'Extracted' },
                      ].map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50/60">
                          <td className="p-3 font-semibold text-slate-800">{row.vendor}</td>
                          <td className="p-3 font-mono text-slate-500">{row.num}</td>
                          <td className="p-3 text-slate-500">{row.date}</td>
                          <td className="p-3 text-right font-mono font-bold text-[#080F24]">{row.amount}</td>
                          <td className="p-3 text-center">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                /* Tab: Content Search View */
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 mb-4">
                    <Search className="w-4 h-4 text-slate-500" />
                    <span className="text-xs text-slate-700 font-medium">Query: "Workstations with 64GB RAM"</span>
                  </div>
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#080F24]">Found in Dell Technologies (INV-990231)</span>
                      <span className="font-mono font-bold text-slate-800">$7,200.00</span>
                    </div>
                    <p className="text-[11px] text-[#52617A] mt-1">
                      Line item matched: <strong className="text-[#080F24]">Dell Precision 5680 Workstation i9 64GB</strong> (Qty: 2)
                    </p>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>{/* end dashboard frame */}
        </div>{/* end glow wrapper */}

      </div>
    </section>
  );
};
