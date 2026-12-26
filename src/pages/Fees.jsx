import React, { useState } from 'react';
import { useApp } from '../lib/store.jsx';
import { ConfirmModal, StatusBadge } from '../components/Modal.jsx';
import { IconCheck, IconDownload, IconEdit, IconLayers, IconPlus, IconReceipt, IconTrash } from '../components/Icons.jsx';
import { BILLING_CYCLES, PAYMENT_MODES, exportCSV, fmtDate, fmtINR, invBalance, invDaysOverdue, invStatus } from '../lib/format.js';

export function FeesPage({ initialTab = 'invoices', onCollect, onBulkGenerate, onReceipt, onViewStudent, onEditInvoice }) {
  const { data, voidPayment, resolvePaymentClaim, toast } = useApp();
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [program, setProgram] = useState('all');
  const [cycle, setCycle] = useState('all');
  const [mode, setMode] = useState('all');
  const [voidTarget, setVoidTarget] = useState(null);

  const pendingClaims = data.paymentClaims.filter((c) => c.status === 'Pending');
  const totalBilled = data.invoices.reduce((s, i) => s + i.total, 0);
  const totalPaid = data.invoices.reduce((s, i) => s + i.paid, 0);
  const totalDue = Math.max(0, totalBilled - totalPaid);

  const invFiltered = data.invoices.filter((inv) => {
    const stu = data.students.find((s) => s.id === inv.studentId);
    if (!stu) return false;
    if (status !== 'all' && invStatus(inv) !== status) return false;
    if (program !== 'all' && stu.programId !== program) return false;
    if (cycle !== 'all' && inv.cycle !== cycle) return false;
    const q = search.toLowerCase();
    return !q || `${inv.invNo} ${inv.period} ${stu.name} ${stu.rollNo}`.toLowerCase().includes(q);
  }).sort((a, b) => b.dueDate.localeCompare(a.dueDate));

  const payFiltered = data.payments.filter((p) => {
    const stu = data.students.find((s) => s.id === p.studentId);
    if (!stu) return false;
    if (mode !== 'all' && p.mode !== mode) return false;
    const q = search.toLowerCase();
    return !q || `${p.receiptNo} ${p.reference} ${stu.name} ${stu.rollNo}`.toLowerCase().includes(q);
  }).sort((a, b) => b.date.localeCompare(a.date));

  const doExport = () => {
    if (tab === 'invoices') {
      exportCSV('wow-kids-invoices.csv',
        ['Invoice', 'Student', 'Period', 'Cycle', 'Due Date', 'Total', 'Paid', 'Balance', 'Status'],
        invFiltered.map((i) => [i.invNo, data.students.find((s) => s.id === i.studentId)?.name, i.period, i.cycle, i.dueDate, i.total, i.paid, invBalance(i), invStatus(i)]));
    } else {
      exportCSV('wow-kids-receipts.csv',
        ['Receipt', 'Date', 'Student', 'Mode', 'Reference', 'Amount', 'Source', 'Status'],
        payFiltered.map((p) => [p.receiptNo, p.date, data.students.find((s) => s.id === p.studentId)?.name, p.mode, p.reference, p.amount, p.source, p.voided ? 'Voided' : 'Valid']));
    }
    toast('CSV exported', 'success');
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div className="tabs-pill">
          <button type="button" className={`btn btn-sm ${tab === 'invoices' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('invoices')}>Invoices ({data.invoices.length})</button>
          <button type="button" className={`btn btn-sm ${tab === 'receipts' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('receipts')}>Receipts ({data.payments.length})</button>
          <button type="button" className={`btn btn-sm ${tab === 'claims' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('claims')}>
            UPI Claims {pendingClaims.length > 0 && <span className="badge badge-error">{pendingClaims.length}</span>}
          </button>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBulkGenerate}><IconLayers /><span>Bulk Generate</span></button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={doExport}><IconDownload /><span>CSV</span></button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onCollect(null, null)}><IconPlus /><span>Collect Fee</span></button>
        </div>
      </div>

      <div className="grid-3">
        <div className="card card-pad"><div className="fs-xs text-muted">Total Billed</div><div className="fs-xl fw-700 tabular-nums">{fmtINR(totalBilled)}</div></div>
        <div className="card card-pad"><div className="fs-xs text-muted">Collected</div><div className="fs-xl fw-700 tabular-nums text-success">{fmtINR(totalPaid)}</div></div>
        <div className="card card-pad"><div className="fs-xs text-muted">Balance Due</div><div className={`fs-xl fw-700 tabular-nums ${totalDue > 0 ? 'text-error' : 'text-success'}`}>{fmtINR(totalDue)}</div></div>
      </div>

      {tab !== 'claims' && (
        <div className="card card-pad grid-4">
          <input className="input input-sm" type="search" placeholder={tab === 'invoices' ? 'Search student, invoice #, period…' : 'Search receipt #, UTR, student…'} value={search} onChange={(e) => setSearch(e.target.value)} />
          {tab === 'invoices' ? (
            <>
              <select className="select input-sm" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All Statuses</option>{['Paid', 'Partial', 'Pending', 'Overdue'].map((s) => <option key={s}>{s}</option>)}</select>
              <select className="select input-sm" value={program} onChange={(e) => setProgram(e.target.value)}><option value="all">All Programs</option>{data.programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <select className="select input-sm" value={cycle} onChange={(e) => setCycle(e.target.value)}><option value="all">All Cycles</option>{BILLING_CYCLES.map((c) => <option key={c}>{c}</option>)}</select>
            </>
          ) : (
            <select className="select input-sm" value={mode} onChange={(e) => setMode(e.target.value)}><option value="all">All Modes</option>{PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}</select>
          )}
        </div>
      )}

      {tab === 'invoices' && (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Invoice / Period</th><th>Student</th><th>Due Date</th><th className="text-right">Total</th><th className="text-right">Balance</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {invFiltered.slice(0, 80).map((inv) => {
                  const stu = data.students.find((s) => s.id === inv.studentId);
                  const st = invStatus(inv);
                  const bal = invBalance(inv);
                  const lp = data.payments.find((p) => p.invoiceId === inv.id && !p.voided);
                  return (
                    <tr key={inv.id}>
                      <td><div className="fw-600">{inv.period}</div><div className="fs-xs text-muted tabular-nums">{inv.invNo} · {inv.cycle}</div></td>
                      <td>
                        <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 0, textAlign: 'left', flexDirection: 'column', alignItems: 'flex-start', gap: 1 }} onClick={() => onViewStudent(stu.id)}>
                          <span className="fw-600 text-fg">{stu.name}</span>
                          <span className="fs-xs text-muted">{stu.rollNo}</span>
                        </button>
                      </td>
                      <td className={`tabular-nums ${st === 'Overdue' ? 'text-error fw-600' : 'text-muted'}`}>{fmtDate(inv.dueDate)}{st === 'Overdue' && <div className="fs-xs">{invDaysOverdue(inv)}d late</div>}</td>
                      <td className="text-right fw-600 tabular-nums">{fmtINR(inv.total)}</td>
                      <td className={`text-right fw-700 tabular-nums ${bal > 0 ? (st === 'Overdue' ? 'text-error' : 'text-warning') : 'text-success'}`}>{fmtINR(bal)}</td>
                      <td><StatusBadge status={st} /></td>
                      <td className="text-right">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                          <button type="button" className="btn btn-ghost btn-icon" onClick={() => onEditInvoice(inv)} title="Edit / Waive"><IconEdit /></button>
                          {bal > 0 ? <button type="button" className="btn btn-primary btn-sm" onClick={() => onCollect(stu.id, inv.id)}>Collect</button> :
                            lp ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => onReceipt(lp.id)}><IconReceipt /><span>Receipt</span></button> : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'receipts' && (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Receipt #</th><th>Date</th><th>Student</th><th>Mode / Ref</th><th className="text-right">Amount</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {payFiltered.map((p) => {
                  const stu = data.students.find((s) => s.id === p.studentId);
                  return (
                    <tr key={p.id} className={p.voided ? 'row-voided' : ''}>
                      <td className="fw-600 tabular-nums">{p.receiptNo} {p.source === 'Parent Portal' && <span className="badge badge-primary">Portal</span>}</td>
                      <td className="text-muted tabular-nums">{fmtDate(p.date)}</td>
                      <td>{stu?.name}</td>
                      <td><div className="fw-500">{p.mode}</div><div className="fs-xs text-muted tabular-nums">{p.reference || '—'}</div></td>
                      <td className={`text-right fw-700 tabular-nums ${p.voided ? 'text-muted' : 'text-success'}`}>{fmtINR(p.amount)}</td>
                      <td className="text-right">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onReceipt(p.id)}><IconReceipt /><span>Receipt</span></button>
                          {!p.voided && <button type="button" className="btn btn-ghost btn-icon" onClick={() => setVoidTarget(p)} title="Void Receipt"><IconTrash /></button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'claims' && (
        <div className="card">
          <div className="card-header"><div><h2 className="card-title">Parent UPI Payment Claims</h2><p className="card-sub">Verify the UTR against your bank/UPI app before approving and issuing an official receipt</p></div></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Student / Period</th><th>UTR Reference</th><th className="text-right">Amount</th><th>Notes</th><th>Status</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {data.paymentClaims.length === 0 ? (
                  <tr><td colSpan={6} className="text-center text-muted" style={{ padding: 28 }}>No payment claims submitted yet.</td></tr>
                ) : data.paymentClaims.map((c) => {
                  const stu = data.students.find((s) => s.id === c.studentId);
                  const inv = data.invoices.find((i) => i.id === c.invoiceId);
                  return (
                    <tr key={c.id}>
                      <td><div className="fw-600">{stu?.name}</div><div className="fs-xs text-muted">{inv?.period}</div></td>
                      <td className="tabular-nums fw-600">{c.utrReference}</td>
                      <td className="text-right fw-700 tabular-nums">{fmtINR(c.amount)}</td>
                      <td className="fs-xs text-muted">{c.notes || '—'}</td>
                      <td><StatusBadge status={c.status} /></td>
                      <td className="text-right">
                        {c.status === 'Pending' ? (
                          <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => resolvePaymentClaim(c, false)}>Reject</button>
                            <button type="button" className="btn btn-success btn-sm" onClick={() => resolvePaymentClaim(c, true)}><IconCheck /><span>Approve &amp; Receipt</span></button>
                          </div>
                        ) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {voidTarget && (
        <ConfirmModal
          title="Void Payment Receipt?"
          message={`Void ${voidTarget.receiptNo} (${fmtINR(voidTarget.amount)})? This restores the balance back to the linked invoice.`}
          confirmLabel="Void Receipt"
          onConfirm={() => voidPayment(voidTarget)}
          onClose={() => setVoidTarget(null)}
        />
      )}
    </div>
  );
}
