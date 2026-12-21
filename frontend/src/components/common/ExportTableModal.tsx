import React, { useMemo, useState } from 'react';
import { Check, Download, FileSpreadsheet, FileText, X } from 'lucide-react';

export interface ExportColumn {
  key: string;
  label: string;
}

interface ExportTableModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  columns: ExportColumn[];
  rows: Array<Record<string, unknown>>;
  onClose: () => void;
}

function escapeCsv(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export const ExportTableModal: React.FC<ExportTableModalProps> = ({
  open,
  title,
  subtitle,
  columns,
  rows,
  onClose,
}) => {
  const [enabledKeys, setEnabledKeys] = useState<string[]>(columns.map((column) => column.key));
  const [format, setFormat] = useState<'csv' | 'pdf'>('pdf');

  React.useEffect(() => {
    setEnabledKeys(columns.map((column) => column.key));
  }, [columns]);

  const enabledColumns = useMemo(
    () => columns.filter((column) => enabledKeys.includes(column.key)),
    [columns, enabledKeys],
  );

  if (!open) return null;

  const toggleColumn = (key: string) => {
    setEnabledKeys((current) => current.includes(key)
      ? current.filter((item) => item !== key)
      : [...current, key]);
  };

  const downloadCsv = () => {
    if (!enabledColumns.length) return;
    const header = enabledColumns.map((column) => escapeCsv(column.label)).join(',');
    const body = rows.map((row) => enabledColumns
      .map((column) => escapeCsv(displayValue(row[column.key])))
      .join(','));
    const blob = new Blob(['\ufeff', [header, ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'invoiceindex-export'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPdf = async () => {
    if (!enabledColumns.length) return;
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const doc = new jsPDF({ orientation: enabledColumns.length > 5 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    doc.setFillColor(8, 15, 36);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 78, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(title, 40, 38);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(219, 234, 254);
    doc.text(subtitle || 'InvoiceIndex export', 40, 58);

    autoTable(doc, {
      startY: 94,
      head: [enabledColumns.map((column) => column.label)],
      body: rows.map((row) => enabledColumns.map((column) => displayValue(row[column.key]))),
      styles: { fontSize: 8, textColor: [41, 51, 72], cellPadding: 7, lineColor: [214, 228, 255], lineWidth: 0.5 },
      headStyles: { fillColor: [21, 94, 239], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 40, right: 40 },
    });

    doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'invoiceindex-export'}.pdf`);
  };

  const exportSelected = () => format === 'csv' ? downloadCsv() : downloadPdf();

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/35 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-3xl border border-white/80 bg-white shadow-[0_30px_80px_-30px_rgba(21,94,239,0.45)] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#155EEF]">Export workspace</p>
            <h3 className="mt-1 text-lg font-extrabold text-[#080F24]">{title}</h3>
            {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100" aria-label="Close export preview">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] min-h-0 flex-1">
          <aside className="border-b lg:border-b-0 lg:border-r border-slate-100 p-5 bg-slate-50/50 overflow-y-auto">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Export format</p>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              <button onClick={() => setFormat('csv')} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs font-bold ${format === 'csv' ? 'bg-white border-[#2563EB] text-[#155EEF] shadow-sm' : 'border-slate-200 text-slate-600 bg-transparent'}`}>
                <FileSpreadsheet className="w-4 h-4" /> CSV
              </button>
              <button onClick={() => setFormat('pdf')} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs font-bold ${format === 'pdf' ? 'bg-white border-[#2563EB] text-[#155EEF] shadow-sm' : 'border-slate-200 text-slate-600 bg-transparent'}`}>
                <FileText className="w-4 h-4" /> PDF
              </button>
            </div>

            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-5 mb-3">Columns</p>
            <div className="space-y-1.5">
              {columns.map((column) => {
                const enabled = enabledKeys.includes(column.key);
                return (
                  <button key={column.key} onClick={() => toggleColumn(column.key)} className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-slate-700 hover:bg-white">
                    <span className="truncate">{column.label}</span>
                    <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${enabled ? 'bg-[#155EEF] border-[#155EEF] text-white' : 'border-slate-300 bg-white'}`}>
                      {enabled && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <main className="min-h-0 overflow-auto p-5 sm:p-7 bg-[linear-gradient(135deg,#f8fbff,#f1f5ff)]">
            <div className="mx-auto max-w-4xl bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="h-16 bg-[#080F24] px-5 flex items-center text-white">
                <div>
                  <p className="text-sm font-extrabold">{title}</p>
                  <p className="text-[10px] text-slate-300 mt-0.5">{subtitle || 'InvoiceIndex export'}</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-[#155EEF] text-white">
                      {enabledColumns.map((column) => <th key={column.key} className="text-left px-3 py-2.5 font-bold whitespace-nowrap">{column.label}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 8).map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-b border-slate-100">
                        {enabledColumns.map((column) => <td key={column.key} className="px-3 py-2.5 text-slate-700 whitespace-nowrap">{displayValue(row[column.key])}</td>)}
                      </tr>
                    ))}
                    {rows.length === 0 && <tr><td colSpan={Math.max(enabledColumns.length, 1)} className="px-3 py-10 text-center text-slate-400">No rows to export</td></tr>}
                  </tbody>
                </table>
              </div>
              {rows.length > 8 && <p className="px-4 py-2.5 text-[10px] text-slate-400 border-t border-slate-100">Preview shows 8 of {rows.length} rows</p>}
            </div>
          </main>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-white">
          <p className="text-xs text-slate-500">{enabledColumns.length} columns · {rows.length} rows</p>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50">Cancel</button>
            <button onClick={exportSelected} disabled={!enabledColumns.length || !rows.length} className="px-4 py-2.5 rounded-xl bg-[#080F24] text-white text-xs font-bold hover:bg-[#155EEF] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
              <Download className="w-3.5 h-3.5" /> Export {format.toUpperCase()}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
