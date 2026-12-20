import React, { useState } from 'react';
import { 
  Search, 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  Code2, 
  FileCheck2 
} from 'lucide-react';

interface MockInvoice {
  id: string;
  invoiceNumber: string;
  vendor: string;
  date: string;
  total: string;
  tax: string;
  category: string;
  lineItems: { desc: string; qty: number; price: string }[];
  highlightSnippet: string;
  confidence: number;
}

const SAMPLE_INVOICES: MockInvoice[] = [
  {
    id: 'inv-01',
    invoiceNumber: 'INV-2024-8842',
    vendor: 'Amazon Web Services (AWS)',
    date: '2024-08-15',
    total: '$1,842.50',
    tax: '$368.50 (20% VAT)',
    category: 'Cloud Infrastructure',
    lineItems: [
      { desc: 'Amazon EC2 compute instances - US-East', qty: 4, price: '$940.00' },
      { desc: 'Amazon S3 Standard Storage & Data Transfer', qty: 1, price: '$534.00' },
    ],
    highlightSnippet: 'Amazon EC2 compute instances with 20% VAT itemized for August billing cycle.',
    confidence: 99.6,
  },
  {
    id: 'inv-02',
    invoiceNumber: 'INV-990231',
    vendor: 'Dell Technologies Enterprise',
    date: '2024-07-22',
    total: '$8,450.00',
    tax: '$1,605.50 (19% MwSt)',
    category: 'Hardware & Workstations',
    lineItems: [
      { desc: 'Dell Precision 5680 Workstation i9 64GB', qty: 2, price: '$7,200.00' },
      { desc: 'Extended 3-Year ProSupport Plus Warranty', qty: 2, price: '$1,250.00' },
    ],
    highlightSnippet: 'Dell Precision workstations with 19% MwSt tax breakdown and line item warranty.',
    confidence: 99.8,
  },
  {
    id: 'inv-03',
    invoiceNumber: 'DD-55102',
    vendor: 'Datadog Observability Corp',
    date: '2024-07-31',
    total: '$620.00',
    tax: '$0.00 (Reverse Charge)',
    category: 'Monitoring & APM',
    lineItems: [
      { desc: 'Infrastructure Pro Host Units (Annual Commitment)', qty: 25, price: '$375.00' },
      { desc: 'APM & Continuous Profiler Ingest', qty: 1, price: '$245.00' },
    ],
    highlightSnippet: 'Datadog APM & continuous profiler invoice with reverse charge tax compliance.',
    confidence: 98.9,
  },
];

