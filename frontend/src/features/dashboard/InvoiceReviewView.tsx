import React, { useEffect, useState } from 'react';
import { Eye, Search, Loader2, Save, FileText, ExternalLink } from 'lucide-react';
import { api, InvoiceResponse } from '../../services/api';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';

export const InvoiceReviewView: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<InvoiceResponse | null>(null);
  const [filter, setFilter] = useState('review');
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());
  const [reviewInvoice, setReviewInvoice] = useState<InvoiceResponse | null>(null);
  const [loadingDocument, setLoadingDocument] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');

  useEffect(() => {
    let active = true;
    api.listInvoices().then((response) => {
      if (active) setInvoices(response.items);
    }).catch((loadError) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load review queue');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const openInvoice = async (invoice: InvoiceResponse) => {
    setSelected(invoice);
    setLoadingDocument(true);
    try {
      setReviewInvoice(await api.getInvoice(invoice.invoice_id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load invoice preview');
    } finally {
      setLoadingDocument(false);
    }
  };

  const saveReview = async (reviewStatus: 'reviewed' | 'rejected') => {
    if (!reviewInvoice) return;
    setSaveLoading(true);
    setSaveSuccess('');
    setError('');
    try {
      const updated = await api.reviewInvoice(reviewInvoice.invoice_id, {
        review_status: reviewStatus,
        invoice_number: reviewInvoice.invoice_number,
        vendor_name: reviewInvoice.vendor_name,
        vendor_tax_id: reviewInvoice.vendor_tax_id,
        issue_date: reviewInvoice.issue_date,
        due_date: reviewInvoice.due_date,
        currency: reviewInvoice.currency,
        subtotal: reviewInvoice.subtotal,
        tax_amount: reviewInvoice.tax_amount,
        total_amount: reviewInvoice.total_amount,
        key_value_pairs: reviewInvoice.key_value_pairs,
        line_items: reviewInvoice.line_items,
        corrections: {
          invoice_number: reviewInvoice.invoice_number,
          vendor_name: reviewInvoice.vendor_name,
          subtotal: reviewInvoice.subtotal,
          tax_amount: reviewInvoice.tax_amount,
          total_amount: reviewInvoice.total_amount,
        },
      });
      if (updated) {
        setReviewInvoice(updated);
        setSaveSuccess(reviewStatus === 'reviewed' ? 'Corrections saved and invoice approved.' : 'Invoice returned for correction.');
        setInvoices((current) => current.map((invoice) => invoice.invoice_id === updated.invoice_id ? updated : invoice));
        if (reviewStatus === 'reviewed') setReviewed((current) => new Set([...current, updated.invoice_id]));
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save review');
    } finally {
      setSaveLoading(false);
    }
  };

  const visible = invoices.filter((invoice) => {
    const isReviewed = invoice.review_status === 'reviewed' || reviewed.has(invoice.invoice_id);
    if (filter === 'reviewed') return isReviewed;
    if (filter === 'review') return !isReviewed;
    return true;
  });
  const { paged, page, setPage, pageSize, setPageSize, totalPages, totalItems } = usePagination(visible, 5);

  if (loading) return <div className="bg-white border border-slate-200 rounded-2xl p-8 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-[#155EEF]" /> Loading invoice review queue...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h2 className="text-xl font-extrabold text-slate-900">Invoice Review</h2><p className="text-xs text-slate-500">Verify extracted values and reduce document-risk before reports are used.</p></div>
        <div className="flex items-center gap-2">
          {['review', 'reviewed', 'all'].map((value) => (
            <button key={value} onClick={() => setFilter(value)} className={`px-3 py-2 rounded-xl border text-xs font-bold ${filter === value ? 'border-[#2563EB] bg-[#EFF6FF] text-[#155EEF]' : 'border-slate-200 bg-white text-slate-600'}`}>{value === 'review' ? 'Needs Review' : value === 'reviewed' ? 'Reviewed' : 'All'}</button>
          ))}
        </div>
      </div>
      {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3 text-left">Vendor</th><th className="px-4 py-3 text-left">Invoice</th><th className="px-4 py-3 text-center">Confidence</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((invoice) => (
                <tr key={invoice.invoice_id} onClick={() => void openInvoice(invoice)} className="cursor-pointer hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{invoice.vendor_name}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{invoice.invoice_number}</td>
                  <td className="px-4 py-3 text-center"><span className="rounded-full border px-2 py-0.5 font-bold text-[10px] text-slate-600 border-slate-200">{invoice.confidence_score.toFixed(1)}%</span></td>
                  <td className="px-4 py-3 text-right"><button onClick={(event) => { event.stopPropagation(); void openInvoice(invoice); }} className="p-1.5 rounded-lg text-[#155EEF] hover:bg-[#EFF6FF]" title="Review invoice"><Eye className="w-4 h-4" /></button></td>
                </tr>
              ))}
              {visible.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400">No invoices in this review group.</td></tr>}
            </tbody>
          </table>
          <Pagination page={page} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
        </div>

        {selected ? (
          <div className="lg:col-span-5 grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden min-h-[560px]">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between"><div><p className="text-xs font-bold text-slate-900">Original document</p><p className="text-[10px] text-slate-400">Presigned preview</p></div>{reviewInvoice?.document_url && <a href={reviewInvoice.document_url} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-[#155EEF] flex items-center gap-1"><ExternalLink className="w-3 h-3" />Open</a>}</div>
              {loadingDocument ? <div className="h-[500px] flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-[#155EEF]" /></div> : reviewInvoice?.document_url ? <iframe title="Invoice document" src={reviewInvoice.document_url} className="w-full h-[500px] border-0" /> : <div className="h-[500px] flex flex-col items-center justify-center text-xs text-slate-400"><FileText className="w-6 h-6 mb-2" />Document preview unavailable</div>}
            </div>

            {reviewInvoice && <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between"><div><h3 className="text-sm font-extrabold text-slate-900">Extracted fields</h3><p className="text-[11px] text-slate-400">Review and correct AI extraction</p></div>{reviewInvoice.review_status === 'reviewed' ? <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-full">Reviewed</span> : <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded-full">Needs review</span>}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[['invoice_number','Invoice number'], ['vendor_name','Vendor'], ['vendor_tax_id','Vendor tax ID'], ['issue_date','Issue date'], ['due_date','Due date'], ['currency','Currency'], ['subtotal','Subtotal'], ['tax_amount','Tax'], ['total_amount','Total']].map(([field, label]) => {
                  const value = (reviewInvoice as any)[field];
                  return <label key={field} className="block"><span className="block text-[10px] font-bold text-slate-500 mb-1.5">{label}</span><input value={value ?? ''} onChange={(event) => setReviewInvoice({ ...reviewInvoice, [field]: ['subtotal','tax_amount','total_amount'].includes(field) ? Number(event.target.value) : event.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#155EEF]/20 focus:border-[#2563EB]" /></label>;
                })}
              </div>
              {saveSuccess && <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">{saveSuccess}</div>}
              <div className="flex gap-2">
                <button onClick={() => saveReview('rejected')} disabled={saveLoading} className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50">Return for correction</button>
                <button onClick={() => saveReview('reviewed')} disabled={saveLoading} className="flex-1 px-4 py-2.5 rounded-xl bg-[#080F24] text-white text-xs font-bold hover:bg-[#155EEF] disabled:opacity-50 flex items-center justify-center gap-2"><Save className="w-4 h-4" />{saveLoading ? 'Saving...' : 'Approve & save'}</button>
              </div>
            </div>}
          </div>
        ) : <div className="lg:col-span-5 border border-dashed border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-400"><Search className="w-5 h-5 mx-auto mb-2" />Select an invoice to open document and extracted fields.</div>}
      </div>
    </div>
  );
};
