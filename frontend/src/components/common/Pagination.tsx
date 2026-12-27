import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPage: (p: number) => void;
  onPageSize: (n: number) => void;
  pageSizeOptions?: number[];
}

export const Pagination: React.FC<Props> = ({
  page, totalPages, totalItems, pageSize, onPage, onPageSize,
  pageSizeOptions = [5, 10, 25],
}) => {
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  return (
    <div className="flex items-center justify-between gap-3 px-1 pt-3 text-xs text-slate-500 flex-wrap">
      <span>{totalItems === 0 ? 'No results' : `${start}–${end} of ${totalItems}`}</span>
      <div className="flex items-center gap-2">
        <label className="font-semibold">Rows</label>
        <select
          value={pageSize}
          onChange={(e) => onPageSize(Number(e.target.value))}
          className="border border-slate-200 rounded-lg px-2 py-1 bg-white text-xs font-semibold text-slate-700 focus:outline-none"
        >
          {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <button
          onClick={() => onPage(page - 1)} disabled={page <= 1}
          className="p-1 rounded-lg border border-slate-200 disabled:opacity-30 hover:bg-slate-50"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="font-semibold">{page} / {totalPages}</span>
        <button
          onClick={() => onPage(page + 1)} disabled={page >= totalPages}
          className="p-1 rounded-lg border border-slate-200 disabled:opacity-30 hover:bg-slate-50"
          aria-label="Next page"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
