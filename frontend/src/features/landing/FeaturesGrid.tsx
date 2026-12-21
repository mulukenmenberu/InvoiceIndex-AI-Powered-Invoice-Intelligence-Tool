import React from 'react';
import { 
  Search, 
  Cpu, 
  ShieldCheck, 
  FileSpreadsheet,
  Layers
} from 'lucide-react';

export const FeaturesGrid: React.FC = () => {
  const features = [
    {
      icon: Search,
      tag: 'Core Innovation',
      title: 'Full-Content Deep Search',
      description: 'Search beyond headers. Query any line item, SKU, serial number, terms, notes, or VAT breakdown in milliseconds across thousands of invoices.',
      colSpan: 'lg:col-span-7',
    },
    {
      icon: Cpu,
      tag: 'Amazon Bedrock AI',
      title: 'Zero-Template Extraction',
      description: 'Adapts dynamically to any invoice format, multi-column layout, or handwriting without rigid regex templates.',
      colSpan: 'lg:col-span-5',
    },
    {
      icon: FileSpreadsheet,
      tag: 'Granular Data',
      title: 'Line Item & Tax Breakdown',
      description: 'Isolate line-item quantities, unit prices, discounts, sub-totals, and regional tax rates (VAT, GST, Sales Tax) automatically.',
      colSpan: 'lg:col-span-5',
    },
    {
      icon: ShieldCheck,
      tag: 'Enterprise Security',
      title: 'Private & Compliant Storage',
      description: 'Documents are encrypted at rest with AWS S3 KMS and private IAM role access. No external third-party training on your financial records.',
      colSpan: 'lg:col-span-7',
    },
  ];

  return (
    <section id="features" className="py-24 relative bg-white border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-3">
            <Layers className="w-3.5 h-3.5 text-slate-800" />
            <span>Built for Modern Finance</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#080F24] tracking-tight">
            Engineered for Precision &amp; Speed
          </h2>
          <p className="mt-3 text-[#52617A] text-sm sm:text-base">
            Everything your finance, auditing, and procurement teams need to eliminate manual data entry and find invoices instantly.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={idx}
                className={`relative rounded-3xl p-7 sm:p-8 bg-white border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-slate-300 transition-all duration-300 group ${feature.colSpan}`}
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm group-hover:bg-[#155EEF] transition-colors duration-200">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold text-[#52617A] bg-slate-50 px-3 py-1 rounded-full border border-slate-200/80">
                    {feature.tag}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-[#080F24] group-hover:text-[#080F24] transition-colors">
                  {feature.title}
                </h3>
                <p className="mt-2 text-[#52617A] text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
