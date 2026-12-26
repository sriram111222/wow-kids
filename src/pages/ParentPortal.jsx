import React, { useState } from 'react';
import { useApp } from '../lib/store.jsx';
import { StatusBadge } from '../components/Modal.jsx';
import { BrandLogo, IconReceipt } from '../components/Icons.jsx';
import { fmtDate, fmtINR, invBalance, invStatus, studentSummary } from '../lib/format.js';

export function ParentPortalPage({ onReceipt, onPayClaim }) {
  const { data, profile, isStaff, toast } = useApp();
  const visibleStudents = isStaff
    ? data.students
    : data.students.filter((s) => s.email && profile?.email && s.email.toLowerCase() === profile.email.toLowerCase());

  const [selectedId, setSelectedId] = useState(visibleStudents[0]?.id || '');
  const [query, setQuery] = useState('');
  const stu = visibleStudents.find((s) => s.id === selectedId) || visibleStudents[0];

  if (!stu) {
    return (
      <div className="card card-pad stack-sm text-center" style={{ maxWidth: 520, margin: '24px auto' }}>
        <div className="brand-mark" style={{ margin: '0 auto' }}><BrandLogo size={26} /></div>
        <h2 style={{ margin: 0 }}>No Child Linked Yet</h2>
        <p className="fs-sm text-muted">No student profile matches your email (<strong>{profile?.email}</strong>). Please ask {data.settings.schoolName} office ({data.settings.phone}) to add this email to your child&apos;s profile.</p>
      </div>
    );
  }

  const sum = studentSummary(stu.id, data.invoices);
  const prog = data.programs.find((p) => p.id === stu.programId);
  const tr = data.transportRoutes.find((t) => t.id === stu.transportId);
  const dc = data.daycarePlans.find((d) => d.id === stu.daycareId);
  const invs = [...sum.invoices].sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const pendingInvs = invs.filter((i) => invBalance(i) > 0);
  const pays = data.payments.filter((p) => p.studentId === stu.id && !p.voided).sort((a, b) => b.date.localeCompare(a.date));
  const myClaims = data.paymentClaims.filter((c) => c.studentId === stu.id);

  const onLookup = (e) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    const match = visibleStudents.find((s) => s.rollNo.toLowerCase() === q || s.phone.includes(q.replace(/\D/g, '')) || s.name.toLowerCase().includes(q));
    if (match) setSelectedId(match.id);
    else toast('No matching student found', 'warning');
  };

  return (
    <div className="stack" style={{ maxWidth: 880, margin: '0 auto' }}>
      {(isStaff || visibleStudents.length > 1) && (
        <div className="card card-pad stack-sm">
          <div className="row-between">
            <span className="badge badge-primary">{isStaff ? 'Parent Portal Preview' : 'Your Enrolled Children'}</span>
            {isStaff && <span className="fs-xs text-muted">Parents only see children linked to their sign-in email</span>}
          </div>
          {isStaff && (
            <form className="row" onSubmit={onLookup}>
              <input className="input input-sm" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find by Roll No. (WK-101) or Mobile" />
              <button type="submit" className="btn btn-primary btn-sm">Find</button>
            </form>
          )}
          <div className="row-wrap">
            {visibleStudents.slice(0, 6).map((s) => (
              <button key={s.id} type="button" className={`btn btn-sm ${s.id === stu.id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSelectedId(s.id)}>{s.rollNo} · {s.name.split(' ')[0]}</button>
            ))}
          </div>
        </div>
      )}

      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="card-pad row-between" style={{ background: 'color-mix(in srgb, var(--primary) 8%, var(--card))', borderBottom: '1px solid var(--border)' }}>
          <div className="row" style={{ gap: 14 }}>
            <div className="brand-mark" style={{ width: 48, height: 48, background: 'var(--card)' }}><BrandLogo size={28} /></div>
            <div>
              <div className="fs-xs text-muted">{data.settings.schoolName} {data.settings.tagline}</div>
              <h2 style={{ margin: '2px 0', fontSize: '1.25rem' }}>{stu.name}</h2>
              <div className="fs-xs text-muted">{stu.rollNo} · {prog?.name} (Sec {stu.section}) · {stu.billingCycle} Cycle</div>
            </div>
          </div>
          <div className="text-right">
            <div className="fs-xs text-muted">Current Balance Due</div>
            <div className={`fs-2xl fw-700 tabular-nums ${sum.overdueAmt > 0 ? 'text-error' : sum.due > 0 ? 'text-warning' : 'text-success'}`}>{fmtINR(sum.due)}</div>
            {pendingInvs[0] ? (
              <button type="button" className="btn btn-primary btn-sm mt-1" onClick={() => onPayClaim(stu, pendingInvs[0])}>Pay via UPI</button>
            ) : (
              <span className="badge badge-success mt-1">All Paid Up!</span>
            )}
          </div>
        </div>

        <div className="card-pad grid-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="sub-box"><div className="fs-xs text-muted">Total Paid ({data.settings.academicYear})</div><div className="fs-lg fw-700 tabular-nums text-success">{fmtINR(sum.paid)}</div></div>
          <div className="sub-box"><div className="fs-xs text-muted">Transport Add-on</div><div className="fw-600 fs-sm truncate">{tr?.id === 'none' ? 'Self Drop' : tr?.name}</div><div className="fs-xs text-muted">{tr?.monthlyFee ? `${fmtINR(tr.monthlyFee)}/mo` : 'Not opted'}</div></div>
          <div className="sub-box"><div className="fs-xs text-muted">Daycare Add-on</div><div className="fw-600 fs-sm truncate">{dc?.id === 'none' ? 'Not opted' : dc?.name}</div><div className="fs-xs text-muted">{dc?.monthlyFee ? `${fmtINR(dc.monthlyFee)}/mo` : 'Regular hours'}</div></div>
        </div>

        {myClaims.length > 0 && (
          <div className="card-pad" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="fs-xs fw-700 text-muted mb-2" style={{ textTransform: 'uppercase' }}>Submitted UPI Claims</div>
            <div className="stack-xs">
              {myClaims.map((c) => (
                <div key={c.id} className="sub-box row-between fs-xs">
                  <span>UTR: <strong>{c.utrReference}</strong> · {fmtINR(c.amount)}</span>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card-pad stack-sm">
          <h3 className="card-title">Fee Schedule &amp; Receipts</h3>
          <div className="card" style={{ padding: '0 12px' }}>
            <div className="list-divide">
              {invs.map((inv) => {
                const bal = invBalance(inv);
                const lp = pays.find((p) => p.invoiceId === inv.id);
                return (
                  <div key={inv.id} className="list-item fs-xs">
                    <div>
                      <div className="fw-600">{inv.period}</div>
                      <div className="text-muted">Due {fmtDate(inv.dueDate)} · Total {fmtINR(inv.total)} · Paid {fmtINR(inv.paid)}</div>
                    </div>
                    <div className="row-wrap">
                      <StatusBadge status={invStatus(inv)} />
                      {bal > 0 ? <button type="button" className="btn btn-primary btn-sm" onClick={() => onPayClaim(stu, inv)}>Pay {fmtINR(bal)}</button> :
                        lp ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => onReceipt(lp.id)}><IconReceipt /><span>Receipt</span></button> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card-pad row-between fs-xs text-muted" style={{ background: 'var(--content)', borderTop: '1px solid var(--border)' }}>
          <span>Need help? {data.settings.schoolName} Desk: <strong className="text-fg">{data.settings.phone}</strong></span>
          <span>{data.settings.officeHours}</span>
        </div>
      </div>
    </div>
  );
}
