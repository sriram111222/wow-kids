import React, { useState, useMemo } from 'react';
import { useApp } from '../lib/store.jsx';
import { Modal, StatusBadge } from './Modal.jsx';
import { BrandLogo, IconBus, IconCheck, IconCopy, IconDownload, IconEdit, IconMessage, IconPrinter, IconSun } from './Icons.jsx';
import {
  BILLING_CYCLES, EXPENSE_CATEGORIES, PAYMENT_MODES, TODAY,
  calcCycleBreakdown, cleanPhone, downloadFile, escHtml, fillTemplate,
  fmtDate, fmtINR, invBalance, invStatus, nextId, numberToIndianWords, studentSummary,
} from '../lib/format.js';

// 1. Collect Fee Modal
export function CollectFeeModal({ initialStudentId, initialInvoiceId, onClose, onSavedReceipt }) {
  const { data, recordPayment, toast } = useApp();
  const initialInv = initialInvoiceId ? data.invoices.find((i) => i.id === initialInvoiceId) : null;
  const fallbackStu = data.students.find((s) => studentSummary(s.id, data.invoices).due > 0) || data.students[0];
  const [studentId, setStudentId] = useState(initialInv?.studentId || initialStudentId || fallbackStu?.id || '');
  const openInvs = useMemo(
    () => data.invoices.filter((i) => i.studentId === studentId && invBalance(i) > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [data.invoices, studentId]
  );
  const [invoiceId, setInvoiceId] = useState(initialInv?.id || openInvs[0]?.id || '');
  const selInv = openInvs.find((i) => i.id === invoiceId) || openInvs[0] || null;
  const bal = selInv ? invBalance(selInv) : 0;

  const [amount, setAmount] = useState(bal || '');
  const [date, setDate] = useState(TODAY);
  const [mode, setMode] = useState('UPI');
  const [reference, setReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [openRec, setOpenRec] = useState(true);
  const [busy, setBusy] = useState(false);

  const stu = data.students.find((s) => s.id === studentId);
  const tr = data.transportRoutes.find((t) => t.id === stu?.transportId);
  const dc = data.daycarePlans.find((d) => d.id === stu?.daycareId);

  const onStudentChange = (sid) => {
    setStudentId(sid);
    const nextOpen = data.invoices.filter((i) => i.studentId === sid && invBalance(i) > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    setInvoiceId(nextOpen[0]?.id || '');
    setAmount(nextOpen[0] ? invBalance(nextOpen[0]) : '');
  };

  const onInvoiceChange = (iid) => {
    setInvoiceId(iid);
    const found = openInvs.find((i) => i.id === iid);
    setAmount(found ? invBalance(found) : '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selInv) return;
    setBusy(true);
    try {
      const p = await recordPayment({
        invoiceId: selInv.id, studentId, amount: Number(amount) || bal,
        date, mode, reference: reference.trim(),
        remarks: remarks.trim() || (Number(amount) < bal ? 'Partial payment received' : 'Full payment received'),
      });
      onClose();
      if (openRec && p && onSavedReceipt) onSavedReceipt(p.id);
    } catch (err) {
      toast(err.message || 'Could not record payment', 'error');
    } finally {
      setBusy(false);
    }
  };

  const refLabel = { UPI: 'UPI UTR / Ref No.', 'Bank Transfer': 'NEFT / IMPS Ref No.', Card: 'Card Last 4 / Auth', Cash: 'Cash Voucher (optional)', Cheque: 'Cheque No. & Bank' }[mode];

  return (
    <Modal title="Collect Fee Payment" subtitle="Supports full & partial payments with instant official receipt" maxWidth={520} onClose={onClose}>
      <form id="collect-fee-form" onSubmit={handleSubmit} className="stack">
        <div className="grid-2">
          <label className="field">
            <span>Student *</span>
            <select className="select input-sm" value={studentId} onChange={(e) => onStudentChange(e.target.value)}>
              {data.students.map((s) => {
                const due = studentSummary(s.id, data.invoices).due;
                return <option key={s.id} value={s.id}>{s.name} ({s.rollNo}){due > 0 ? ` · Due ${fmtINR(due)}` : ' · Paid'}</option>;
              })}
            </select>
          </label>
          <label className="field">
            <span>Invoice *</span>
            <select className="select input-sm" value={selInv?.id || ''} onChange={(e) => onInvoiceChange(e.target.value)} disabled={!openInvs.length}>
              {!openInvs.length ? <option>No pending invoices</option> : openInvs.map((i) => <option key={i.id} value={i.id}>{i.period} — Bal {fmtINR(invBalance(i))}</option>)}
            </select>
          </label>
        </div>

        {selInv ? (
          <>
            <div className="sub-box stack-xs fs-xs">
              <div className="row-between"><span className="text-muted">Tuition ({selInv.cycle})</span><span className="tabular-nums">{fmtINR(selInv.items.tuition)}</span></div>
              {selInv.items.transport > 0 && <div className="row-between"><span className="text-muted">Transport ({tr?.name?.split('·')[0]})</span><span className="tabular-nums">{fmtINR(selInv.items.transport)}</span></div>}
              {selInv.items.daycare > 0 && <div className="row-between"><span className="text-muted">Daycare ({dc?.name})</span><span className="tabular-nums">{fmtINR(selInv.items.daycare)}</span></div>}
              {selInv.items.activity > 0 && <div className="row-between"><span className="text-muted">Annual Kit / Activity</span><span className="tabular-nums">{fmtINR(selInv.items.activity)}</span></div>}
              {selInv.items.lateFee > 0 && <div className="row-between"><span className="text-error">Late Fee</span><span className="tabular-nums text-error">{fmtINR(selInv.items.lateFee)}</span></div>}
              {selInv.items.discount > 0 && <div className="row-between"><span className="text-success">Less: Concession</span><span className="tabular-nums text-success">-{fmtINR(selInv.items.discount)}</span></div>}
              {selInv.paid > 0 && <div className="row-between"><span className="text-muted">Previously Paid</span><span className="tabular-nums">-{fmtINR(selInv.paid)}</span></div>}
              <div className="row-between fw-700 fs-base" style={{ borderTop: '1px solid var(--border)', paddingTop: 6, marginTop: 4 }}>
                <span>Balance Payable</span><span className="tabular-nums">{fmtINR(bal)}</span>
              </div>
            </div>

            <div className="grid-2">
              <label className="field"><span>Amount Receiving (₹) *</span><input className="input tabular-nums fw-600" type="number" min="1" max={bal} required value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
              <label className="field"><span>Payment Date *</span><input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
              <label className="field"><span>Payment Mode *</span><select className="select input-sm" value={mode} onChange={(e) => setMode(e.target.value)}>{PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}</select></label>
              <label className="field"><span>{refLabel}</span><input className="input" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Reference ID" /></label>
            </div>

            <label className="field"><span>Remarks (optional)</span><input className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. GPay received, partial installment" /></label>
            <label className="row fs-xs text-muted" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={openRec} onChange={(e) => setOpenRec(e.target.checked)} />
              Open printable official receipt immediately after saving
            </label>
          </>
        ) : (
          <div className="sub-box text-center fs-xs text-muted">No pending invoices for this student. Generate an invoice from Fee Collection first.</div>
        )}

        <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!selInv || busy}><IconCheck /><span>{busy ? 'Saving…' : 'Record Payment'}</span></button>
        </div>
      </form>
    </Modal>
  );
}

// 2. Official Fee Receipt Modal
export function ReceiptModal({ paymentId, onClose }) {
  const { data, toast } = useApp();
  const p = data.payments.find((x) => x.id === paymentId);
  if (!p) return null;
  const stu = data.students.find((s) => s.id === p.studentId);
  const inv = data.invoices.find((i) => i.id === p.invoiceId);
  const prog = data.programs.find((x) => x.id === stu?.programId);
  const tr = data.transportRoutes.find((x) => x.id === stu?.transportId);
  const dc = data.daycarePlans.find((x) => x.id === stu?.daycareId);
  const s = data.settings;
  const balAfter = inv ? invBalance(inv) : 0;
  const waText = `Thank you ${stu?.parentName}! Payment of ${fmtINR(p.amount)} received for ${stu?.name} (${inv?.period || 'Fees'}). Official Receipt: ${p.receiptNo} dated ${fmtDate(p.date)} via ${p.mode}. Balance remaining: ${fmtINR(balAfter)}. – ${s.schoolName} ${s.tagline}`;

  const printReceipt = () => {
    document.body.classList.add('printing-receipt');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-receipt'), 400);
  };

  const downloadReceipt = () => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escHtml(p.receiptNo)}</title><style>body{font-family:system-ui,sans-serif;max-width:740px;margin:24px auto;padding:22px;color:#111;border:1.5px solid #1f2937;border-radius:10px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #d1d5db;padding:8px;font-size:13px}th{background:#f3f4f6;text-align:left}.r{text-align:right}</style></head><body><h2>${escHtml(s.schoolName)} ${escHtml(s.tagline)}</h2><p>${escHtml(s.address)} | ${escHtml(s.phone)} | ${escHtml(s.email)}</p><hr/><h3>Official Fee Receipt: ${escHtml(p.receiptNo)}</h3><p><b>Date:</b> ${fmtDate(p.date)} | <b>Student:</b> ${escHtml(stu?.name)} (${escHtml(stu?.rollNo)}) | <b>Class:</b> ${escHtml(prog?.name)}</p><table><tr><th>Component</th><th class="r">Amount (INR)</th></tr>${inv ? `<tr><td>Tuition (${escHtml(inv.cycle)})</td><td class="r">${fmtINR(inv.items.tuition)}</td></tr>${inv.items.transport ? `<tr><td>Transport</td><td class="r">${fmtINR(inv.items.transport)}</td></tr>` : ''}${inv.items.daycare ? `<tr><td>Daycare</td><td class="r">${fmtINR(inv.items.daycare)}</td></tr>` : ''}${inv.items.activity ? `<tr><td>Annual Kit</td><td class="r">${fmtINR(inv.items.activity)}</td></tr>` : ''}${inv.items.lateFee ? `<tr><td>Late Fee</td><td class="r">${fmtINR(inv.items.lateFee)}</td></tr>` : ''}${inv.items.discount ? `<tr><td>Concession</td><td class="r">-${fmtINR(inv.items.discount)}</td></tr>` : ''}` : ''}<tr><td><b>Paid (${escHtml(p.mode)} ${escHtml(p.reference)})</b></td><td class="r"><b>${fmtINR(p.amount)}</b></td></tr><tr><td>Balance Remaining</td><td className="r">${fmtINR(balAfter)}</td></tr></table><p><b>In Words:</b> ${escHtml(numberToIndianWords(p.amount))}</p><p style="margin-top:44px;text-align:right">Authorized Signatory — ${escHtml(s.schoolName)}</p></body></html>`;
    downloadFile(`receipt-${p.receiptNo.replace(/\//g, '-')}.html`, html, 'text/html');
    toast('Receipt downloaded', 'success');
  };

  return (
    <Modal
      title="Official Fee Receipt"
      maxWidth={680}
      onClose={onClose}
      headerExtra={
        <>
          <a href={`https://wa.me/${cleanPhone(stu?.phone)}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" className="btn btn-success btn-sm"><IconMessage /><span>WhatsApp</span></a>
          <button type="button" className="btn btn-secondary btn-sm" onClick={downloadReceipt}><IconDownload /><span>Download</span></button>
          <button type="button" className="btn btn-primary btn-sm" onClick={printReceipt}><IconPrinter /><span>Print / PDF</span></button>
        </>
      }
    >
      <div className="receipt-paper sub-box stack-sm fs-xs" style={{ padding: 20 }}>
        <div className="row-between" style={{ alignItems: 'flex-start', borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
          <div className="row" style={{ gap: 12 }}>
            <div className="brand-mark"><BrandLogo size={24} /></div>
            <div>
              <div className="fw-700 fs-lg">{s.schoolName} {s.tagline}</div>
              <div className="text-muted">{s.address}</div>
              <div className="text-muted">{s.phone} · {s.email}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="fw-700 text-primary" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>Fee Receipt</div>
            <div className="fw-700 fs-base tabular-nums">{p.receiptNo}</div>
            <div className="text-muted">Date: {fmtDate(p.date)}</div>
            <div className="text-muted">Reg: {s.regNo}</div>
          </div>
        </div>

        <div className="grid-4" style={{ gap: 10 }}>
          <div><div className="text-muted">Student</div><div className="fw-600">{stu?.name}</div></div>
          <div><div className="text-muted">Roll No. / Class</div><div className="fw-600">{stu?.rollNo} · {prog?.name}</div></div>
          <div><div className="text-muted">Parent</div><div className="fw-600">{stu?.parentName}</div></div>
          <div><div className="text-muted">Cycle / Period</div><div className="fw-600">{inv?.cycle} · {inv?.period}</div></div>
        </div>

        <table className="data-table" style={{ border: '1px solid var(--border)', borderRadius: 8 }}>
          <thead><tr><th>Fee Component</th><th className="text-right">Amount (₹)</th></tr></thead>
          <tbody>
            {inv && (
              <>
                <tr><td>Tuition Fee ({prog?.name} · {inv.cycle})</td><td className="text-right tabular-nums">{fmtINR(inv.items.tuition)}</td></tr>
                {inv.items.transport > 0 && <tr><td>Transport Add-on ({tr?.name})</td><td className="text-right tabular-nums">{fmtINR(inv.items.transport)}</td></tr>}
                {inv.items.daycare > 0 && <tr><td>Daycare Add-on ({dc?.name})</td><td className="text-right tabular-nums">{fmtINR(inv.items.daycare)}</td></tr>}
                {inv.items.activity > 0 && <tr><td>Annual Kit &amp; Activity Charges</td><td className="text-right tabular-nums">{fmtINR(inv.items.activity)}</td></tr>}
                {inv.items.lateFee > 0 && <tr><td>Late Fee</td><td className="text-right tabular-nums">{fmtINR(inv.items.lateFee)}</td></tr>}
                {inv.items.discount > 0 && <tr><td>Less: Concession ({stu?.concessionReason || 'Discount'})</td><td className="text-right tabular-nums">-{fmtINR(inv.items.discount)}</td></tr>}
                <tr className="fw-600"><td>Invoice Total</td><td className="text-right tabular-nums">{fmtINR(inv.total)}</td></tr>
              </>
            )}
            <tr style={{ background: 'color-mix(in srgb, var(--success) 12%, transparent)' }}>
              <td className="fw-700">Amount Paid Now ({p.mode}{p.reference ? ` · ${p.reference}` : ''})</td>
              <td className="text-right fw-700 tabular-nums">{fmtINR(p.amount)}</td>
            </tr>
            <tr><td className="text-muted">Balance Remaining on Invoice</td><td className="text-right fw-600 tabular-nums">{fmtINR(balAfter)}</td></tr>
          </tbody>
        </table>

        <div className="grid-2" style={{ paddingTop: 6 }}>
          <div className="stack-xs">
            <div className="text-muted">Amount in Words</div>
            <div className="fw-600" style={{ fontStyle: 'italic' }}>{numberToIndianWords(p.amount)}</div>
            <div className="text-muted">Remarks: {p.remarks || '—'}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', paddingTop: 28 }}>
            <div style={{ width: 190, borderTop: '1px solid var(--border)', paddingTop: 4, textAlign: 'center' }} className="text-muted">Authorized Signatory · {s.schoolName}</div>
          </div>
        </div>
        <div className="text-center text-muted" style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
          Computer-generated receipt · AY {s.academicYear} · {p.voided ? 'VOIDED RECEIPT' : `Thank you for partnering with ${s.schoolName}!`}
        </div>
      </div>
    </Modal>
  );
}

// 3. Add / Edit Student Modal
export function StudentFormModal({ student, onClose }) {
  const { data, saveStudent, toast } = useApp();
  const isNew = !student;
  const [form, setForm] = useState(
    student || {
      id: nextId('stu'), rollNo: `WK-${101 + data.students.length}`, name: '', dob: '2023-05-01',
      programId: data.programs[1]?.id || 'nursery', section: 'A', parentName: '', relation: 'Mother',
      phone: '', email: '', address: '', billingCycle: 'Monthly', transportId: 'none', daycareId: 'none',
      concessionType: 'percent', concessionValue: 0, concessionReason: '', admissionDate: TODAY, status: 'Active', notes: '',
    }
  );
  const [genFirstInv, setGenFirstInv] = useState(true);
  const [busy, setBusy] = useState(false);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const est = calcCycleBreakdown(form, form.billingCycle, data.programs, data.transportRoutes, data.daycarePlans, false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveStudent({ ...form, phone: String(form.phone).replace(/\D/g, '') }, isNew, genFirstInv);
      onClose();
    } catch (err) {
      toast(err.message || 'Could not save student', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={isNew ? 'Enroll New Student' : 'Edit Student Profile'} subtitle="Mixed cycle fee, transport & daycare calculate automatically" maxWidth={660} onClose={onClose}>
      <form onSubmit={handleSubmit} className="stack">
        <div className="grid-3">
          <label className="field span-2"><span>Child&apos;s Full Name *</span><input className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Riya Deshmukh" /></label>
          <label className="field"><span>Roll No. *</span><input className="input" required value={form.rollNo} onChange={(e) => set('rollNo', e.target.value)} /></label>
          <label className="field"><span>Program *</span><select className="select input-sm" value={form.programId} onChange={(e) => set('programId', e.target.value)}>{data.programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="field"><span>Section</span><input className="input" value={form.section} onChange={(e) => set('section', e.target.value)} /></label>
          <label className="field"><span>Billing Cycle *</span><select className="select input-sm" value={form.billingCycle} onChange={(e) => set('billingCycle', e.target.value)}>{BILLING_CYCLES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field span-2"><span>Transport Route</span><select className="select input-sm" value={form.transportId} onChange={(e) => set('transportId', e.target.value)}>{data.transportRoutes.map((t) => <option key={t.id} value={t.id}>{t.name} ({fmtINR(t.monthlyFee)}/mo)</option>)}</select></label>
          <label className="field"><span>Daycare Plan</span><select className="select input-sm" value={form.daycareId} onChange={(e) => set('daycareId', e.target.value)}>{data.daycarePlans.map((d) => <option key={d.id} value={d.id}>{d.name} ({fmtINR(d.monthlyFee)}/mo)</option>)}</select></label>
          <label className="field"><span>Concession Type</span><select className="select input-sm" value={form.concessionType} onChange={(e) => set('concessionType', e.target.value)}><option value="percent">Percent (%)</option><option value="flat">Flat (₹)</option></select></label>
          <label className="field"><span>Concession Value</span><input className="input tabular-nums" type="number" min="0" value={form.concessionValue} onChange={(e) => set('concessionValue', Number(e.target.value) || 0)} /></label>
          <label className="field"><span>Reason</span><input className="input" value={form.concessionReason} onChange={(e) => set('concessionReason', e.target.value)} placeholder="Sibling / Early Bird" /></label>
          <label className="field span-2"><span>Parent / Guardian Name *</span><input className="input" required value={form.parentName} onChange={(e) => set('parentName', e.target.value)} /></label>
          <label className="field"><span>Mobile (+91) *</span><input className="input tabular-nums" required value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98450XXXXX" /></label>
          <label className="field span-2"><span>Parent Email (links Parent Portal login)</span><input className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="parent@email.com" /></label>
          <label className="field"><span>Address</span><input className="input" value={form.address} onChange={(e) => set('address', e.target.value)} /></label>
        </div>

        <div className="sub-box row-between fs-xs">
          <span className="text-muted">Estimated <strong>{form.billingCycle}</strong>: Tuition {fmtINR(est.tuition)} + Transport {fmtINR(est.transport)} + Daycare {fmtINR(est.daycare)}{est.discount ? ` − Conc. ${fmtINR(est.discount)}` : ''}</span>
          <span className="fw-700 fs-base text-primary tabular-nums">{fmtINR(est.net)} / cycle</span>
        </div>

        {isNew && (
          <label className="row fs-xs text-muted" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={genFirstInv} onChange={(e) => setGenFirstInv(e.target.checked)} />
            Auto-generate first cycle invoice immediately
          </label>
        )}

        <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Enroll Student' : 'Save Changes'}</button>
        </div>
      </form>
    </Modal>
  );
}

// 4. Student Detail Ledger Modal
export function StudentDetailModal({ studentId, onClose, onEdit, onCollect, onReceipt, onRemind, onEditInvoice }) {
  const { data, toggleArchiveStudent } = useApp();
  const stu = data.students.find((s) => s.id === studentId);
  if (!stu) return null;
  const sum = studentSummary(stu.id, data.invoices);
  const prog = data.programs.find((p) => p.id === stu.programId);
  const tr = data.transportRoutes.find((t) => t.id === stu.transportId);
  const dc = data.daycarePlans.find((d) => d.id === stu.daycareId);
  const invs = [...sum.invoices].sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const pays = data.payments.filter((p) => p.studentId === stu.id).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Modal
      title={stu.name}
      subtitle={`${stu.rollNo} · ${prog?.name} (Sec ${stu.section}) · ${stu.billingCycle} Cycle · ${stu.parentName} (+91 ${stu.phone})`}
      headerExtra={<StatusBadge status={stu.status === 'Archived' ? 'Archived' : sum.status} />}
      maxWidth={680}
      onClose={onClose}
      footer={
        <div className="row-between w-full">
          <div className="row-wrap">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(stu)}><IconEdit /><span>Edit</span></button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={async () => { await toggleArchiveStudent(stu); onClose(); }}>{stu.status === 'Archived' ? 'Restore' : 'Archive'}</button>
            {sum.due > 0 && <button type="button" className="btn btn-success btn-sm" onClick={() => onRemind(stu.id)}><IconMessage /><span>Remind</span></button>}
          </div>
          {sum.due > 0 ? <button type="button" className="btn btn-primary btn-sm" onClick={() => onCollect(stu.id, null)}>Collect Fee</button> : <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>Done</button>}
        </div>
      }
    >
      <div className="grid-3">
        <div className="sub-box"><div className="fs-xs text-muted">Total Billed</div><div className="fs-lg fw-700 tabular-nums">{fmtINR(sum.billed)}</div></div>
        <div className="sub-box"><div className="fs-xs text-muted">Total Paid</div><div className="fs-lg fw-700 tabular-nums text-success">{fmtINR(sum.paid)}</div></div>
        <div className="sub-box"><div className="fs-xs text-muted">Balance Due</div><div className={`fs-lg fw-700 tabular-nums ${sum.overdueAmt > 0 ? 'text-error' : ''}`}>{fmtINR(sum.due)}</div></div>
      </div>

      <div className="row-wrap">
        <span className="badge badge-warning"><IconBus /> {tr?.name}</span>
        <span className="badge badge-success"><IconSun /> {dc?.name}</span>
        {stu.concessionValue > 0 && <span className="badge badge-primary">{stu.concessionReason || 'Concession'}: {stu.concessionValue}{stu.concessionType === 'percent' ? '%' : '₹'}</span>}
        {stu.email && <span className="badge badge-muted">Portal Email: {stu.email}</span>}
      </div>

      <div className="stack-xs">
        <div className="fs-xs fw-700 text-muted" style={{ textTransform: 'uppercase' }}>Invoices Ledger ({invs.length})</div>
        <div className="card" style={{ maxHeight: 220, overflowY: 'auto', padding: '0 12px' }}>
          <div className="list-divide">
            {invs.map((inv) => {
              const bal = invBalance(inv);
              return (
                <div key={inv.id} className="list-item fs-xs">
                  <div>
                    <div className="fw-600">{inv.period} <span className="text-muted">({inv.invNo})</span></div>
                    <div className="text-muted">Due {fmtDate(inv.dueDate)} · Total {fmtINR(inv.total)} · Paid {fmtINR(inv.paid)}</div>
                  </div>
                  <div className="row-wrap">
                    <StatusBadge status={invStatus(inv)} />
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEditInvoice(inv)} title="Edit/Waive"><IconEdit /></button>
                    {bal > 0 && <button type="button" className="btn btn-primary btn-sm" onClick={() => onCollect(stu.id, inv.id)}>Pay {fmtINR(bal)}</button>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {pays.length > 0 && (
        <div className="stack-xs">
          <div className="fs-xs fw-700 text-muted" style={{ textTransform: 'uppercase' }}>Payment Receipts ({pays.length})</div>
          <div className="card" style={{ maxHeight: 170, overflowY: 'auto', padding: '0 12px' }}>
            <div className="list-divide">
              {pays.map((p) => (
                <div key={p.id} className="list-item fs-xs">
                  <div><span className="fw-600 tabular-nums">{p.receiptNo}</span> · {fmtDate(p.date)} · {p.mode}</div>
                  <div className="row">
                    <span className="fw-700 text-success tabular-nums">{fmtINR(p.amount)}</span>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onReceipt(p.id)}>Receipt</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

// 5. Edit / Waive Invoice Modal
export function EditInvoiceModal({ invoice, onClose }) {
  const { editInvoice, toast } = useApp();
  const [items, setItems] = useState({ ...invoice.items });
  const [dueDate, setDueDate] = useState(invoice.dueDate);
  const [busy, setBusy] = useState(false);
  const total = Math.max(0, (Number(items.tuition) || 0) + (Number(items.transport) || 0) + (Number(items.daycare) || 0) + (Number(items.activity) || 0) + (Number(items.lateFee) || 0) - (Number(items.discount) || 0));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await editInvoice(invoice.id, items, dueDate); onClose(); }
    catch (err) { toast(err.message || 'Update failed', 'error'); }
    finally { setBusy(false); }
  };

  return (
    <Modal title={`Edit Invoice · ${invoice.invNo}`} subtitle={`Period: ${invoice.period} · Already Paid: ${fmtINR(invoice.paid)}`} maxWidth={480} onClose={onClose}>
      <form onSubmit={save} className="stack">
        <div className="grid-2">
          {[['tuition', 'Tuition Fee (₹)'], ['transport', 'Transport Fee (₹)'], ['daycare', 'Daycare Fee (₹)'], ['activity', 'Annual Kit / Activity (₹)'], ['lateFee', 'Late Fee (₹)'], ['discount', 'Less: Waiver / Discount (₹)']].map(([k, label]) => (
            <label key={k} className="field"><span>{label}</span><input className="input tabular-nums" type="number" min="0" value={items[k] ?? 0} onChange={(e) => setItems((p) => ({ ...p, [k]: Number(e.target.value) || 0 }))} /></label>
          ))}
        </div>
        <label className="field"><span>Due Date</span><input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
        <div className="sub-box row-between fs-sm">
          <span>Updated Invoice Total</span>
          <span className="fw-700 fs-lg tabular-nums">{fmtINR(total)}</span>
        </div>
        <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save Invoice'}</button>
        </div>
      </form>
    </Modal>
  );
}

// 6. Bulk Generate Invoices Modal
export function BulkInvoiceModal({ onClose }) {
  const { data, bulkGenerateInvoices } = useApp();
  const [cycle, setCycle] = useState('Monthly');
  const [period, setPeriod] = useState('Jan 2027');
  const [dueDate, setDueDate] = useState('2027-01-05');
  const [includeKit, setIncludeKit] = useState(false);
  const [busy, setBusy] = useState(false);

  const eligible = data.students.filter(
    (s) => s.status === 'Active' && s.billingCycle === cycle && !data.invoices.some((i) => i.studentId === s.id && i.period.toLowerCase() === period.trim().toLowerCase())
  ).length;

  const onCycle = (c) => {
    setCycle(c);
    setPeriod({ Monthly: 'Jan 2027', Quarterly: 'Q4 (Jan–Mar 2027)', 'Term-wise': 'Term 3 (Dec 2026–Mar 2027)', Annual: 'AY 2027–28 (Annual)' }[c]);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    await bulkGenerateInvoices({ cycle, period: period.trim(), dueDate, includeKit });
    setBusy(false);
    onClose();
  };

  return (
    <Modal title="Bulk Generate Cycle Invoices" subtitle="Auto-calculates Tuition + Transport + Daycare − Concessions & skips duplicates" maxWidth={480} onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <div className="grid-2">
          <label className="field"><span>Billing Cycle *</span><select className="select input-sm" value={cycle} onChange={(e) => onCycle(e.target.value)}>{BILLING_CYCLES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field"><span>Period Label *</span><input className="input" required value={period} onChange={(e) => setPeriod(e.target.value)} /></label>
          <label className="field"><span>Due Date *</span><input className="input" type="date" required value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
          <label className="row fs-xs text-muted" style={{ paddingTop: 18, cursor: 'pointer' }}>
            <input type="checkbox" checked={includeKit} onChange={(e) => setIncludeKit(e.target.checked)} /> Include Annual Kit
          </label>
        </div>
        <div className="sub-box fs-xs text-muted"><strong>{eligible}</strong> active student(s) on {cycle} cycle will receive a new &ldquo;{period}&rdquo; invoice.</div>
        <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Generating…' : 'Generate Invoices'}</button>
        </div>
      </form>
    </Modal>
  );
}

// 7. WhatsApp / SMS Reminder Modal
export function ReminderModal({ studentId, invoiceId, onClose }) {
  const { data, logReminder, toast } = useApp();
  const stu = data.students.find((s) => s.id === studentId);
  const inv = invoiceId
    ? data.invoices.find((i) => i.id === invoiceId)
    : data.invoices.filter((i) => i.studentId === studentId && invBalance(i) > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const availTpls = data.templates.filter((t) => t.type !== 'Receipt');
  const [tplId, setTplId] = useState(availTpls[1]?.id || availTpls[0]?.id);
  const buildMsg = (t) => fillTemplate(t?.body || '', {
    parent: stu?.parentName || 'Parent',
    student: stu?.name || 'Student',
    amount: inv ? fmtINR(invBalance(inv)) : fmtINR(studentSummary(studentId, data.invoices).due),
    period: inv ? inv.period : 'pending fees',
    dueDate: inv ? fmtDate(inv.dueDate) : 'earliest',
    lateFee: fmtINR(inv?.items.lateFee || data.settings.lateFeeAmount),
    school: `${data.settings.schoolName} ${data.settings.tagline}`,
    upiId: data.settings.upiId,
    receiptNo: '',
  });
  const [message, setMessage] = useState(() => buildMsg(availTpls.find((t) => t.id === tplId)));

  const selectTpl = (t) => { setTplId(t.id); setMessage(buildMsg(t)); };
  const copy = () => { navigator.clipboard?.writeText(message); toast('Reminder copied for SMS/WhatsApp', 'success'); };

  return (
    <Modal title="Send Fee Reminder" subtitle={`${stu?.name} · Parent: ${stu?.parentName} (+91 ${stu?.phone})`} maxWidth={520} onClose={onClose}>
      <div className="row-wrap">
        {availTpls.map((t) => (
          <button key={t.id} type="button" className={`btn btn-sm ${t.id === tplId ? 'btn-primary' : 'btn-secondary'}`} onClick={() => selectTpl(t)}>{t.name}</button>
        ))}
      </div>
      <textarea className="textarea" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
      <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={copy}><IconCopy /><span>Copy Text</span></button>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={async () => { await logReminder(inv?.id); onClose(); }}>Log Sent</button>
          <a href={`https://wa.me/${cleanPhone(stu?.phone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="btn btn-success btn-sm" onClick={() => logReminder(inv?.id)}>
            <IconMessage /><span>Open WhatsApp</span>
          </a>
        </div>
      </div>
    </Modal>
  );
}

// 8. Expense Form Modal
export function ExpenseModal({ expense, onClose }) {
  const { saveExpense, toast } = useApp();
  const isNew = !expense;
  const [form, setForm] = useState(
    expense || { id: nextId('exp'), date: TODAY, category: EXPENSE_CATEGORIES[0], vendor: '', description: '', amount: '', mode: 'UPI', ref: '', recurring: false }
  );
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    try { await saveExpense({ ...form, amount: Math.max(1, Number(form.amount) || 0) }, isNew); onClose(); }
    catch (err) { toast(err.message || 'Could not save expense', 'error'); }
  };

  return (
    <Modal title={isNew ? 'Add Expense Entry' : 'Edit Expense'} maxWidth={480} onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <div className="grid-2">
          <label className="field"><span>Date *</span><input className="input" type="date" required value={form.date} onChange={(e) => set('date', e.target.value)} /></label>
          <label className="field"><span>Category *</span><select className="select input-sm" value={form.category} onChange={(e) => set('category', e.target.value)}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="field"><span>Vendor / Payee *</span><input className="input" required value={form.vendor} onChange={(e) => set('vendor', e.target.value)} /></label>
          <label className="field"><span>Amount (₹) *</span><input className="input tabular-nums" type="number" min="1" required value={form.amount} onChange={(e) => set('amount', e.target.value)} /></label>
          <label className="field"><span>Mode</span><select className="select input-sm" value={form.mode} onChange={(e) => set('mode', e.target.value)}>{PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="field"><span>Bill / Ref #</span><input className="input" value={form.ref} onChange={(e) => set('ref', e.target.value)} /></label>
        </div>
        <label className="field"><span>Description</span><input className="input" value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
        <label className="row fs-xs text-muted" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={form.recurring} onChange={(e) => set('recurring', e.target.checked)} /> Recurring monthly expense
        </label>
        <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">{isNew ? 'Add Expense' : 'Save Changes'}</button>
        </div>
      </form>
    </Modal>
  );
}

// 9. Parent UPI Claim Checkout Modal
export function ParentPayModal({ student, invoice, onClose }) {
  const { data, submitPaymentClaim, toast } = useApp();
  const bal = invBalance(invoice);
  const [utr, setUtr] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const cells = [];
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const corner = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
      if (corner || ((r * 7 + c * 13 + bal) % 3 === 0)) {
        cells.push(<rect key={`${r}-${c}`} x={10 + c * 8} y={10 + r * 8} width="6.5" height="6.5" rx="1" fill="var(--fg)" />);
      }
    }
  }

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await submitPaymentClaim({ invoiceId: invoice.id, studentId: student.id, amount: bal, utrReference: utr, notes });
      onClose();
    } catch (err) {
      toast(err.message || 'Could not submit claim', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Pay via UPI" subtitle={`${student.name} · ${invoice.period} · Payable ${fmtINR(bal)}`} maxWidth={440} onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <div className="sub-box" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <svg viewBox="0 0 108 108" width="132" height="132" style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 }} role="img" aria-label="UPI QR Code">{cells}</svg>
          <div className="row">
            <code className="fw-600 fs-xs" style={{ padding: '4px 8px', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 6 }}>{data.settings.upiId}</code>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { navigator.clipboard?.writeText(data.settings.upiId); toast('UPI ID copied', 'success'); }}><IconCopy /><span>Copy</span></button>
          </div>
          <div className="fs-xl fw-700 text-primary tabular-nums">{fmtINR(bal)}</div>
          <div className="fs-xs text-muted text-center">Pay in any UPI app (GPay, PhonePe, Paytm), then enter your UTR below so our desk verifies &amp; issues your official receipt.</div>
        </div>
        <label className="field"><span>12-digit UPI UTR / Transaction ID *</span><input className="input tabular-nums" required value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="e.g. 436019884512" /></label>
        <label className="field"><span>Note (optional)</span><input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Paid via PhonePe" /></label>
        <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}><IconCheck /><span>{busy ? 'Submitting…' : 'Submit Payment Claim'}</span></button>
        </div>
      </form>
    </Modal>
  );
}
