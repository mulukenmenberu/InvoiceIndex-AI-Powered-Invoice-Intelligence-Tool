import React, { useEffect, useMemo, useState } from 'react';
import { Download, CalendarRange, FileText, ReceiptText, Loader2 } from 'lucide-react';
import { api, InvoiceResponse } from '../../services/api';
import { ExportTableModal } from '../../components/common/ExportTableModal';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export const ReportsView: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all');
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api.listInvoices().then((response) => { if (active) setInvoices(response.items); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const visible = useMemo(() => {
    if (period === 'all') return invoices;
    const now = new Date();
    if (period === 'month') return invoices.filter((invoice) => invoice.issue_date && invoice.issue_date.slice(0, 7) === now.toISOString().slice(0, 7));
    if (period === 'quarter') {
      const quarter = Math.floor(now.getMonth() / 3);
      return invoices.filter((invoice) => {
        if (!invoice.issue_date) return false;
        const date = new Date(invoice.issue_date);
        return date.getFullYear() === now.getFullYear() && Math.floor(date.getMonth() / 3) === quarter;
      });
    }
    if (period === 'year') return invoices.filter((invoice) => invoice.issue_date?.startsWith(String(now.getFullYear())));
    return invoices;
  }, [invoices, period]);
  const { paged, page, setPage, pageSize, setPageSize, totalPages, totalItems } = usePagination(visible, 5);

  const total = visible.reduce((sum, invoice) => sum + invoice.total_amount, 0);
  const tax = visible.reduce((sum, invoice) => sum + invoice.tax_amount, 0);

  if (loading) return <div className="bg-white border border-slate-200 rounded-2xl p-8 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-[#155EEF]" />Preparing reports...</div>;

  return <div className="space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h2 className="text-xl font-extrabold text-slate-900">Reports</h2><p className="text-xs text-slate-500">Generate period summaries and export invoice records.</p></div><div className="flex items-center gap-2"><select value={period} onChange={(event) => setPeriod(event.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"><option value="all">All time</option><option value="month">This month</option><option value="quarter">This quarter</option><option value="year">This year</option></select><button onClick={() => setExportOpen(true)} className="px-4 py-2.5 rounded-xl bg-[#155EEF] text-white text-xs font-bold flex items-center gap-2"><Download className="w-4 h-4" /> Export Report</button></div></div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><div className="bg-white border border-slate-200 rounded-2xl p-5"><CalendarRange className="w-4 h-4 text-[#155EEF]" /><p className="mt-4 text-2xl font-extrabold text-slate-900">{visible.length}</p><p className="text-xs font-semibold text-slate-500">Invoices in period</p></div><div className="bg-white border border-slate-200 rounded-2xl p-5"><ReceiptText className="w-4 h-4 text-[#155EEF]" /><p className="mt-4 text-2xl font-extrabold text-slate-900">${total.toFixed(2)}</p><p className="text-xs font-semibold text-slate-500">Gross total</p></div><div className="bg-white border border-slate-200 rounded-2xl p-5"><FileText className="w-4 h-4 text-[#155EEF]" /><p className="mt-4 text-2xl font-extrabold text-slate-900">${tax.toFixed(2)}</p><p className="text-xs font-semibold text-slate-500">Tax total</p></div></div>
    <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"><h3 className="text-sm font-bold text-slate-900">Report preview</h3><p className="mt-1 text-xs text-slate-400">The export includes invoice, vendor, date, subtotal, tax, total, currency, and status fields.</p><div className="mt-4 overflow-x-auto"><table className="w-full text-xs"><thead className="text-slate-400 bg-slate-50"><tr><th className="px-3 py-2 text-left">Vendor</th><th className="px-3 py-2 text-left">Invoice</th><th className="px-3 py-2 text-left">Date</th><th className="px-3 py-2 text-right">Total</th><th className="px-3 py-2 text-right">Tax</th></tr></thead><tbody className="divide-y divide-slate-100">{paged.map((invoice) => <tr key={invoice.invoice_id}><td className="px-3 py-2 font-semibold text-slate-800">{invoice.vendor_name}</td><td className="px-3 py-2 text-slate-600">{invoice.invoice_number}</td><td className="px-3 py-2 text-slate-600">{invoice.issue_date || '—'}</td><td className="px-3 py-2 text-right text-slate-800">{invoice.currency} {invoice.total_amount.toFixed(2)}</td><td className="px-3 py-2 text-right text-slate-800">{invoice.currency} {invoice.tax_amount.toFixed(2)}</td></tr>)}</tbody></table><Pagination page={page} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} /></div></section>
    <ExportTableModal open={exportOpen} title="Invoice Report" subtitle={`${period === 'all' ? 'All-time' : period} invoice summary`} columns={[{key:'vendor',label:'Vendor'},{key:'invoice',label:'Invoice Number'},{key:'date',label:'Date'},{key:'currency',label:'Currency'},{key:'subtotal',label:'Subtotal'},{key:'tax',label:'Tax'},{key:'total',label:'Total'},{key:'status',label:'Status'}]} rows={visible.map((invoice) => ({vendor:invoice.vendor_name,invoice:invoice.invoice_number,date:invoice.issue_date||'—',currency:invoice.currency,subtotal:invoice.subtotal,tax:invoice.tax_amount,total:invoice.total_amount,status:invoice.status}))} onClose={() => setExportOpen(false)} />
  </div>;
};
