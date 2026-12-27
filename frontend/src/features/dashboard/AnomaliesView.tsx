import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Copy, CalendarClock, BadgeDollarSign, TrendingUp, Calculator, Loader2, Receipt } from 'lucide-react';
import { api, InvoiceResponse } from '../../services/api';

function fmt(amount: number, currency = 'ETB') {
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return `${currency} ${amount.toFixed(2)}`; }
}

export const AnomaliesView: React.FC = () => {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.listInvoices().then((r) => { if (active) setInvoices(r.items); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const checks = useMemo(() => {
    const processed = invoices.filter((i) => i.status === 'PROCESSED');

    // 1. Duplicates (same vendor + invoice number)
    const dupMap = new Map<string, InvoiceResponse[]>();
    processed.forEach((i) => {
      const k = `${(i.vendor_name || '').toLowerCase()}|${(i.invoice_number || '').toLowerCase()}`;
      dupMap.set(k, [...(dupMap.get(k) || []), i]);
    });
    const duplicates = [...dupMap.values()].filter((g) => g.length > 1).flat();
    const duplicateRisk = duplicates.reduce((s, i) => s + i.total_amount, 0) / 2;

    // 2. Missing vendor tax ID
    const missingTin = processed.filter((i) => !i.vendor_tax_id || i.vendor_tax_id.trim() === '');
    const missingTinRisk = missingTin.reduce((s, i) => s + (i.tax_amount || 0), 0);

    // 3. Math error: extracted subtotal + tax ≠ total (tolerance 1 unit)
    const mathErrors = processed.filter((i) => {
      if (!i.subtotal || !i.total_amount) return false;
      const expected = (i.subtotal || 0) + (i.tax_amount || 0);
      return Math.abs(expected - i.total_amount) > 1;
    });
    const mathErrorRisk = mathErrors.reduce((s, i) => {
      const expected = (i.subtotal || 0) + (i.tax_amount || 0);
      return s + Math.abs(expected - i.total_amount);
    }, 0);

    // 4. Price drift: same vendor + same description, price rising > 5% month-over-month
    const byVendorItem = new Map<string, { date: string; unit_price: number; invoice: InvoiceResponse }[]>();
    processed.forEach((i) => {
      (i.line_items || []).forEach((li) => {
        if (!li.unit_price || li.unit_price <= 0) return;
        const k = `${(i.vendor_name || '').toLowerCase()}|${(li.description || '').toLowerCase().slice(0, 40)}`;
        const entry = { date: i.issue_date || '', unit_price: li.unit_price, invoice: i };
        byVendorItem.set(k, [...(byVendorItem.get(k) || []), entry]);
      });
    });
    const priceDriftInvoices = new Set<string>();
    let priceDriftRisk = 0;
    byVendorItem.forEach((entries) => {
      if (entries.length < 2) return;
      const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
      for (let idx = 1; idx < sorted.length; idx++) {
        const prev = sorted[idx - 1].unit_price;
        const curr = sorted[idx].unit_price;
        if (prev > 0 && (curr - prev) / prev > 0.05) {
          priceDriftInvoices.add(sorted[idx].invoice.invoice_id);
          priceDriftRisk += (curr - prev) * (sorted[idx].invoice.line_items?.find((l) => l.unit_price === curr)?.quantity ?? 1);
        }
      }
    });
    const priceDrift = processed.filter((i) => priceDriftInvoices.has(i.invoice_id));

    // 5. Low confidence
    const lowConfidence = processed.filter((i) => i.confidence_score < 95);

    // 6. Overdue
    const overdue = processed.filter((i) => i.due_date && new Date(i.due_date).getTime() < Date.now());

    const totalRisk = duplicateRisk + missingTinRisk + mathErrorRisk + priceDriftRisk;

    return { duplicates, missingTin, mathErrors, priceDrift, lowConfidence, overdue, duplicateRisk, missingTinRisk, mathErrorRisk, priceDriftRisk, totalRisk };
  }, [invoices]);

  const cards = [
    { label: 'Duplicate invoices', count: checks.duplicates.length / 2 | 0, risk: checks.duplicateRisk, icon: Copy, tone: 'text-rose-600 bg-rose-50 border-rose-200' },
    { label: 'Missing tax ID', count: checks.missingTin.length, risk: checks.missingTinRisk, icon: BadgeDollarSign, tone: 'text-amber-700 bg-amber-50 border-amber-200' },
    { label: 'Math errors', count: checks.mathErrors.length, risk: checks.mathErrorRisk, icon: Calculator, tone: 'text-orange-700 bg-orange-50 border-orange-200' },
    { label: 'Price drift >5%', count: checks.priceDrift.length, risk: checks.priceDriftRisk, icon: TrendingUp, tone: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
    { label: 'Low confidence', count: checks.lowConfidence.length, risk: 0, icon: AlertTriangle, tone: 'text-sky-700 bg-sky-50 border-sky-200' },
    { label: 'Potentially overdue', count: checks.overdue.length, risk: 0, icon: CalendarClock, tone: 'text-slate-700 bg-slate-50 border-slate-200' },
  ];

  if (loading) return (
    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-xs text-slate-500 flex items-center gap-2">
      <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />Scanning invoices for anomalies...
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Invoice Anomalies</h2>
          <p className="text-xs text-slate-500 mt-0.5">Rule-based checks across all processed invoice records.</p>
        </div>
        {checks.totalRisk > 0 && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200">
            <Receipt className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="text-xs font-bold text-rose-700">
              Total money at risk: {fmt(checks.totalRisk)}
            </span>
          </div>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${card.tone}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <p className="mt-3 text-xl font-extrabold text-slate-900">{card.count}</p>
              <p className="mt-0.5 text-[10px] font-semibold text-slate-500 leading-tight">{card.label}</p>
              {card.risk > 0 && <p className="mt-1 text-[10px] font-bold text-rose-600">{fmt(card.risk)}</p>}
            </div>
          );
        })}
      </div>

      {/* Detail panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        <Panel title="Duplicate invoices" icon={<Copy className="w-4 h-4 text-rose-600" />} empty="No duplicates detected.">
          {checks.duplicates.map((i) => (
            <Row key={i.invoice_id} primary={i.vendor_name} secondary={`${i.invoice_number} · ${fmt(i.total_amount, i.currency)}`} />
          ))}
        </Panel>

        <Panel title="Missing vendor tax ID" icon={<BadgeDollarSign className="w-4 h-4 text-amber-600" />}
          subtitle={checks.missingTin.length ? `Unclaimable VAT: ${fmt(checks.missingTinRisk)}` : ''}
          empty="All vendors have tax IDs.">
          {checks.missingTin.map((i) => (
            <Row key={i.invoice_id} primary={i.vendor_name} secondary={`${i.invoice_number} · ${fmt(i.total_amount, i.currency)}`} />
          ))}
        </Panel>

        <Panel title="Subtotal + tax ≠ total (math errors)" icon={<Calculator className="w-4 h-4 text-orange-600" />} empty="No math errors detected.">
          {checks.mathErrors.map((i) => {
            const expected = (i.subtotal || 0) + (i.tax_amount || 0);
            const diff = Math.abs(expected - i.total_amount);
            return (
              <Row key={i.invoice_id} primary={i.vendor_name}
                secondary={`${i.invoice_number} · printed ${fmt(i.total_amount, i.currency)} · expected ${fmt(expected, i.currency)} · off by ${fmt(diff, i.currency)}`} />
            );
          })}
        </Panel>

        <Panel title="Price drift >5% month-over-month" icon={<TrendingUp className="w-4 h-4 text-indigo-600" />}
          subtitle={checks.priceDrift.length ? `Extra spend: ${fmt(checks.priceDriftRisk)}` : ''}
          empty="No price drift detected.">
          {checks.priceDrift.map((i) => (
            <Row key={i.invoice_id} primary={i.vendor_name} secondary={`${i.invoice_number} · ${i.issue_date} · ${fmt(i.total_amount, i.currency)}`} />
          ))}
        </Panel>

      </div>
    </div>
  );
};

function Panel({ title, icon, subtitle, empty, children }: {
  title: string; icon: React.ReactNode; subtitle?: string; empty: string; children: React.ReactNode;
}) {
  const hasChildren = React.Children.count(children) > 0;
  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        </div>
        {subtitle && <span className="text-[10px] font-bold text-rose-600 ml-2 shrink-0">{subtitle}</span>}
      </div>
      {hasChildren ? children : <p className="text-xs text-slate-400">{empty}</p>}
    </section>
  );
}

function Row({ primary, secondary }: { primary: string; secondary: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 mb-2 text-xs">
      <p className="font-bold text-slate-800">{primary}</p>
      <p className="text-slate-500 mt-0.5 break-words">{secondary}</p>
    </div>
  );
}
