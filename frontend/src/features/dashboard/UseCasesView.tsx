import React from 'react';
import { Globe2, Building2, ReceiptText, Store, Landmark, Search, ShieldCheck, BriefcaseBusiness, ArrowRight } from 'lucide-react';

const useCases = [
  {
    icon: Globe2,
    eyebrow: 'Low-connectivity and emerging markets',
    title: 'Keep invoice records when paper and internet access are unreliable',
    body: 'Businesses in low-connectivity regions often receive invoices on paper, in email, or as photos taken with a mobile phone. A PDF or image can be uploaded when a connection is available, and its vendor, tax, amount, date, and line-item details become a durable searchable record. This reduces dependence on physical folders and helps teams avoid lost or damaged documents.',
    points: ['Scan or photograph an invoice from a phone', 'Store the original privately in AWS S3', 'Search records without keeping every page open', 'Protect suppliers and tax information from physical loss'],
  },
  {
    icon: Store,
    title: 'Small shops and local service businesses',
    eyebrow: 'Small and medium businesses',
    body: 'A shop, clinic, workshop, or service provider may receive invoices from many suppliers but have no accountant or document-management system. InvoiceIndex gives a small team a simple operating record: what was purchased, from whom, by what date, at what tax rate, and for how much.',
    points: ['Record supplier purchases and service costs', 'Find an invoice by vendor or invoice number', 'Review monthly tax and expense totals', 'Export a CSV or PDF report for bookkeeping'],
  },
  {
    icon: Landmark,
    title: 'Tax reporting and compliance preparation',
    eyebrow: 'Accounting and tax teams',
    body: 'Tax reporting requires evidence that can be reviewed quickly. InvoiceIndex extracts tax amounts, tax rates, vendor tax IDs, dates, currencies, and breakdowns into readable fields. A company can locate the supporting invoice instead of searching through a folder or manually re-reading the document.',
    points: ['Identify tax and VAT values', 'Filter invoices by vendor or tax information', 'Review due dates and totals', 'Prepare CSV or PDF tax records'],
  },
  {
    icon: BriefcaseBusiness,
    title: 'Expense review and procurement',
    eyebrow: 'Operations and finance teams',
    body: 'Finance and operations teams can compare spend by vendor, line-item description, amount, and date. Dynamic extracted fields are useful for invoice formats that vary across suppliers, so the application does not depend on one rigid invoice template.',
    points: ['Search by any extracted field', 'Compare supplier pricing over time', 'Find duplicate or unusual invoice values', 'Review the original document with extracted details'],
  },
];

export const UseCasesView: React.FC = () => (
  <article className="max-w-5xl mx-auto space-y-6">
    <header className="relative overflow-hidden rounded-3xl border border-white/90 bg-white/70 p-6 sm:p-8 shadow-[0_18px_50px_-24px_rgba(21,94,239,0.28)] backdrop-blur-xl">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(96,165,250,0.18),transparent_28%),linear-gradient(135deg,rgba(255,255,255,0.96),rgba(239,246,255,0.72))] pointer-events-none" />
      <div className="relative z-10 max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D6E4FF] bg-[#EFF6FF] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#155EEF]">
          <Building2 className="w-3.5 h-3.5" /> Real-world invoice workflows
        </div>
        <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#080F24]">Where InvoiceIndex Helps Teams Work Better</h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[#52617A]">
          InvoiceIndex helps organizations turn PDF, scanned, photographed, and electronic invoices into searchable operating records. It is especially useful for small and medium businesses that need reliable invoice information without a heavy enterprise document system.
        </p>
      </div>
    </header>

    <section className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="InvoiceIndex use-case highlights">
      {[
        { icon: Search, title: 'Search anything', text: 'Vendor, date, amount, tax ID, line item, or invoice number' },
        { icon: ReceiptText, title: 'Extract structure', text: 'Vendor, totals, VAT, dates, products, and dynamic fields' },
        { icon: ShieldCheck, title: 'Protect records', text: 'Private AWS storage and time-limited document access' },
      ].map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <Icon className="w-5 h-5 text-[#155EEF] mb-3" />
            <h2 className="text-xs font-bold text-[#080F24]">{item.title}</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{item.text}</p>
          </div>
        );
      })}
    </section>

    <div className="space-y-4">
      {useCases.map((item, index) => {
        const Icon = item.icon;
        return (
          <article key={item.title} className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-5">
              <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] border border-[#D6E4FF] text-[#155EEF] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#155EEF]">{item.eyebrow}</p>
                <h2 className="mt-2 text-lg sm:text-xl font-extrabold text-[#080F24]">{item.title}</h2>
                <p className="mt-3 text-sm leading-7 text-[#52617A]">{item.body}</p>
                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {item.points.map((point) => (
                    <li key={point} className="flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs text-slate-700">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#155EEF] shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                {index === 0 && <p className="mt-4 text-[11px] text-slate-400">Related search terms: invoices in Africa, low-connectivity document management, mobile invoice capture, lost invoice recovery.</p>}
              </div>
            </div>
          </article>
        );
      })}
    </div>

    <section className="rounded-3xl border border-[#D6E4FF] bg-[#EFF6FF] p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#155EEF]">Simple workflow</p>
          <h2 className="mt-2 text-xl font-extrabold text-[#080F24]">From invoice image to searchable record</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#52617A]">Upload an invoice, review the extracted fields, search it by any useful detail, and export the records needed for tax, bookkeeping, or procurement work.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-[#155EEF] shrink-0">
          Upload <ArrowRight className="w-3.5 h-3.5" /> Extract <ArrowRight className="w-3.5 h-3.5" /> Search <ArrowRight className="w-3.5 h-3.5" /> Export
        </div>
      </div>
    </section>
  </article>
);
