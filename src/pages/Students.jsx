import React, { useState } from 'react';
import { useApp } from '../lib/store.jsx';
import { StatusBadge } from '../components/Modal.jsx';
import { IconBus, IconDownload, IconEdit, IconEye, IconPlus, IconSun } from '../components/Icons.jsx';
import { BILLING_CYCLES, calcCycleBreakdown, exportCSV, fmtINR, studentSummary } from '../lib/format.js';

export function StudentsPage({ onAddStudent, onEditStudent, onViewStudent, onCollect }) {
  const { data, toast } = useApp();
  const [search, setSearch] = useState('');
  const [program, setProgram] = useState('all');
  const [cycle, setCycle] = useState('all');
  const [addon, setAddon] = useState('all');
  const [status, setStatus] = useState('Active');

  const filtered = data.students.filter((s) => {
    const q = search.toLowerCase();
    if (q && !`${s.name} ${s.rollNo} ${s.parentName} ${s.phone} ${s.email}`.toLowerCase().includes(q)) return false;
    if (program !== 'all' && s.programId !== program) return false;
    if (cycle !== 'all' && s.billingCycle !== cycle) return false;
    if (addon === 'transport' && s.transportId === 'none') return false;
    if (addon === 'daycare' && s.daycareId === 'none') return false;
    if (addon === 'both' && (s.transportId === 'none' || s.daycareId === 'none')) return false;
    if (status === 'Active' && s.status !== 'Active') return false;
    if (status === 'Archived' && s.status !== 'Archived') return false;
    if (['Paid', 'Partial', 'Pending', 'Overdue'].includes(status) && (s.status !== 'Active' || studentSummary(s.id, data.invoices).status !== status)) return false;
    return true;
  });

  const trCount = data.students.filter((s) => s.status === 'Active' && s.transportId !== 'none').length;
  const dcCount = data.students.filter((s) => s.status === 'Active' && s.daycareId !== 'none').length;

  const doExport = () => {
    exportCSV('wow-kids-students.csv',
      ['Roll No', 'Student', 'Program', 'Section', 'Cycle', 'Transport', 'Daycare', 'Parent', 'Phone', 'Email', 'Billed', 'Paid', 'Due', 'Status'],
      filtered.map((s) => {
        const sum = studentSummary(s.id, data.invoices);
        return [s.rollNo, s.name, data.programs.find((p) => p.id === s.programId)?.name, s.section, s.billingCycle,
          data.transportRoutes.find((t) => t.id === s.transportId)?.name,
          data.daycarePlans.find((d) => d.id === s.daycareId)?.name,
          s.parentName, s.phone, s.email, sum.billed, sum.paid, sum.due, s.status === 'Archived' ? 'Archived' : sum.status];
      })
    );
    toast('Exported wow-kids-students.csv', 'success');
  };

  return (
    <div className="stack">
      <div className="row-between">
        <div className="row-wrap">
          <span className="badge badge-muted">{data.students.filter((s) => s.status === 'Active').length} Active</span>
          {BILLING_CYCLES.map((c) => (
            <span key={c} className="badge badge-primary">{c}: {data.students.filter((s) => s.status === 'Active' && s.billingCycle === c).length}</span>
          ))}
          <span className="badge badge-warning"><IconBus /> Transport: {trCount}</span>
          <span className="badge badge-success"><IconSun /> Daycare: {dcCount}</span>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={doExport}><IconDownload /><span>CSV</span></button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onAddStudent}><IconPlus /><span>Add Student</span></button>
        </div>
      </div>

      <div className="card card-pad grid-5">
        <input className="input input-sm" type="search" placeholder="Search name, roll #, parent…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="select input-sm" value={program} onChange={(e) => setProgram(e.target.value)}>
          <option value="all">All Programs</option>
          {data.programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="select input-sm" value={cycle} onChange={(e) => setCycle(e.target.value)}>
          <option value="all">All Billing Cycles</option>
          {BILLING_CYCLES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="select input-sm" value={addon} onChange={(e) => setAddon(e.target.value)}>
          <option value="all">All Add-ons</option>
          <option value="transport">Has Transport</option>
          <option value="daycare">Has Daycare</option>
          <option value="both">Transport + Daycare</option>
        </select>
        <select className="select input-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="Active">All Active</option>
          <option value="Overdue">Overdue</option>
          <option value="Partial">Partial</option>
          <option value="Pending">Pending</option>
          <option value="Paid">Paid</option>
          <option value="Archived">Archived</option>
          <option value="all">All (incl. Archived)</option>
        </select>
      </div>

      {/* Desktop Table */}
      <div className="card desktop-only">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Program &amp; Cycle</th>
                <th>Add-ons</th>
                <th>Parent / Contact</th>
                <th className="text-right">Per Cycle</th>
                <th className="text-right">Balance Due</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center text-muted" style={{ padding: 28 }}>No students match your filters.</td></tr>
              ) : filtered.map((s) => {
                const sum = studentSummary(s.id, data.invoices);
                const est = calcCycleBreakdown(s, s.billingCycle, data.programs, data.transportRoutes, data.daycarePlans, false);
                const prog = data.programs.find((p) => p.id === s.programId);
                const tr = data.transportRoutes.find((t) => t.id === s.transportId);
                const dc = data.daycarePlans.find((d) => d.id === s.daycareId);
                return (
                  <tr key={s.id}>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 0, textAlign: 'left', flexDirection: 'column', alignItems: 'flex-start', gap: 1 }} onClick={() => onViewStudent(s.id)}>
                        <span className="fw-600 text-fg">{s.name}</span>
                        <span className="fs-xs text-muted tabular-nums">{s.rollNo} · Sec {s.section}</span>
                      </button>
                    </td>
                    <td><div className="fw-500">{prog?.name}</div><div className="fs-xs text-muted">{s.billingCycle}</div></td>
                    <td>
                      <div className="stack-xs" style={{ alignItems: 'flex-start' }}>
                        {s.transportId !== 'none' && <span className="badge badge-warning"><IconBus /> {tr?.name?.split('·')[0].trim()}</span>}
                        {s.daycareId !== 'none' && <span className="badge badge-success"><IconSun /> {dc?.name?.replace(' Care', '')}</span>}
                        {s.transportId === 'none' && s.daycareId === 'none' && <span className="fs-xs text-muted">Tuition only</span>}
                      </div>
                    </td>
                    <td><div className="fw-500">{s.parentName}</div><div className="fs-xs text-muted tabular-nums">+91 {s.phone}</div></td>
                    <td className="text-right tabular-nums"><div className="fw-600">{fmtINR(est.net)}</div>{est.discount > 0 && <div className="fs-xs text-success">-{fmtINR(est.discount)} conc.</div>}</td>
                    <td className={`text-right fw-700 tabular-nums ${sum.overdueAmt > 0 ? 'text-error' : sum.due > 0 ? 'text-warning' : 'text-success'}`}>{fmtINR(sum.due)}</td>
                    <td><StatusBadge status={s.status === 'Archived' ? 'Archived' : sum.status} /></td>
                    <td className="text-right">
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                        <button type="button" className="btn btn-ghost btn-icon" onClick={() => onViewStudent(s.id)} title="View Ledger"><IconEye /></button>
                        <button type="button" className="btn btn-ghost btn-icon" onClick={() => onEditStudent(s)} title="Edit"><IconEdit /></button>
                        {sum.due > 0 && s.status === 'Active' && <button type="button" className="btn btn-primary btn-sm" onClick={() => onCollect(s.id, null)}>Pay</button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="mobile-only stack-sm">
        {filtered.map((s) => {
          const sum = studentSummary(s.id, data.invoices);
          const prog = data.programs.find((p) => p.id === s.programId);
          return (
            <div key={s.id} className="card card-pad stack-xs">
              <div className="row-between">
                <div>
                  <button type="button" className="btn btn-ghost" style={{ padding: 0 }} onClick={() => onViewStudent(s.id)}><strong className="text-fg">{s.name}</strong></button>
                  <div className="fs-xs text-muted">{s.rollNo} · {prog?.name} · {s.billingCycle}</div>
                </div>
                <StatusBadge status={s.status === 'Archived' ? 'Archived' : sum.status} />
              </div>
              <div className="row-between mt-2" style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                <div><div className="fs-xs text-muted">Balance</div><div className={`fw-700 tabular-nums ${sum.overdueAmt > 0 ? 'text-error' : ''}`}>{fmtINR(sum.due)}</div></div>
                <div className="row">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onViewStudent(s.id)}>Ledger</button>
                  {sum.due > 0 && s.status === 'Active' && <button type="button" className="btn btn-primary btn-sm" onClick={() => onCollect(s.id, null)}>Collect</button>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
