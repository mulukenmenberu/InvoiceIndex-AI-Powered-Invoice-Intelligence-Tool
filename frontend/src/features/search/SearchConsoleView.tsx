import React, { useEffect, useRef, useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { api, InvoiceResponse } from '../../services/api';
import { SkeletonSearchResults } from '../../components/common/Skeleton';

export const SearchConsoleView: React.FC = () => {
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('search') || '');
  const [results, setResults] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const runSearch = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const normalized = query.trim();
    if (normalized.length > 0 && normalized.length < 3) return;

    const currentRequest = ++requestId.current;
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const response = await api.listInvoices(normalized);
      if (currentRequest === requestId.current) setResults(response.items);
    } catch (searchError) {
      if (currentRequest === requestId.current) {
        setError(searchError instanceof Error ? searchError.message : 'Search failed');
        setResults([]);
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (query.trim().length >= 3) {
      const params = new URLSearchParams(window.location.search);
      params.set('search', query.trim());
      window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
    }

    if (query.trim().length < 3) {
      setSearched(false);
      setResults([]);
      setError('');
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      void runSearch();
    }, 350);

    return () => window.clearTimeout(timer);
  }, [query]);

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
            onBlur={() => {
              if (query.trim().length >= 3) void runSearch();
            }}
            placeholder="Search vendor, invoice number, VAT, SKU, or line-item text..."
            className="w-full pl-11 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {loading && <Loader2 className="w-4 h-4 animate-spin text-[#155EEF]" />}
          </div>
          <button type="submit" disabled={loading} className="sr-only">
            Search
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
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"><p className="text-[9px] font-bold uppercase text-slate-400">Date</p><p className="mt-1 text-xs font-bold text-slate-700">{item.issue_date || '—'}</p></div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"><p className="text-[9px] font-bold uppercase text-slate-400">Due</p><p className="mt-1 text-xs font-bold text-slate-700">{item.due_date || '—'}</p></div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"><p className="text-[9px] font-bold uppercase text-slate-400">Tax</p><p className="mt-1 text-xs font-bold text-slate-700">{item.currency} {item.tax_amount.toFixed(2)}</p></div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"><p className="text-[9px] font-bold uppercase text-slate-400">Confidence</p><p className="mt-1 text-xs font-bold text-emerald-700">{item.confidence_score.toFixed(1)}%</p></div>
              </div>
              {item.line_items && item.line_items.length > 0 && (
                <div className="mt-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-2">Line Items</p>
                  <div className="space-y-1.5">
                    {item.line_items.slice(0, 4).map((lineItem, index) => (
                      <div key={`${lineItem.description}-${index}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs">
                        <div className="min-w-0"><p className="font-semibold text-slate-700 truncate">{lineItem.description}</p>{lineItem.sku && <p className="text-[10px] text-slate-400 mt-0.5">SKU: {lineItem.sku}</p>}</div>
                        <p className="font-extrabold text-slate-900 shrink-0">{item.currency} {lineItem.amount.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {item.key_value_pairs && Object.keys(item.key_value_pairs).length > 0 && (
                <div className="mt-3 rounded-xl border border-slate-100 overflow-hidden">
                  {Object.entries(item.key_value_pairs).slice(0, 6).map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[40%_60%] text-xs border-b border-slate-100 last:border-b-0">
                      <div className="px-3 py-2 bg-slate-50 text-slate-500 font-semibold">{label}</div>
                      <div className="px-3 py-2 text-slate-800 break-words">{typeof value === 'object' ? JSON.stringify(value) : String(value)}</div>
                    </div>
                  ))}
                </div>
              )}
              {item.raw_summary && <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700">{item.raw_summary}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
