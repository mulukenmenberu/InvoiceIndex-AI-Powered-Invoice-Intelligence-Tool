import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, DollarSign, ReceiptText, TrendingUp, Loader2 } from 'lucide-react';
import { api, InvoiceResponse } from '../../services/api';

export const AnalyticsView: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.listInvoices().then((response) => { if (active) setInvoices(response.items); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const analytics = useMemo(() => {
    const processed = invoices.filter((invoice) => invoice.status === 'PROCESSED');
    const total = processed.reduce((sum, invoice) => sum + invoice.total_amount, 0);
    const tax = processed.reduce((sum, invoice) => sum + invoice.tax_amount, 0);
    const confidence = processed.length ? processed.reduce((sum, invoice) => sum + invoice.confidence_score, 0) / processed.length : 0;
    const vendorMap = new Map<string, number>();
    const monthMap = new Map<string, number>();
    processed.forEach((invoice) => {
      vendorMap.set(invoice.vendor_name, (vendorMap.get(invoice.vendor_name) || 0) + invoice.total_amount);
      const month = invoice.issue_date ? invoice.issue_date.slice(0, 7) : 'Unknown';
      monthMap.set(month, (monthMap.get(month) || 0) + invoice.total_amount);
    });
    const topVendors = [...vendorMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const months = [...monthMap.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-8);
    const maxMonth = Math.max(...months.map(([, amount]) => amount), 1);
    return { processed, total, tax, confidence, topVendors, months, maxMonth };
  }, [invoices]);

  if (loading) return <div className="bg-white border border-slate-200 rounded-2xl p-8 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-[#155EEF]" />Loading analytics...</div>;

  const cards = [
    { label: 'Processed invoices', value: analytics.processed.length.toString(), icon: ReceiptText },
    { label: 'Total value', value: `$${analytics.total.toFixed(2)}`, icon: DollarSign },
    { label: 'Tax value', value: `$${analytics.tax.toFixed(2)}`, icon: TrendingUp },
    { label: 'Average confidence', value: `${analytics.confidence.toFixed(1)}%`, icon: BarChart3 },
  ];

  return <div className="space-y-6">
    <div><h2 className="text-xl font-extrabold text-slate-900">Analytics</h2><p className="text-xs text-slate-500">Spending, tax, vendor, and processing trends from invoice records.</p></div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">{cards.map((card) => { const Icon = card.icon; return <div key={card.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><Icon className="w-4 h-4 text-[#155EEF]" /><p className="mt-4 text-2xl font-extrabold text-slate-900">{card.value}</p><p className="mt-1 text-xs font-semibold text-slate-500">{card.label}</p></div>; })}</div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><h3 className="text-sm font-bold text-slate-900">Monthly spend</h3><p className="mt-1 text-xs text-slate-400">Processed invoice totals by month</p><div className="mt-6 h-48 flex items-end gap-2">{analytics.months.map(([month, amount]) => <div key={month} className="flex-1 flex flex-col items-center justify-end gap-2"><div className="w-full max-w-10 rounded-t-lg bg-[#155EEF] transition-all" style={{ height: `${Math.max((amount / analytics.maxMonth) * 100, 4)}%` }} title={`${month}: $${amount.toFixed(2)}`} /><span className="text-[9px] text-slate-400 whitespace-nowrap">{month}</span></div>)}</div></section>
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><h3 className="text-sm font-bold text-slate-900">Top vendors</h3><p className="mt-1 text-xs text-slate-400">Spend ranked across processed invoices</p><div className="mt-4 space-y-3">{analytics.topVendors.map(([name, amount]) => <div key={name}><div className="flex justify-between gap-3 text-xs"><span className="font-semibold text-slate-700 truncate">{name}</span><span className="font-bold text-slate-900">${amount.toFixed(2)}</span></div><div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-[#155EEF]" style={{ width: `${Math.min((amount / (analytics.topVendors[0]?.[1] || 1)) * 100, 100)}%` }} /></div></div>)}</div></section>
    </div>
  </div>;
};
