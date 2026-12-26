import React from 'react';
import { useApp } from '../lib/store.jsx';
import { RevenueExpenseChart, PaymentModeDonut, ProgressRing } from '../components/Charts.jsx';
import { IconMessage, IconReceipt } from '../components/Icons.jsx';
import { AY_MONTHS, PAYMENT_MODES, TODAY, fmtDate, fmtINR, fmtINRShort, invBalance, studentSummary } from '../lib/format.js';

export function OverviewPage({ onNavigate, onCollect, onReceipt, onRemind }) {
  const { data } = useApp();
  const activePayments = data.payments.filter((p) => !p.voided);
  const totalCollected = activePayments.reduce((s, p) => s + p.amount, 0);
  const totalBilled = data.invoices.reduce((s, i) => s + i.total, 0);
  const totalPending = data.invoices.reduce((s, i) => s + invBalance(i), 0);
  const overdueInvs = data.invoices.filter((i) => invBalance(i) > 0 && i.dueDate < TODAY);
  const totalOverdue = overdueInvs.reduce((s, i) => s + invBalance(i), 0);
  const overdueKids = new Set(overdueInvs.map((i) => i.studentId)).size;
  const totalExpenses = data.expenses.reduce((s, e) => s + e.amount, 0);
  const netSurplus = totalCollected - totalExpenses;
  const rate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;
  const pendingClaims = data.paymentClaims.filter((c) => c.status === 'Pending').length;

  const monthlyData = AY_MONTHS.slice(0, 9).map((m) => ({
    label: m.label,
    rev: activePayments.filter((p) => p.date.startsWith(m.key)).reduce((s, p) => s + p.amount, 0),
    exp: data.expenses.filter((e) => e.date.startsWith(m.key)).reduce((s, e) => s + e.amount, 0),
  }));

  const modeTotals = PAYMENT_MODES.map((m, idx) => ({
    mode: m,
    value: activePayments.filter((p) => p.mode === m).reduce((s, p) => s + p.amount, 0),
    color: `var(--chart-${(idx % 5) + 1})`,
  })).filter((x) => x.value > 0);

  const progRows = data.programs.map((prog) => {
    const ids = new Set(data.students.filter((s) => s.programId === prog.id).map((s) => s.id));
    const invs = data.invoices.filter((i) => ids.has(i.studentId));
    const billed = invs.reduce((s, i) => s + i.total, 0);
    const paid = invs.reduce((s, i) => s + i.paid, 0);
    return { id: prog.id, name: prog.name, kids: ids.size, pending: Math.max(0, billed - paid), pct: billed > 0 ? Math.round((paid / billed) * 100) : 0 };
  });

  const urgent = data.students
    .map((stu) => ({ stu, sum: studentSummary(stu.id, data.invoices) }))
    .filter((x) => x.sum.overdueAmt > 0)
    .sort((a, b) => b.sum.overdueAmt - a.sum.overdueAmt)
    .slice(0, 5);

  const recentPays = [...activePayments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <div className="stack">
      {pendingClaims > 0 && (
        <div className="card card-pad row-between" style={{ borderColor: 'color-mix(in srgb, var(--primary) 40%, transparent)', background: 'color-mix(in srgb, var(--primary) 7%, var(--card))' }}>
          <div className="fs-sm"><strong>{pendingClaims} parent UPI payment claim{pendingClaims === 1 ? '' : 's'}</strong> waiting for desk verification.</div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('fees', 'claims')}>Review Claims →</button>
        </div>
      )}

      <div className="grid-4">
        <div className="card card-pad stack-xs">
          <div className="row-between fs-xs text-muted">
            <span>Collected ({data.settings.academicYear})</span>
            <span className="badge badge-success">{activePayments.length} receipts</span>
          </div>
          <div className="fs-2xl fw-700 tabular-nums">{fmtINR(totalCollected)}</div>
          <div className="fs-xs text-muted tabular-nums">of {fmtINR(totalBilled)} billed to date</div>
        </div>

        <div className="card card-pad stack-xs">
          <div className="row-between fs-xs text-muted">
            <span>Pending &amp; Overdue</span>
            <span className="badge badge-error">{overdueKids} overdue</span>
          </div>
          <div className={`fs-2xl fw-700 tabular-nums ${totalOverdue > 0 ? 'text-error' : ''}`}>{fmtINR(totalPending)}</div>
          <div className="fs-xs text-muted tabular-nums">{fmtINR(totalOverdue)} past due date</div>
        </div>

        <div className="card card-pad row-between">
          <div className="stack-xs">
            <div className="fs-xs text-muted">Collection Rate</div>
            <div className="fs-2xl fw-700 tabular-nums">{rate}%</div>
            <div className="fs-xs text-muted">{data.students.filter((s) => s.status === 'Active').length} active kids</div>
          </div>
          <ProgressRing percent={rate} />
        </div>

        <div className="card card-pad stack-xs">
          <div className="row-between fs-xs text-muted">
            <span>Net Surplus</span>
            <span className="badge badge-primary">Cashflow</span>
          </div>
          <div className={`fs-2xl fw-700 tabular-nums ${netSurplus >= 0 ? 'text-success' : 'text-error'}`}>{fmtINR(netSurplus)}</div>
          <div className="fs-xs text-muted tabular-nums">Expenses: {fmtINR(totalExpenses)}</div>
        </div>
      </div>

      <div className="grid-asymmetric">
        <div className="card card-pad">
          <div className="row-between mb-3">
            <div>
              <h2 className="card-title">Monthly Revenue vs Expenses</h2>
              <p className="card-sub">Apr – Dec 2026 cashflow overview</p>
            </div>
            <div className="row fs-xs text-muted">
              <span className="row"><span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--chart-1)', display: 'inline-block' }} />Collected</span>
              <span className="row"><span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--chart-3)', display: 'inline-block' }} />Expenses</span>
            </div>
          </div>
          <RevenueExpenseChart data={monthlyData} />
        </div>

        <div className="card card-pad">
          <h2 className="card-title">Payment Mode Mix</h2>
          <p className="card-sub">Share of collected fees</p>
          <PaymentModeDonut items={modeTotals} total={totalCollected} />
        </div>
      </div>

      <div className="card card-pad">
        <div className="row-between mb-3">
          <div>
            <h2 className="card-title">Collection by Program</h2>
            <p className="card-sub">Tuition, transport, daycare &amp; annual kit fees</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('reports')}>Full Report</button>
        </div>
        <div className="grid-5">
          {progRows.map((pr) => (
            <div key={pr.id} className="sub-box stack-xs">
              <div className="row-between fs-xs"><strong className="text-fg">{pr.name}</strong><span className="text-muted tabular-nums">{pr.kids} kids</span></div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${pr.pct}%`, background: 'var(--chart-2)' }} /></div>
              <div className="row-between fs-xs tabular-nums"><strong>{pr.pct}%</strong><span className="text-muted">Due {fmtINRShort(pr.pending)}</span></div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="card card-pad">
          <div className="row-between mb-2">
            <h2 className="card-title">Priority Overdue Follow-ups</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('overdue')}>View all →</button>
          </div>
          {urgent.length === 0 ? (
            <div className="fs-sm text-muted text-center" style={{ padding: '24px 0' }}>All caught up! No overdue fees.</div>
          ) : (
            <div className="list-divide">
              {urgent.map(({ stu, sum }) => (
                <div key={stu.id} className="list-item">
                  <div style={{ minWidth: 0 }}>
                    <div className="fw-600 fs-sm truncate">{stu.name} <span className="fs-xs text-muted">({data.programs.find((p) => p.id === stu.programId)?.name})</span></div>
                    <div className="fs-xs text-muted truncate">{stu.parentName} · {sum.maxOverdueDays}d overdue</div>
                  </div>
                  <div className="row" style={{ flexShrink: 0 }}>
                    <span className="fw-700 fs-sm text-error tabular-nums">{fmtINR(sum.overdueAmt)}</span>
                    <button type="button" className="btn btn-secondary btn-icon" onClick={() => onRemind(stu.id, null)} title="WhatsApp Reminder"><IconMessage /></button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onCollect(stu.id, null)}>Collect</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <div className="row-between mb-2">
            <h2 className="card-title">Recent Receipts</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('fees', 'receipts')}>Ledger →</button>
          </div>
          <div className="list-divide">
            {recentPays.map((p) => {
              const stu = data.students.find((s) => s.id === p.studentId);
              return (
                <div key={p.id} className="list-item">
                  <div style={{ minWidth: 0 }}>
                    <div className="fw-600 fs-sm truncate">{stu?.name || 'Student'}</div>
                    <div className="fs-xs text-muted truncate">{p.receiptNo} · {fmtDate(p.date)} · {p.mode}</div>
                  </div>
                  <div className="row" style={{ flexShrink: 0 }}>
                    <span className="fw-700 fs-sm text-success tabular-nums">{fmtINR(p.amount)}</span>
                    <button type="button" className="btn btn-secondary btn-icon" onClick={() => onReceipt(p.id)} title="View Receipt"><IconReceipt /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
