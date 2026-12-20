import React, { useEffect, useState } from 'react';
import { 
  Search, 
  UploadCloud, 
  Trash2,
  Eye,
  ExternalLink,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { InvoiceRecord } from '../../types';
import { api, InvoiceResponse } from '../../services/api';

interface InvoiceListViewProps {
  onOpenUpload: () => void;
}

function toInvoiceRecord(invoice: InvoiceResponse): InvoiceRecord {
  return {
    id: invoice.invoice_id,
    invoiceNumber: invoice.invoice_number,
    vendorName: invoice.vendor_name,
    issueDate: invoice.issue_date || '',
    dueDate: invoice.due_date || '',
    currency: invoice.currency,
    subtotal: invoice.subtotal,
    taxAmount: invoice.tax_amount,
    totalAmount: invoice.total_amount,
    status: invoice.status.toLowerCase() as InvoiceRecord['status'],
    confidenceScore: invoice.confidence_score,
    fileKey: invoice.s3_key,
    lineItems: invoice.line_items.map((item, index) => ({
      id: `${invoice.invoice_id}-${index}`,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      amount: item.amount,
    })),
  };
}

export const InvoiceListView: React.FC<InvoiceListViewProps> = ({ onOpenUpload }) => {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let active = true;
    api.listInvoices().then((response) => {
      if (!active) return;
      const mapped = response.items.map(toInvoiceRecord);
      setInvoices(mapped);
    }).catch((error) => {
      if (active) setLoadError(error instanceof Error ? error.message : 'Unable to load invoices');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false };
  }, []);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [viewInvoice, setViewInvoice] = useState<InvoiceResponse | null>(null);
  const [viewLoading, setViewLoading] = useState(false);

  const filtered = invoices.filter((inv) =>
    inv.vendorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleView = async (id: string) => {
    setViewLoading(true);
    setViewInvoice(null);
    try {
      setViewInvoice(await api.getInvoice(id));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to open invoice');
    } finally {
      setViewLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setConfirmDeleteId(null);
    try {
      await api.deleteInvoice(id);
      setInvoices((current) => current.filter((invoice) => invoice.id !== id));
      if (selectedInvoice?.id === id) setSelectedInvoice(null);
      showToast('success', 'Invoice deleted successfully.');
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Unable to delete invoice');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast notification */}
      {toast && (
        <div className={`fixed top-5 right-5 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold animate-in fade-in slide-in-from-top-2 ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
        }`}>
          {toast.type === 'success'
            ? <CheckCircle2 className="w-4 h-4 shrink-0" />
            : <AlertCircle className="w-4 h-4 shrink-0" />}
          {toast.message}
        </div>
      )}

      {/* Delete confirm dialog */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 max-w-sm w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5 text-rose-600" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-900">Delete this invoice?</h4>
              <p className="text-xs text-slate-500 mt-1">This will permanently remove the invoice and its extracted data. This cannot be undone.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDeleteId)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Invoices</h2>
          <p className="text-xs text-slate-500">Manage and inspect AI-extracted invoices</p>
        </div>
        <button
          onClick={onOpenUpload}
          className="px-4 py-2.5 rounded-xl bg-[#155EEF] text-white text-xs font-bold shadow-md shadow-[#155EEF]/20 hover:bg-[#2563EB] transition-colors flex items-center gap-2 self-start sm:self-auto"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Upload Invoices</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by vendor or invoice number..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:bg-white"
          />
        </div>

        <div className="text-xs font-semibold text-slate-500">
          Showing {filtered.length} of {invoices.length} invoices
        </div>
      </div>

      {loading && <div className="text-xs text-slate-500">Loading invoices from AWS...</div>}
      {loadError && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{loadError}</div>}

      {/* Table & Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Table Column */}
        <div className={`${selectedInvoice ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Vendor</th>
                  <th className="p-3.5">Invoice #</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5 text-right">Total</th>
                  <th className="p-3.5 text-center">Confidence</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((inv) => (
                  <tr 
                    key={inv.id} 
                    onClick={() => setSelectedInvoice(inv)}
                    className={`cursor-pointer transition-colors ${
                      selectedInvoice?.id === inv.id ? 'bg-brand-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="p-3.5 font-bold text-slate-800">{inv.vendorName}</td>
                    <td className="p-3.5 font-mono text-slate-600">{inv.invoiceNumber}</td>
                    <td className="p-3.5 text-slate-500">{inv.issueDate}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                      ${inv.totalAmount.toFixed(2)}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {inv.confidenceScore}%
                      </span>
                    </td>
                    <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleView(inv.id)}
                        title="View invoice"
                        className="p-1 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(inv.id)}
                        title="Delete invoice"
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Invoice Detail Pane */}
        {selectedInvoice && (
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">{selectedInvoice.vendorName}</h3>
                <span className="text-[11px] font-mono text-slate-500">{selectedInvoice.invoiceNumber}</span>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-semibold block">DATE</span>
                <span className="font-bold text-slate-800">{selectedInvoice.issueDate}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-semibold block">TOTAL AMOUNT</span>
                <span className="font-extrabold text-brand-700 font-mono">${selectedInvoice.totalAmount.toFixed(2)}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-semibold block">SUBTOTAL</span>
                <span className="font-mono text-slate-700">${selectedInvoice.subtotal.toFixed(2)}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-semibold block">TAX</span>
                <span className="font-mono text-slate-700">${selectedInvoice.taxAmount.toFixed(2)}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-700 mb-2">Extracted Line Items</h4>
              <div className="space-y-2">
                {selectedInvoice.lineItems.map((item) => (
                  <div key={item.id} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">{item.description}</p>
                      <span className="text-[10px] text-slate-400">Qty: {item.quantity} × ${item.unitPrice.toFixed(2)}</span>
                    </div>
                    <span className="font-mono font-bold text-slate-900">${item.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>

      {(viewLoading || viewInvoice) && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-5xl h-[85vh] shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">{viewInvoice?.vendor_name || 'Invoice'}</h3>
                <p className="text-[11px] text-slate-500 font-mono">{viewInvoice?.invoice_number || 'Loading invoice...'}</p>
              </div>
              <div className="flex items-center gap-2">
                {viewInvoice?.document_url && (
                  <a
                    href={viewInvoice.document_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    Open document <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  onClick={() => { setViewInvoice(null); setViewLoading(false); }}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  aria-label="Close invoice preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {viewLoading ? (
              <div className="flex-1 flex items-center justify-center text-sm text-slate-500">Loading secure document preview...</div>
            ) : viewInvoice?.document_url ? (
              <iframe title="Invoice document" src={viewInvoice.document_url} className="flex-1 w-full border-0 bg-slate-100" />
            ) : (
              <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <div className="text-center pb-4 border-b border-slate-100">
                    <h4 className="text-lg font-extrabold text-slate-900">{viewInvoice?.vendor_name}</h4>
                    <p className="text-xs text-slate-500">{viewInvoice?.invoice_number}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl"><span className="block text-slate-400">Date</span><strong>{viewInvoice?.issue_date || 'Unavailable'}</strong></div>
                    <div className="p-3 bg-slate-50 rounded-xl"><span className="block text-slate-400">Total</span><strong>{viewInvoice?.currency} {viewInvoice?.total_amount.toFixed(2)}</strong></div>
                  </div>
                  {viewInvoice?.raw_summary && <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3">{viewInvoice.raw_summary}</p>}
                  {!viewInvoice?.document_url && localStorage.getItem('invoiceindex_access_token') === 'local-demo-session' && (
                    <p className="text-xs text-slate-400 text-center">Original document preview is available in AWS deployment.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
