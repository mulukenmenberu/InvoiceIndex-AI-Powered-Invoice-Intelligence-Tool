import React, { useEffect, useMemo, useState } from 'react';
import { Search, Receipt, ChevronDown, Download } from 'lucide-react';
import { ExportTableModal } from '../../components/common/ExportTableModal';
import { usePagination } from '../../hooks/usePagination';
import { Pagination } from '../../components/common/Pagination';
import { SkeletonMetricCards, SkeletonTable } from '../../components/common/Skeleton';
import { api, InvoiceResponse } from '../../services/api';

function formatAmount(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function effectiveTaxRate(invoice: InvoiceResponse): number | null {
  if (invoice.subtotal > 0) return (invoice.tax_amount / invoice.subtotal) * 100;
  if (invoice.total_amount > 0) return (invoice.tax_amount / invoice.total_amount) * 100;
  return null;
}

function taxTypeSummary(invoice: InvoiceResponse): string {
  if (invoice.tax_breakdowns && invoice.tax_breakdowns.length > 0) {
    const types = Array.from(new Set(invoice.tax_breakdowns.map((tax) => tax.tax_type)));
    return types.join(', ');
  }
  return invoice.tax_amount > 0 ? 'Tax' : '—';
}

export const TaxesView: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api.listInvoices().then((response) => {
      if (active) setInvoices(response.items);
    }).catch((error) => {
      if (active) setLoadError(error instanceof Error ? error.message : 'Unable to load tax data');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  // The vendor filter is passed through to the existing search Lambda as its
  // `vendor` query-string parameter whenever it is set.
  useEffect(() => {
    if (!vendorFilter) return;
    let active = true;
    api.listInvoices({ vendor: vendorFilter }).then((response) => {
      if (active) setInvoices(response.items);
    }).catch(() => {
      // Keep the previously loaded rows if the filtered query fails.
    });
    return () => { active = false; };
  }, [vendorFilter]);

  const processed = useMemo(() => invoices.filter((invoice) => invoice.status === 'PROCESSED'), [invoices]);

  const totals = useMemo(() => {
    const totalSubtotal = processed.reduce((sum, invoice) => sum + invoice.subtotal, 0);
    const totalTax = processed.reduce((sum, invoice) => sum + invoice.tax_amount, 0);
    const totalGross = processed.reduce((sum, invoice) => sum + invoice.total_amount, 0);
    const effectiveRate = totalSubtotal > 0 ? (totalTax / totalSubtotal) * 100 : 0;
    const byType = new Map<string, number>();
    for (const invoice of processed) {
      const breakdowns = invoice.tax_breakdowns && invoice.tax_breakdowns.length > 0
        ? invoice.tax_breakdowns
        : (invoice.tax_amount > 0 ? [{ tax_type: 'Tax', rate_percentage: 0, amount: invoice.tax_amount }] : []);
      for (const tax of breakdowns) {
        byType.set(tax.tax_type, (byType.get(tax.tax_type) || 0) + tax.amount);
      }
    }
    return { totalSubtotal, totalTax, totalGross, effectiveRate, byType: Array.from(byType.entries()).sort((a, b) => b[1] - a[1]) };
  }, [processed]);

  const visibleInvoices = useMemo(() => {
    if (!vendorFilter) return invoices;
    const needle = vendorFilter.toLowerCase();
    return invoices.filter((invoice) => invoice.vendor_name.toLowerCase().includes(needle));
  }, [invoices, vendorFilter]);
  const { paged: pagedTaxes, page, setPage, pageSize, setPageSize, totalPages, totalItems } = usePagination(visibleInvoices, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Taxes &amp; VAT</h2>
          <p className="text-xs text-slate-500">Tax amounts, rates, and VAT breakdowns extracted from your invoices</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              placeholder="Filter taxes by vendor..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:bg-white"
            />
          </div>
          <button
            onClick={() => setExportOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#D6E4FF] text-[#155EEF] text-xs font-bold hover:bg-[#EFF6FF] transition-colors flex items-center gap-2 shrink-0"
          >
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </div>

      {loading && (
        <>
          <SkeletonMetricCards count={4} />
          <SkeletonTable rows={6} columns={10} />
        </>
      )}
      {loadError && (
        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{loadError}</div>
      )}

      {!loading && !loadError && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                <Receipt className="w-3.5 h-3.5" /> Invoices with tax data
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{processed.length}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Total tax charged</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{totals.totalTax.toFixed(2)}</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Effective tax rate</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{totals.effectiveRate.toFixed(2)}%</div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Taxable subtotal</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{totals.totalSubtotal.toFixed(2)}</div>
            </div>
          </div>

          {totals.byType.length > 0 && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-3">Tax by type (VAT, GST, sales tax...)</div>
              <div className="flex flex-wrap gap-2">
                {totals.byType.map(([type, amount]) => (
                  <span key={type} className="px-3 py-1.5 rounded-full bg-brand-50 text-brand-800 border border-brand-200/60 text-xs font-bold">
                    {type}: {amount.toFixed(2)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-100">
                    <th className="px-4 py-3 font-bold">Vendor</th>
                    <th className="px-4 py-3 font-bold">Invoice</th>
                    <th className="px-4 py-3 font-bold">Date</th>
                    <th className="px-4 py-3 font-bold text-right">Subtotal</th>
                    <th className="px-4 py-3 font-bold text-right">Tax</th>
                    <th className="px-4 py-3 font-bold text-right">Rate</th>
                    <th className="px-4 py-3 font-bold text-right">Total</th>
                    <th className="px-4 py-3 font-bold">Type</th>
                    <th className="px-4 py-3 font-bold">Vendor tax ID</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {pagedTaxes.map((invoice) => {
                    const rate = effectiveTaxRate(invoice);
                    const isExpanded = expandedId === invoice.invoice_id;
                    return (
                      <React.Fragment key={invoice.invoice_id}>
                        <tr className="border-b border-slate-50 hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-semibold text-slate-800">{invoice.vendor_name}</td>
                          <td className="px-4 py-3 text-slate-600">{invoice.invoice_number}</td>
                          <td className="px-4 py-3 text-slate-600">{invoice.issue_date || '—'}</td>
                          <td className="px-4 py-3 text-right text-slate-700">{formatAmount(invoice.subtotal, invoice.currency)}</td>
                          <td className="px-4 py-3 text-right font-bold text-slate-900">{formatAmount(invoice.tax_amount, invoice.currency)}</td>
                          <td className="px-4 py-3 text-right text-slate-600">{rate === null ? '—' : `${rate.toFixed(2)}%`}</td>
                          <td className="px-4 py-3 text-right text-slate-700">{formatAmount(invoice.total_amount, invoice.currency)}</td>
                          <td className="px-4 py-3 text-slate-600">{taxTypeSummary(invoice)}</td>
                          <td className="px-4 py-3 text-slate-600">{invoice.vendor_tax_id || '—'}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => setExpandedId(isExpanded ? null : invoice.invoice_id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                              aria-label="Toggle tax breakdown"
                            >
                              <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-slate-50/60 border-b border-slate-100">
                            <td colSpan={10} className="px-4 py-3">
                              {invoice.tax_breakdowns && invoice.tax_breakdowns.length > 0 ? (
                                <div className="flex flex-wrap gap-3">
                                  {invoice.tax_breakdowns.map((tax, index) => (
                                    <span key={index} className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">
                                      {tax.tax_type} · {tax.rate_percentage.toFixed(2)}% · {formatAmount(tax.amount, invoice.currency)}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-500">
                                  {invoice.raw_summary || 'No tax breakdown was detected for this invoice.'}
                                </span>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {totalItems === 0 && (
                    <tr>
                      <td colSpan={10} className="px-4 py-8 text-center text-slate-400">No invoices with tax data yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
          </div>
        </>
      )}

      <ExportTableModal
        open={exportOpen}
        title="Taxes & VAT Register"
        subtitle="Tax amounts and extracted invoice tax details"
        columns={[
          { key: 'vendor', label: 'Vendor' },
          { key: 'invoice', label: 'Invoice' },
          { key: 'date', label: 'Date' },
          { key: 'subtotal', label: 'Subtotal' },
          { key: 'tax', label: 'Tax' },
          { key: 'rate', label: 'Rate' },
          { key: 'total', label: 'Total' },
          { key: 'type', label: 'Type' },
          { key: 'vendorTaxId', label: 'Vendor Tax ID' },
        ]}
        rows={visibleInvoices.map((invoice) => ({
          vendor: invoice.vendor_name,
          invoice: invoice.invoice_number,
          date: invoice.issue_date || '—',
          subtotal: formatAmount(invoice.subtotal, invoice.currency),
          tax: formatAmount(invoice.tax_amount, invoice.currency),
          rate: effectiveTaxRate(invoice) === null ? '—' : `${effectiveTaxRate(invoice)?.toFixed(2)}%`,
          total: formatAmount(invoice.total_amount, invoice.currency),
          type: taxTypeSummary(invoice),
          vendorTaxId: invoice.vendor_tax_id || '—',
        }))}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
};
