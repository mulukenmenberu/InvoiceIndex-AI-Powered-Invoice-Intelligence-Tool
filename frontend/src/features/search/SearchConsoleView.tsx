import React, { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { api, InvoiceResponse } from '../../services/api';
import { SkeletonSearchResults } from '../../components/common/Skeleton';

export const SearchConsoleView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const runSearch = async (event?: React.FormEvent) => {
    event?.preventDefault();
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const response = await api.listInvoices(query.trim());
      setResults(response.items);
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Content-Based Search</h2>
        <p className="text-xs text-slate-500">Search extracted invoice fields and line items stored in DynamoDB.</p>
      </div>

      <form onSubmit={runSearch} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-brand-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search vendor, invoice number, VAT, SKU, or line-item text..."
            className="w-full pl-11 pr-28 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
          />
          <button type="submit" disabled={loading} className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold disabled:opacity-60">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
          </button>
        </div>
      </form>

      {loading && <SkeletonSearchResults />}

      {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">{error}</div>}

      {searched && !loading && !error && (
        <div className="space-y-3">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Found {results.length} matching documents</div>
          {results.length === 0 && <div className="bg-white p-6 rounded-2xl border border-slate-200 text-sm text-slate-500">No invoices matched this search.</div>}
          {results.map((item) => (
            <div key={item.invoice_id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200">
                    {item.status}
                  </span>
                  <h3 className="mt-2 text-sm font-extrabold text-slate-900">{item.vendor_name}</h3>
                  <span className="text-xs font-mono text-slate-500">{item.invoice_number}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-extrabold text-slate-900 block">{item.currency} {item.total_amount.toFixed(2)}</span>
                  <span className="text-[11px] text-slate-400">{item.issue_date || 'Date unavailable'}</span>
                </div>
              </div>
              {item.raw_summary && <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700">{item.raw_summary}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
