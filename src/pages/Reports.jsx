import React from 'react';
import { useApp } from '../lib/store.jsx';
import { IconDownload, IconPrinter, IconUpload } from '../components/Icons.jsx';
import { AY_MONTHS, TODAY, downloadFile, exportCSV, fmtINR } from '../lib/format.js';

export function ReportsPage() {
  const { data, importBackup, isSupabaseConfigured, toast } = useApp();
  const activePay = data.payments.filter((p) => !p.voided);

  const heads = [
    { label: 'Tuition Fees', amount: data.invoices.reduce((s, i) => s + (i.items.tuition || 0), 0), color: 'var(--chart-1)' },
    { label: 'Daycare Plans', amount: data.invoices.reduce((s, i) => s + (i.items.daycare || 0), 0), color: 'var(--chart-2)' },
    { label: 'Transport Routes', amount: data.invoices.reduce((s, i) => s + (i.items.transport || 0), 0), color: 'var(--chart-3)' },
    { label: 'Annual Kits & Activities', amount: data.invoices.reduce((s, i) => s + (i.items.activity || 0), 0), color: 'var(--chart-4)' },
    { label: 'Late Fees Applied', amount: data.invoices.reduce((s, i) => s + (i.items.lateFee || 0), 0), color: 'var(--chart-5)' },
  ];
  const totalConcessions = data.invoices.reduce((s, i) => s + (i.items.discount || 0), 0);
  const maxHead = Math.max(1, ...heads.map((h) => h.amount));

  let cum = 0;
  const pnl = AY_MONTHS.slice(0, 9).map((m) => {
    const inflow = activePay.filter((p) => p.date.startsWith(m.key)).reduce((s, p) => s + p.amount, 0);
    const exp = data.expenses.filter((e) => e.date.startsWith(m.key)).reduce((s, e) => s + e.amount, 0);
    const net = inflow - exp;
    cum += net;
    return { label: `${m.label} 2026`, inflow, exp, net, cum };
  });

  const progSummary = data.programs.map((p) => {
    const stus = data.students.filter((s) => s.programId === p.id);
    const ids = new Set(stus.map((s) => s.id));
    const invs = data.invoices.filter((i) => ids.has(i.studentId));
    const billed = invs.reduce((s, i) => s + i.total, 0);
    const paid = invs.reduce((s, i) => s + i.paid, 0);
    return { name: p.name, kids: stus.length, billed, paid, due: Math.max(0, billed - paid), pct: billed > 0 ? Math.round((paid / billed) * 100) : 0 };
  });

  const onRestore = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try { importBackup(JSON.parse(reader.result)); }
      catch (err) { toast(err.message || 'Invalid JSON backup', 'error'); }
    };
    reader.readAsText(file);
  };

  return (
    <div className="stack">
      <div className="card card-pad row-between no-print">
        <div>
          <h2 className="card-title">Exports &amp; Full Backup</h2>
          <p className="card-sub">Print reports, export CSV spreadsheets, or download a complete JSON backup</p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}><IconPrinter /><span>Print Report</span></button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
            exportCSV('wow-kids-pnl.csv', ['Month', 'Fee Inflow', 'Expenses', 'Net Surplus', 'Cumulative'],
              pnl.map((r) => [r.label, r.inflow, r.exp, r.net, r.cum]));
            toast('Exported wow-kids-pnl.csv', 'success');
          }}><IconDownload /><span>P&amp;L CSV</span></button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
            downloadFile(`wow-kids-backup-${TODAY}.json`, JSON.stringify(data, null, 2), 'application/json');
            toast('Backup JSON downloaded', 'success');
          }}><IconDownload /><span>Backup JSON</span></button>
          {!isSupabaseConfigured && (
            <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
              <IconUpload /><span>Restore JSON</span>
              <input type="file" accept=".json" style={{ display: 'none' }} onChange={onRestore} />
            </label>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card card-pad stack-sm">
          <div><h2 className="card-title">Billed Revenue by Fee Head</h2><p className="card-sub">Concessions granted: <strong className="text-success">{fmtINR(totalConcessions)}</strong></p></div>
          {heads.map((h) => (
            <div key={h.label} className="stack-xs">
              <div className="row-between fs-xs"><span className="fw-500">{h.label}</span><strong className="tabular-nums">{fmtINR(h.amount)}</strong></div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${(h.amount / maxHead) * 100}%`, background: h.color }} /></div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header"><h2 className="card-title">Program-wise Summary</h2></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Program</th><th className="text-right">Kids</th><th className="text-right">Billed</th><th className="text-right">Collected</th><th className="text-right">Due</th><th className="text-right">Rate</th></tr></thead>
              <tbody>
                {progSummary.map((pr) => (
                  <tr key={pr.name}>
                    <td className="fw-600">{pr.name}</td>
                    <td className="text-right tabular-nums">{pr.kids}</td>
                    <td className="text-right tabular-nums">{fmtINR(pr.billed)}</td>
                    <td className="text-right tabular-nums text-success">{fmtINR(pr.paid)}</td>
                    <td className={`text-right tabular-nums ${pr.due > 0 ? 'text-error' : 'text-muted'}`}>{fmtINR(pr.due)}</td>
                    <td className="text-right fw-700 tabular-nums">{pr.pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="card-title">Monthly Cashflow P&amp;L (Apr – Dec 2026)</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Month</th><th className="text-right">Fee Inflow</th><th className="text-right">Expenses</th><th className="text-right">Net Surplus</th><th className="text-right">Cumulative Net</th></tr></thead>
            <tbody>
              {pnl.map((r) => (
                <tr key={r.label}>
                  <td className="fw-500">{r.label}</td>
                  <td className="text-right tabular-nums text-success">{fmtINR(r.inflow)}</td>
                  <td className="text-right tabular-nums">{fmtINR(r.exp)}</td>
                  <td className={`text-right fw-600 tabular-nums ${r.net >= 0 ? 'text-success' : 'text-error'}`}>{fmtINR(r.net)}</td>
                  <td className="text-right fw-700 tabular-nums">{fmtINR(r.cum)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
