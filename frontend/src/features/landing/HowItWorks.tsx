import React from 'react';
import { UploadCloud, BrainCircuit, SearchCheck, Workflow } from 'lucide-react';

export const HowItWorks: React.FC = () => {
  const steps = [
    {
      step: '01',
      icon: UploadCloud,
      title: 'Upload Invoices Seamlessly',
      description: 'Drag and drop single invoices or batch uploads in PDF, PNG, or JPG formats. Encrypted instantly to private S3 storage.',
      badge: 'Multi-Format Support',
    },
    {
      step: '02',
      icon: BrainCircuit,
      title: 'AI Extracts Structured Intelligence',
      description: 'Amazon Bedrock multi-modal models analyze document layout, reading vendors, taxes, line items, and totals with 99.8% precision.',
      badge: 'Zero OCR Templates',
    },
    {
      step: '03',
      icon: SearchCheck,
      title: 'Audit Every Invoice and Finding',
      description: 'Ask natural questions or query specific parts, descriptions, or vendors. Get exact matching snippets and confidence metrics immediately.',
      badge: 'Instant Retrieval',
    },
  ];

  return (
    <section id="how-it-works" className="py-24 relative bg-subtle-stripes border-y border-slate-200/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-3">
            <Workflow className="w-3.5 h-3.5 text-slate-800" />
            <span>Simple 3-Step Flow</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#080F24] tracking-tight">
            How InvoiceIndex Works
          </h2>
          <p className="mt-3 text-[#52617A] text-sm sm:text-base">
            From raw, messy documents to queryable financial intelligence in under three seconds.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <div 
                key={index} 
                className="relative bg-white rounded-3xl p-8 border border-slate-200/90 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-2xl font-bold text-slate-400 font-mono">
                      {item.step}
                    </span>
                    <span className="text-[11px] font-semibold text-[#52617A] bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200/70">
                      {item.badge}
                    </span>
                  </div>

                  <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-5 shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>

                  <h3 className="text-base font-bold text-[#080F24] mb-2">
                    {item.title}
                  </h3>

                  <p className="text-sm text-[#52617A] leading-relaxed">
                    {item.description}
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
