import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Copy, CalendarClock, BadgeDollarSign, Loader2 } from 'lucide-react';
import { api, InvoiceResponse } from '../../services/api';

export const AnomaliesView: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.listInvoices().then((response) => { if (active) setInvoices(response.items); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const anomalies = useMemo(() => {
    const seen = new Map<string, InvoiceResponse[]>();
    invoices.forEach((invoice) => {
      const key = `${invoice.vendor_name.toLowerCase()}|${invoice.invoice_number.toLowerCase()}|${invoice.total_amount}`;
      seen.set(key, [...(seen.get(key) || []), invoice]);
    });
    const duplicate = [...seen.values()].filter((group) => group.length > 1).flat();
    const missingTaxId = invoices.filter((invoice) => !invoice.vendor_tax_id);
    const lowConfidence = invoices.filter((invoice) => invoice.confidence_score < 95);
    const overdue = invoices.filter((invoice) => invoice.due_date && new Date(invoice.due_date).getTime() < Date.now() && invoice.status === 'PROCESSED');
    return { duplicate, missingTaxId, lowConfidence, overdue };
  }, [invoices]);

  const cards = [
    { label: 'Duplicate records', count: anomalies.duplicate.length, icon: Copy, tone: 'text-rose-600 bg-rose-50 border-rose-200' },
    { label: 'Missing tax ID', count: anomalies.missingTaxId.length, icon: BadgeDollarSign, tone: 'text-amber-700 bg-amber-50 border-amber-200' },
    { label: 'Low confidence', count: anomalies.lowConfidence.length, icon: AlertTriangle, tone: 'text-[#155EEF] bg-[#EFF6FF] border-[#D6E4FF]' },
    { label: 'Potentially overdue', count: anomalies.overdue.length, icon: CalendarClock, tone: 'text-slate-700 bg-slate-50 border-slate-200' },
  ];

  if (loading) return <div className="bg-white border border-slate-200 rounded-2xl p-8 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-[#155EEF]" />Scanning invoice anomalies...</div>;

  return <div className="space-y-6">
    <div><h2 className="text-xl font-extrabold text-slate-900">Invoice Anomalies</h2><p className="text-xs text-slate-500">Rule-based checks across uploaded invoice records.</p></div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">{cards.map((card) => { const Icon = card.icon; return <div key={card.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.tone}`}><Icon className="w-4 h-4" /></div><p className="mt-4 text-2xl font-extrabold text-slate-900">{card.count}</p><p className="mt-1 text-xs font-semibold text-slate-500">{card.label}</p></div>; })}</div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><div className="flex items-center gap-2 mb-4"><Copy className="w-4 h-4 text-[#155EEF]" /><h3 className="text-sm font-bold text-slate-900">Potential duplicate invoices</h3></div>{anomalies.duplicate.length ? anomalies.duplicate.map((invoice) => <div key={invoice.invoice_id} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 mb-2 text-xs"><p className="font-bold text-slate-800">{invoice.vendor_name}</p><p className="text-slate-500 mt-0.5">{invoice.invoice_number} · {invoice.currency} {invoice.total_amount.toFixed(2)}</p></div>) : <p className="text-xs text-slate-400">No duplicate patterns detected.</p>}</section>
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><div className="flex items-center gap-2 mb-4"><AlertTriangle className="w-4 h-4 text-amber-600" /><h3 className="text-sm font-bold text-slate-900">Low-confidence extraction</h3></div>{anomalies.lowConfidence.length ? anomalies.lowConfidence.map((invoice) => <div key={invoice.invoice_id} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 mb-2 text-xs"><p className="font-bold text-slate-800">{invoice.vendor_name}</p><p className="text-slate-500 mt-0.5">{invoice.confidence_score.toFixed(1)}% confidence · {invoice.invoice_number}</p></div>) : <p className="text-xs text-slate-400">No low-confidence records detected.</p>}</section>
    </div>
  </div>;
};