export const InteractivePlayground: React.FC = () => {
  const [query, setQuery] = useState('Amazon EC2');
  const [selectedInvoice, setSelectedInvoice] = useState<MockInvoice>(SAMPLE_INVOICES[0]);
  const [viewMode, setViewMode] = useState<'card' | 'json'>('card');

  const filteredInvoices = SAMPLE_INVOICES.filter((inv) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      inv.vendor.toLowerCase().includes(q) ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.tax.toLowerCase().includes(q) ||
      inv.category.toLowerCase().includes(q) ||
      inv.highlightSnippet.toLowerCase().includes(q) ||
      inv.lineItems.some((item) => item.desc.toLowerCase().includes(q))
    );
  });

  const activeInvoice = filteredInvoices.length > 0 ? (filteredInvoices.includes(selectedInvoice) ? selectedInvoice : filteredInvoices[0]) : null;

  const quickPills = [
    'Amazon EC2',
    'Dell Precision',
    '19% MwSt',
    'Datadog Observability',
    'Warranty',
  ];

  return (
    <section id="preview" className="py-20 relative bg-subtle-stripes border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-slate-800" />
            <span>Interactive Sandbox</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#080F24] tracking-tight">
            Search Across Every Word Inside Any Invoice
          </h2>
          <p className="mt-3 text-[#52617A] text-sm sm:text-base">
            Unlike basic systems that only tag vendor names, InvoiceIndex deeply indexes every line item, description, tax rate, and note with AI precision.
          </p>
        </div>

        {/* Live Search Interactive Console */}
        <div className="glass-card rounded-3xl p-4 sm:p-8 shadow-2xl border border-slate-200/80 max-w-5xl mx-auto">
          
          {/* Search Bar Input */}
          <div className="relative mb-4">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to search: 'EC2', '19% VAT', 'Dell Workstations', 'Warranty'..."
              className="w-full pl-11 pr-28 py-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-[#080F24] placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:bg-white transition-all"
            />
            <div className="absolute inset-y-0 right-2 flex items-center">
              <span className="text-[11px] font-mono font-medium text-[#52617A] bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-xl">
                {filteredInvoices.length} {filteredInvoices.length === 1 ? 'match' : 'matches'}
              </span>
            </div>
          </div>

          {/* Preset Query Badges */}
          <div className="flex flex-wrap items-center gap-2 mb-8">
            <span className="text-xs font-medium text-slate-400 mr-1">Try example:</span>
            {quickPills.map((pill) => (
              <button
                key={pill}
                onClick={() => setQuery(pill)}
                className={`text-xs px-3 py-1 rounded-full border transition-all ${
                  query.toLowerCase() === pill.toLowerCase()
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-[#52617A] border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {pill}
              </button>
            ))}
            {query && (
              <button
                onClick={() => setQuery('')}
                className="text-xs text-slate-400 hover:text-[#52617A] underline ml-auto"
              >
                Clear
              </button>
            )}
          </div>

          {/* Results Grid View */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Column: Match List */}
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
                Matching Invoices
              </div>

              {filteredInvoices.length === 0 ? (
                <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 p-6">
                  <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No matching text found</p>
                  <p className="text-xs text-slate-400 mt-1">Try searching for "Dell", "AWS", or "tax"</p>
                </div>
              ) : (
                filteredInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    onClick={() => setSelectedInvoice(inv)}
                    className={`cursor-pointer p-4 rounded-2xl transition-all border ${
                      activeInvoice?.id === inv.id
                        ? 'bg-slate-50 border-[#D6E4FF] shadow-sm'
                        : 'bg-white border-slate-200/70 hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-mono font-bold text-xs shadow-sm">
                          {inv.vendor.charAt(0)}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-[#080F24] line-clamp-1">{inv.vendor}</h4>
                          <span className="text-[10px] text-slate-500 font-mono">{inv.invoiceNumber}</span>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-[#080F24]">{inv.total}</span>
                    </div>

                    <p className="mt-2.5 text-[11px] text-[#52617A] bg-white p-2 rounded-lg border border-slate-100 line-clamp-2">
                      <span className="font-semibold text-[#080F24]">Matched Content:</span> {inv.highlightSnippet}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                      <span>{inv.date}</span>
                      <span className="text-[#52617A] font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {inv.confidence}% confidence
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Right Column: Deep Extracted Metadata Inspector */}
            <div className="lg:col-span-7 bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm">
              {activeInvoice ? (
                <div>
                  {/* Top Header of Detail Card */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-[#080F24]">{activeInvoice.vendor}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-full border border-slate-200">
                          Verified
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{activeInvoice.category}</p>
                    </div>

                    {/* Toggle JSON / Card */}
                    <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-[#52617A]">
                      <button
                        onClick={() => setViewMode('card')}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                          viewMode === 'card' ? 'bg-white text-[#080F24] shadow-sm' : 'hover:text-[#080F24]'
                        }`}
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Structured View
                      </button>
                      <button
                        onClick={() => setViewMode('json')}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                          viewMode === 'json' ? 'bg-white text-[#080F24] shadow-sm' : 'hover:text-[#080F24]'
                        }`}
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        JSON Payload
                      </button>
                    </div>
                  </div>

                  {viewMode === 'card' ? (
                    <div className="mt-5 space-y-5">
                      {/* Grid Metadata */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3 bg-slate-50 rounded-xl">
                          <span className="text-[10px] font-semibold text-slate-400 block mb-1">INVOICE NO.</span>
                          <span className="text-xs font-mono font-bold text-slate-800">{activeInvoice.invoiceNumber}</span>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-xl">
                          <span className="text-[10px] font-semibold text-slate-400 block mb-1">ISSUE DATE</span>
                          <span className="text-xs font-bold text-slate-800">{activeInvoice.date}</span>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-xl">
                          <span className="text-[10px] font-semibold text-slate-400 block mb-1">TAX BREAKDOWN</span>
                          <span className="text-xs font-bold text-slate-800">{activeInvoice.tax}</span>
                        </div>
                        <div className="p-3 bg-slate-900 text-white rounded-xl shadow-sm">
                          <span className="text-[10px] font-semibold text-slate-300 block mb-1">TOTAL AMOUNT</span>
                          <span className="text-xs font-mono font-bold text-white">{activeInvoice.total}</span>
                        </div>
                      </div>

                      {/* Line Items Table */}
                      <div>
                        <div className="text-xs font-bold text-slate-700 mb-2 flex items-center justify-between">
                          <span>Extracted Line Items ({activeInvoice.lineItems.length})</span>
                          <span className="text-[11px] text-slate-500 font-mono">Optical Layout + LLM Parsing</span>
                        </div>
                        <div className="border border-slate-200 rounded-xl overflow-hidden">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                              <tr>
                                <th className="p-2.5">Item Description</th>
                                <th className="p-2.5 text-center">Qty</th>
                                <th className="p-2.5 text-right">Price</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {activeInvoice.lineItems.map((item, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/50">
                                  <td className="p-2.5 font-medium text-slate-800">{item.desc}</td>
                                  <td className="p-2.5 text-center text-[#52617A]">{item.qty}</td>
                                  <td className="p-2.5 text-right font-mono font-semibold text-[#080F24]">{item.price}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4">
                      <pre className="bg-slate-950 text-slate-200 text-[11px] p-4 rounded-xl font-mono overflow-x-auto max-h-72 border border-slate-800 leading-relaxed">
                        {JSON.stringify(activeInvoice, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-16 text-center text-slate-400">
                  Select an invoice to preview details
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
