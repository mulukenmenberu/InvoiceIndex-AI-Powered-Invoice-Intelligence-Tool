import React from 'react';
import { Landmark, FileSpreadsheet, ShieldAlert, Receipt, Building2 } from 'lucide-react';

export const UseCases: React.FC = () => {
  const cases = [
    {
      icon: Receipt,
      title: 'Accounts Payable Automation',
      description: 'Stop typing invoice data manually into ERPs. Extract vendor IDs, due dates, line items, and totals in seconds with automated duplicate detection.',
      stat: '90% faster',
      statLabel: 'processing speed',
    },
    {
      icon: ShieldAlert,
      title: 'Audit & Compliance Readiness',
      description: 'Find any historical invoice from 3 years ago instantly by typing line item serial numbers, warranty terms, or subcontractor names.',
      stat: '100%',
      statLabel: 'searchable audit trail',
    },
    {
      icon: FileSpreadsheet,
      title: 'Spend & Procurement Analytics',
      description: 'Compare item-level prices across different vendors and quarters. Detect pricing changes on identical cloud instances or office supplies.',
      stat: '15-20%',
      statLabel: 'average cost visibility',
    },
    {
      icon: Landmark,
      title: 'Cross-Border VAT & Tax Reconciliation',
      description: 'Extract multi-rate VATs, MwSt, and reverse charges effortlessly, ensuring compliance across international business entities.',
      stat: '0 errors',
      statLabel: 'manual tax typos',
    },
  ];

  return (
    <section id="use-cases" className="py-24 relative bg-white border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-3">
            <Building2 className="w-3.5 h-3.5 text-slate-800" />
            <span>Enterprise Impact</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#080F24] tracking-tight">
            Built for Every Financial Workflow
          </h2>
          <p className="mt-3 text-[#52617A] text-sm sm:text-base">
            From fast-growing startups to multinational enterprises managing thousands of monthly invoices.
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cases.map((c, i) => {
            const Icon = c.icon;
            return (
              <div 
                key={i} 
                className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-800 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="text-right">
                      <span className="text-base font-extrabold text-[#080F24] block font-mono">{c.stat}</span>
                      <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{c.statLabel}</span>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-[#080F24] mb-2">
                    {c.title}
                  </h3>

                  <p className="text-sm text-[#52617A] leading-relaxed">
                    {c.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
