import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { ExportTableModal } from '../../components/common/ExportTableModal';
import { SkeletonMetricCards, SkeletonTable } from '../../components/common/Skeleton';
import { api, InvoiceResponse } from '../../services/api';
import { 
  FileText, 
  Search, 
  UploadCloud, 
  CheckCircle2, 
  DollarSign, 
  ArrowRight
} from 'lucide-react';

interface OverviewViewProps {
  onNavigateInvoices: () => void;
  onNavigateSearch: () => void;
  onOpenUpload: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  onNavigateInvoices,
  onNavigateSearch,
  onOpenUpload,
}) => {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [exportOpen, setExportOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.listInvoices().then((response) => {
      if (active) setInvoices(response.items);
    }).catch((loadError) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load dashboard data');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false };
  }, []);

  const processed = invoices.filter((invoice) => invoice.status === 'PROCESSED');
  const totalValue = processed.reduce((sum, invoice) => sum + (invoice.total_amount || 0), 0);
  const averageConfidence = processed.length
    ? processed.reduce((sum, invoice) => sum + (invoice.confidence_score || 0), 0) / processed.length
    : 0;
  const stats = [
    { label: 'Total Invoices', value: invoices.length.toLocaleString(), change: `${processed.length} processed`, icon: FileText, color: 'text-brand-600', bg: 'bg-brand-50' },
    { label: 'Total Value Indexed', value: totalValue.toLocaleString(undefined, { style: 'currency', currency: 'USD' }), change: 'From processed invoices', icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Extraction Accuracy', value: `${averageConfidence.toFixed(1)}%`, change: 'Amazon Bedrock AI', icon: CheckCircle2, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Uploaded Documents', value: invoices.length.toLocaleString(), change: 'Stored in private S3', icon: Search, color: 'text-[#155EEF]', bg: 'bg-[#EFF6FF]' },
  ];

  const recentInvoices = invoices.slice(0, 5);

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/90 bg-white/65 p-6 sm:p-8 text-[#080F24] shadow-[0_18px_50px_-24px_rgba(21,94,239,0.35)] backdrop-blur-xl before:absolute before:-inset-20 before:-z-10 before:bg-[radial-gradient(circle_at_18%_22%,rgba(96,165,250,0.24),transparent_28%),radial-gradient(circle_at_78%_72%,rgba(79,70,229,0.12),transparent_32%),linear-gradient(135deg,rgba(255,255,255,0.96),rgba(239,246,255,0.72))]">
        <div className="absolute inset-0 pointer-events-none rounded-3xl border border-[#D6E4FF]/70" />
        <div className="relative z-10 max-w-xl">
          <span className="text-xs font-bold text-[#155EEF] uppercase tracking-wider mb-2 block">
            Workspace Intelligence
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#080F24]">
            Welcome to InvoiceIndex
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#52617A] leading-relaxed">
            Your document indexing pipeline is operating normally. Upload PDF or image invoices to trigger zero-template extraction and full-content search.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={onOpenUpload}
              className="px-4 py-2 rounded-xl bg-[#155EEF] text-white text-xs font-bold shadow-sm shadow-[#155EEF]/20 hover:bg-[#2563EB] transition-colors flex items-center gap-1.5"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload New Invoice</span>
            </button>
            <button
              onClick={onNavigateSearch}
              className="px-4 py-2 rounded-xl bg-white/70 text-[#080F24] text-xs font-semibold border border-[#D6E4FF] hover:bg-[#EFF6FF] hover:border-[#2563EB] transition-colors flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Query Line Items</span>
            </button>
          </div>
        </div>
      </div>

      {loading && (
        <>
          <SkeletonMetricCards />
          <SkeletonTable rows={5} columns={5} />
        </>
      )}
      {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{error}</div>}

      {!loading && (
        <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">{s.label}</span>
                <div className={`w-8 h-8 rounded-xl ${s.bg} ${s.color} flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{s.value}</div>
              <div className="text-[11px] font-medium text-slate-400 mt-1">{s.change}</div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Invoice Ingests</h3>
            <p className="text-xs text-slate-400">Processed by Amazon Bedrock extraction pipeline</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setExportOpen(true)}
              className="text-xs font-semibold text-[#155EEF] hover:text-[#080F24] flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[#EFF6FF]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            <button
              onClick={onNavigateInvoices}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="p-3.5">Vendor</th>
                <th className="p-3.5">Invoice Number</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5 text-right">Amount</th>
                <th className="p-3.5 text-center">AI Extraction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentInvoices.map((inv) => (
                <tr key={inv.invoice_id} className="hover:bg-slate-50/60">
                  <td className="p-3.5 font-bold text-slate-800">{inv.vendor_name}</td>
                  <td className="p-3.5 font-mono text-slate-600">{inv.invoice_number}</td>
                  <td className="p-3.5 text-slate-500">{inv.issue_date || 'Pending'}</td>
                  <td className="p-3.5 text-right font-mono font-bold text-slate-900">{inv.currency} {inv.total_amount.toFixed(2)}</td>
                  <td className="p-3.5 text-center">
                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${inv.status === 'PROCESSED' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-slate-600 bg-slate-50 border-slate-200'}`}>
                      {inv.status === 'PROCESSED' && <CheckCircle2 className="w-3 h-3" />}
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}

      <ExportTableModal
        open={exportOpen}
        title="Recent Invoice Ingests"
        subtitle="Workspace dashboard export"
        columns={[
          { key: 'vendor', label: 'Vendor' },
          { key: 'invoiceNumber', label: 'Invoice Number' },
          { key: 'date', label: 'Date' },
          { key: 'amount', label: 'Amount' },
          { key: 'status', label: 'AI Extraction' },
        ]}
        rows={recentInvoices.map((invoice) => ({
          vendor: invoice.vendor_name,
          invoiceNumber: invoice.invoice_number,
          date: invoice.issue_date || 'Pending',
          amount: `${invoice.currency} ${invoice.total_amount.toFixed(2)}`,
          status: invoice.status,
        }))}
        onClose={() => setExportOpen(false)}
      />

    </div>
  );
};
