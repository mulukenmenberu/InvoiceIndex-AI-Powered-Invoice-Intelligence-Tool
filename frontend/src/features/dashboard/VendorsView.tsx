import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Search, Loader2 } from 'lucide-react';
import { api, InvoiceResponse } from '../../services/api';

export const VendorsView: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    api.listInvoices().then((response) => { if (active) setInvoices(response.items); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const vendors = useMemo(() => {
    const map = new Map<string, InvoiceResponse[]>();
    invoices.forEach((invoice) => {
      const name = invoice.vendor_name || 'Unknown Vendor';
      map.set(name, [...(map.get(name) || []), invoice]);
    });
    return [...map.entries()].map(([name, records]) => {
      const total = records.reduce((sum, invoice) => sum + invoice.total_amount, 0);
      const tax = records.reduce((sum, invoice) => sum + invoice.tax_amount, 0);
      const confidence = records.reduce((sum, invoice) => sum + invoice.confidence_score, 0) / records.length;
      return { name, records, total, tax, confidence, taxId: records.find((record) => record.vendor_tax_id)?.vendor_tax_id };
    }).sort((a, b) => b.total - a.total);
  }, [invoices]);

  const visible = vendors.filter((vendor) => vendor.name.toLowerCase().includes(query.toLowerCase().trim()));

  if (loading) return <div className="bg-white border border-slate-200 rounded-2xl p-8 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-[#155EEF]" />Loading vendor intelligence...</div>;

  return <div className="space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h2 className="text-xl font-extrabold text-slate-900">Vendors</h2><p className="text-xs text-slate-500">Supplier spending and invoice-frequency intelligence.</p></div><div className="relative w-full sm:w-72"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search vendors..." className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20" /></div></div>
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {visible.map((vendor) => <article key={vendor.name} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><div className="flex items-start justify-between"><div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#D6E4FF] text-[#155EEF] flex items-center justify-center"><Building2 className="w-5 h-5" /></div><span className="text-[10px] font-bold rounded-full px-2 py-1 border border-slate-200 text-slate-500">{vendor.records.length} invoice(s)</span></div><h3 className="mt-4 text-sm font-extrabold text-slate-900">{vendor.name}</h3><p className="mt-1 text-[11px] text-slate-400">Tax ID: {vendor.taxId || 'Not detected'}</p><div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl bg-slate-50 p-3"><p className="text-[9px] font-bold uppercase text-slate-400">Total spend</p><p className="mt-1 text-sm font-extrabold text-slate-900">${vendor.total.toFixed(2)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-[9px] font-bold uppercase text-slate-400">Tax charged</p><p className="mt-1 text-sm font-extrabold text-slate-900">${vendor.tax.toFixed(2)}</p></div></div><div className="mt-3 flex items-center justify-between text-[11px]"><span className="text-slate-500">Avg. confidence</span><span className="font-bold text-emerald-700">{vendor.confidence.toFixed(1)}%</span></div></article>)}
    </div>
  </div>;
};
