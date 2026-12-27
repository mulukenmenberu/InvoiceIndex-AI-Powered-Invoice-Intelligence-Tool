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
  Download,
  PanelRightOpen,
} from 'lucide-react';
import { ExportTableModal } from '../../components/common/ExportTableModal';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';
import { SkeletonTable } from '../../components/common/Skeleton';
import { InvoiceRecord } from '../../types';
import { api, InvoiceResponse } from '../../services/api';

interface InvoiceListViewProps {
  onOpenUpload: () => void;
}

function formatDetailLabel(value: string): string {
  return value.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDetailValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '—';
  if (Array.isArray(value)) return value.map(formatDetailValue).filter((item) => item !== '—').join(', ') || '—';
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(([, nested]) => nested !== null && nested !== undefined && nested !== '');
    if (!entries.length) return '—';
    return entries.map(([key, nested]) => `${formatDetailLabel(key)}: ${formatDetailValue(nested)}`).join(' · ');
  }
  return String(value);
}

function getDynamicDetails(invoice: InvoiceRecord): Array<[string, unknown]> {
  const details: Array<[string, unknown]> = [];
  if (invoice.documentTitle) details.push(['Document Type', invoice.documentTitle]);
  if (invoice.vendorTaxId) details.push(['Vendor Tax ID', invoice.vendorTaxId]);
  if (invoice.dueDate) details.push(['Due Date', invoice.dueDate]);

  // Skip fields already shown in the main table columns
  const SKIP_KEYS = new Set([
    'vendor_name', 'vendor / company', 'vendorname', 'company',
    'invoice_number', 'invoicenumber', 'invoice number', 'invoice id', 'bill number',
    'invoice_date', 'issue_date', 'issuedate', 'invoice date', 'date',
    'due_date', 'duedate', 'due date',
    'subtotal', 'sub total', 'sub-total', 'net amount',
    'tax_amount', 'taxamount', 'tax amount', 'vat', 'tax',
    'total_amount', 'totalamount', 'total amount', 'total', 'grand total',
    'currency',
    'vendor_tax_id', 'vendortaxid', 'tax id', 'vat id', 'gstin', 'siret',
    'document_title', 'documenttitle', 'document type', 'document title',
  ]);

  const seen = new Set<string>();
  for (const [k] of details) seen.add(k.toLowerCase());

  // key_value_pairs is the primary source — Bedrock puts every extracted field here
  const sources = [invoice.keyValuePairs, invoice.extractedData];
  for (const source of sources) {
    if (!source) continue;
    for (const [rawKey, value] of Object.entries(source)) {
      const normalizedKey = formatDetailLabel(rawKey);
      const lowerKey = normalizedKey.toLowerCase();
      if (seen.has(lowerKey) || SKIP_KEYS.has(lowerKey) || SKIP_KEYS.has(rawKey.toLowerCase())) continue;
      if (value === null || value === undefined || value === '') continue;
      seen.add(lowerKey);
      // Stringify nested objects so nothing is silently dropped
      const displayValue = typeof value === 'object' && !Array.isArray(value)
        ? Object.entries(value as Record<string, unknown>)
            .map(([k, v]) => `${formatDetailLabel(k)}: ${v}`)
            .join(', ')
        : value;
      details.push([normalizedKey, displayValue]);
    }
  }
  return details;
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
    vendorTaxId: invoice.vendor_tax_id || undefined,
    documentTitle: invoice.document_title || undefined,
    keyValuePairs: invoice.key_value_pairs,
    extractedData: invoice.extracted_data,
    tables: invoice.tables,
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
  const [exportOpen, setExportOpen] = useState(false);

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
  const { paged, page, setPage, pageSize, setPageSize, totalPages, totalItems } = usePagination(filtered, 5);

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
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={onOpenUpload}
            className="px-4 py-2.5 rounded-xl bg-[#155EEF] text-white text-xs font-bold shadow-md shadow-[#155EEF]/20 hover:bg-[#2563EB] transition-colors flex items-center gap-2"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Invoices</span>
          </button>
        </div>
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

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-xs font-semibold text-slate-500">
            Showing {filtered.length} of {invoices.length} invoices
          </div>
          <button
            onClick={() => setExportOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#D6E4FF] text-[#155EEF] text-xs font-bold hover:bg-[#EFF6FF] transition-colors flex items-center gap-2"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {loading && <SkeletonTable rows={6} columns={7} />}
      {loadError && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{loadError}</div>}

      {/* Table & Detail Split */}
      {!loading && <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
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
                  <th className="p-3.5 min-w-[180px]">Additional Details</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paged.map((inv) => (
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
                    <td className="p-3.5 align-top">
                      <div className="space-y-1 min-w-[170px]">
                        {getDynamicDetails(inv).slice(0, 6).map(([label, value]) => (
                          <div key={label} className="flex items-baseline gap-1.5">
                            <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400 shrink-0">{label}</span>
                            <span className="text-[11px] font-semibold text-slate-700 truncate">{formatDetailValue(value)}</span>
                          </div>
                        ))}
                        {getDynamicDetails(inv).length === 0 && <span className="text-[11px] text-slate-400">No extra fields</span>}
                      </div>
                    </td>
                    <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedInvoice(inv);
                        }}
                        title="Show invoice details"
                        aria-label="Show invoice details"
                        className="p-1 text-[#155EEF] hover:text-[#080F24] hover:bg-[#EFF6FF] rounded-lg transition-colors"
                      >
                        <PanelRightOpen className="w-4 h-4" />
                      </button>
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
          <Pagination page={page} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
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

            {getDynamicDetails(selectedInvoice).length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">Additional Invoice Information</h4>
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  {getDynamicDetails(selectedInvoice).map(([label, value], index) => (
                    <div key={`${label}-${index}`} className="grid grid-cols-[minmax(110px,42%)_minmax(0,58%)] text-xs border-b border-slate-100 last:border-b-0">
                      <div className="px-3 py-2 bg-slate-50 text-slate-500 font-semibold">{label}</div>
                      <div className="px-3 py-2 text-slate-800 break-words">{formatDetailValue(value)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedInvoice.tables && selectedInvoice.tables.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">Extracted Tables</h4>
                <div className="space-y-2">
                  {selectedInvoice.tables.map((table, tableIndex) => (
                    <div key={tableIndex} className="rounded-xl border border-slate-200 overflow-hidden">
                      {Object.entries(table).map(([label, value], index) => (
                        <div key={`${label}-${index}`} className="grid grid-cols-[minmax(110px,42%)_minmax(0,58%)] text-xs border-b border-slate-100 last:border-b-0">
                          <div className="px-3 py-2 bg-slate-50 text-slate-500 font-semibold">{formatDetailLabel(label)}</div>
                          <div className="px-3 py-2 text-slate-800 break-words">{formatDetailValue(value)}</div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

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

      </div>}

      <ExportTableModal
        open={exportOpen}
        title="Invoice Register"
        subtitle="AI-extracted invoice records"
        columns={[
          { key: 'vendor', label: 'Vendor' },
          { key: 'invoiceNumber', label: 'Invoice Number' },
          { key: 'date', label: 'Date' },
          { key: 'dueDate', label: 'Due Date' },
          { key: 'currency', label: 'Currency' },
          { key: 'subtotal', label: 'Subtotal' },
          { key: 'tax', label: 'Tax' },
          { key: 'total', label: 'Total' },
          { key: 'confidence', label: 'Confidence' },
          { key: 'status', label: 'Status' },
          { key: 'additionalDetails', label: 'Additional Details' },
        ]}
        rows={filtered.map((invoice) => {
          const details = getDynamicDetails(invoice)
            .map(([label, value]) => `${label}: ${formatDetailValue(value)}`)
            .join(' · ');
          return {
            vendor: invoice.vendorName,
            invoiceNumber: invoice.invoiceNumber,
            date: invoice.issueDate,
            dueDate: invoice.dueDate,
            currency: invoice.currency,
            subtotal: invoice.subtotal,
            tax: invoice.taxAmount,
            total: invoice.totalAmount,
            confidence: `${invoice.confidenceScore}%`,
            status: invoice.status,
            additionalDetails: details,
          };
        })}
        onClose={() => setExportOpen(false)}
      />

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
                  {viewInvoice?.key_value_pairs && Object.keys(viewInvoice.key_value_pairs).length > 0 && (
                    <div>
                      <h5 className="text-xs font-bold text-slate-700 mb-2">Additional Invoice Information</h5>
                      <div className="rounded-xl border border-slate-200 overflow-hidden">
                        {Object.entries(viewInvoice.key_value_pairs).map(([label, value], index) => (
                          <div key={`${label}-${index}`} className="grid grid-cols-[minmax(110px,42%)_minmax(0,58%)] text-xs border-b border-slate-100 last:border-b-0">
                            <div className="px-3 py-2 bg-slate-50 text-slate-500 font-semibold">{formatDetailLabel(label)}</div>
                            <div className="px-3 py-2 text-slate-800 break-words">{formatDetailValue(value)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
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
