import React, { useState } from 'react';
import { useApp } from '../lib/store.jsx';
import { IconCopy, IconMessage } from '../components/Icons.jsx';
import { fillTemplate, fmtDate, fmtINR, invBalance, invDaysOverdue } from '../lib/format.js';

export function OverduePage({ onCollect, onRemind, onNavigate }) {
  const { data, applyLateFees, saveTemplate, toast } = useApp();
  const [bucket, setBucket] = useState('all');
  const [tplId, setTplId] = useState(data.templates[1]?.id || data.templates[0]?.id);
  const tpl = data.templates.find((t) => t.id === tplId) || data.templates[0];
  const [draft, setDraft] = useState(tpl?.body || '');

  const overdue = data.invoices.filter((i) => invBalance(i) > 0 && i.dueDate < '2026-12-26');
  const b1 = overdue.filter((i) => invDaysOverdue(i) <= 15);
  const b2 = overdue.filter((i) => { const d = invDaysOverdue(i); return d > 15 && d <= 30; });
  const b3 = overdue.filter((i) => invDaysOverdue(i) > 30);
  const sum = (arr) => arr.reduce((s, i) => s + invBalance(i), 0);
  const shown = bucket === '1-15' ? b1 : bucket === '16-30' ? b2 : bucket === '31+' ? b3 : overdue;

  const sampleInv = shown[0] || overdue[0];
  const sampleStu = sampleInv ? data.students.find((s) => s.id === sampleInv.studentId) : data.students[0];
  const preview = fillTemplate(draft, {
    parent: sampleStu?.parentName || 'Parent',
    student: sampleStu?.name || 'Student',
    amount: sampleInv ? fmtINR(invBalance(sampleInv)) : '₹8,500',
    period: sampleInv?.period || 'Dec 2026',
    dueDate: sampleInv ? fmtDate(sampleInv.dueDate) : '05 Dec 2026',
    lateFee: fmtINR(sampleInv?.items.lateFee || data.settings.lateFeeAmount),
    school: `${data.settings.schoolName} ${data.settings.tagline}`,
    upiId: data.settings.upiId,
    receiptNo: `${data.settings.receiptPrefix}0071`,
  });

  const switchTpl = (t) => { setTplId(t.id); setDraft(t.body); };

  return (
    <div className="stack">
      <div className="grid-4">
        {[['all', 'All Overdue', overdue, 'var(--error)'], ['1-15', '1–15 Days Late', b1, 'var(--warning)'], ['16-30', '16–30 Days Late', b2, 'var(--chart-3)'], ['31+', '31+ Days Late', b3, 'var(--error)']].map(([id, label, arr, color]) => (
          <button key={id} type="button" onClick={() => setBucket(id)} className="card card-pad text-left" style={{ cursor: 'pointer', borderColor: bucket === id ? color : undefined, boxShadow: bucket === id ? `0 0 0 2px color-mix(in srgb, ${color} 28%, transparent)` : undefined }}>
            <div className="fs-xs text-muted">{label}</div>
            <div className="fs-xl fw-700 tabular-nums mt-1" style={{ color }}>{fmtINR(sum(arr))}</div>
            <div className="fs-xs text-muted">{arr.length} invoice{arr.length === 1 ? '' : 's'}</div>
          </button>
        ))}
      </div>

      <div className="card card-pad row-between">
        <div>
          <div className="fw-600 fs-base">Late Fee Policy</div>
          <div className="fs-xs text-muted">Grace: <strong>{data.settings.graceDays} days</strong> · Charge: <strong>{fmtINR(data.settings.lateFeeAmount)} {data.settings.lateFeeType === 'per_day' ? 'per day' : 'flat per invoice'}</strong></div>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('structure')}>Configure Policy</button>
          <button type="button" className="btn btn-danger btn-sm" onClick={applyLateFees}>Apply Late Fees</button>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="card-title">Overdue Invoices ({shown.length})</h2></div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Student / Parent</th><th>Period</th><th>Aging</th><th className="text-right">Late Fee</th><th className="text-right">Balance</th><th>Last Reminded</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {shown.length === 0 ? <tr><td colSpan={7} className="text-center text-muted" style={{ padding: 28 }}>No overdue invoices in this bucket!</td></tr> :
                [...shown].sort((a, b) => invDaysOverdue(b) - invDaysOverdue(a)).map((inv) => {
                  const stu = data.students.find((s) => s.id === inv.studentId);
                  return (
                    <tr key={inv.id}>
                      <td><div className="fw-600">{stu?.name}</div><div className="fs-xs text-muted">{stu?.parentName} · +91 {stu?.phone}</div></td>
                      <td>{inv.period}</td>
                      <td><div>{fmtDate(inv.dueDate)}</div><span className="badge badge-error">{invDaysOverdue(inv)} days late</span></td>
                      <td className="text-right tabular-nums text-muted">{inv.items.lateFee ? fmtINR(inv.items.lateFee) : '—'}</td>
                      <td className="text-right fw-700 text-error tabular-nums">{fmtINR(invBalance(inv))}</td>
                      <td className="fs-xs text-muted">{inv.lastReminder ? fmtDate(inv.lastReminder) : 'Not yet'}</td>
                      <td className="text-right">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                          <button type="button" className="btn btn-success btn-sm" onClick={() => onRemind(stu.id, inv.id)}><IconMessage /><span>WhatsApp</span></button>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => onCollect(stu.id, inv.id)}>Collect</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card card-pad stack">
        <div className="row-between">
          <div>
            <h2 className="card-title">WhatsApp &amp; SMS Templates</h2>
            <p className="card-sub">Variables: {'{parent}'}, {'{student}'}, {'{amount}'}, {'{period}'}, {'{dueDate}'}, {'{lateFee}'}, {'{upiId}'}, {'{school}'}</p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => saveTemplate(tpl.id, draft)}>Save Template</button>
        </div>
        <div className="grid-2">
          <div className="stack-sm">
            <div className="row-wrap">{data.templates.map((t) => <button key={t.id} type="button" className={`btn btn-sm ${t.id === tpl.id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => switchTpl(t)}>{t.name}</button>)}</div>
            <textarea className="textarea" rows={5} value={draft} onChange={(e) => setDraft(e.target.value)} />
          </div>
          <div className="sub-box stack-sm" style={{ justifyContent: 'space-between' }}>
            <div>
              <div className="fs-xs fw-700 text-muted mb-2" style={{ textTransform: 'uppercase' }}>Live Preview ({sampleStu?.name || 'Sample'})</div>
              <p className="fs-xs" style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>{preview}</p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { navigator.clipboard?.writeText(preview); toast('Preview copied', 'success'); }}><IconCopy /><span>Copy Preview</span></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
