import React, { useState } from 'react';
import { useApp } from '../lib/store.jsx';
import { ConfirmModal } from '../components/Modal.jsx';
import { IconDownload, IconEdit, IconPlus, IconTrash } from '../components/Icons.jsx';
import { AY_MONTHS, EXPENSE_CATEGORIES, exportCSV, fmtDate, fmtINR, fmtINRShort } from '../lib/format.js';

export function ExpensesPage({ onAddExpense, onEditExpense }) {
  const { data, deleteExpense, toast } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [month, setMonth] = useState('all');
  const [delTarget, setDelTarget] = useState(null);

  const filtered = data.expenses.filter((e) => {
    if (category !== 'all' && e.category !== category) return false;
    if (month !== 'all' && !e.date.startsWith(month)) return false;
    const q = search.toLowerCase();
    return !q || `${e.vendor} ${e.description} ${e.category} ${e.ref}`.toLowerCase().includes(q);
  }).sort((a, b) => b.date.localeCompare(a.date));

  const totalExp = data.expenses.reduce((s, e) => s + e.amount, 0);
  const totalRev = data.payments.filter((p) => !p.voided).reduce((s, p) => s + p.amount, 0);
  const decExp = data.expenses.filter((e) => e.date.startsWith('2026-12')).reduce((s, e) => s + e.amount, 0);
  const byCat = EXPENSE_CATEGORIES.map((c, idx) => ({
    category: c,
    total: data.expenses.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0),
    color: `var(--chart-${(idx % 6) + 1})`,
  })).filter((x) => x.total > 0).sort((a, b) => b.total - a.total);
  const maxCat = Math.max(1, byCat[0]?.total || 1);

  return (
    <div className="stack">
      <div className="grid-4">
        <div className="card card-pad"><div className="fs-xs text-muted">Total Expenses</div><div className="fs-xl fw-700 tabular-nums">{fmtINR(totalExp)}</div></div>
        <div className="card card-pad"><div className="fs-xs text-muted">Dec 2026 Spend</div><div className="fs-xl fw-700 tabular-nums">{fmtINR(decExp)}</div></div>
        <div className="card card-pad"><div className="fs-xs text-muted">Net Surplus</div><div className={`fs-xl fw-700 tabular-nums ${totalRev - totalExp >= 0 ? 'text-success' : 'text-error'}`}>{fmtINR(totalRev - totalExp)}</div></div>
        <div className="card card-pad"><div className="fs-xs text-muted">Top Category</div><div className="fs-sm fw-700 truncate mt-1">{byCat[0]?.category || '—'}</div><div className="fs-xs text-muted tabular-nums">{fmtINR(byCat[0]?.total || 0)}</div></div>
      </div>

      <div className="grid-asymmetric-rev">
        <div className="card card-pad stack-sm">
          <h2 className="card-title">Spend by Category</h2>
          {byCat.map((c) => (
            <div key={c.category} className="stack-xs">
              <div className="row-between fs-xs"><span className="truncate">{c.category}</span><strong className="tabular-nums">{fmtINRShort(c.total)}</strong></div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${(c.total / maxCat) * 100}%`, background: c.color }} /></div>
            </div>
          ))}
        </div>

        <div className="card card-pad stack-sm">
          <div className="row-between">
            <h2 className="card-title">Expense Entries ({filtered.length})</h2>
            <div className="row">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
                exportCSV('wow-kids-expenses.csv', ['Date', 'Category', 'Vendor', 'Description', 'Mode', 'Ref', 'Recurring', 'Amount'],
                  filtered.map((e) => [e.date, e.category, e.vendor, e.description, e.mode, e.ref, e.recurring ? 'Yes' : 'No', e.amount]));
                toast('Exported wow-kids-expenses.csv', 'success');
              }}><IconDownload /><span>CSV</span></button>
              <button type="button" className="btn btn-primary btn-sm" onClick={onAddExpense}><IconPlus /><span>Add Expense</span></button>
            </div>
          </div>

          <div className="grid-3">
            <input className="input input-sm" type="search" placeholder="Search vendor, ref…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="select input-sm" value={category} onChange={(e) => setCategory(e.target.value)}><option value="all">All Categories</option>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            <select className="select input-sm" value={month} onChange={(e) => setMonth(e.target.value)}><option value="all">All Months</option>{AY_MONTHS.slice(0, 9).map((m) => <option key={m.key} value={m.key}>{m.label} 2026</option>)}</select>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Date</th><th>Category &amp; Vendor</th><th>Mode</th><th className="text-right">Amount</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.id}>
                    <td className="text-muted tabular-nums" style={{ whiteSpace: 'nowrap' }}>{fmtDate(e.date)}</td>
                    <td>
                      <div className="fw-600">{e.vendor} {e.recurring && <span className="badge badge-muted">Recurring</span>}</div>
                      <div className="fs-xs text-muted">{e.category} · {e.description}</div>
                    </td>
                    <td className="text-muted">{e.mode}</td>
                    <td className="text-right fw-700 tabular-nums">{fmtINR(e.amount)}</td>
                    <td className="text-right" style={{ whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn btn-ghost btn-icon" onClick={() => onEditExpense(e)}><IconEdit /></button>
                      <button type="button" className="btn btn-ghost btn-icon" onClick={() => setDelTarget(e)}><IconTrash /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {delTarget && (
        <ConfirmModal title="Delete Expense?" message={`Remove "${delTarget.vendor}" (${fmtINR(delTarget.amount)})?`} confirmLabel="Delete" onConfirm={() => deleteExpense(delTarget.id)} onClose={() => setDelTarget(null)} />
      )}
    </div>
  );
}
