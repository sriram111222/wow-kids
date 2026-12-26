export const TODAY = '2026-12-26';

export const AY_MONTHS = [
  { key: '2026-04', label: 'Apr' }, { key: '2026-05', label: 'May' }, { key: '2026-06', label: 'Jun' },
  { key: '2026-07', label: 'Jul' }, { key: '2026-08', label: 'Aug' }, { key: '2026-09', label: 'Sep' },
  { key: '2026-10', label: 'Oct' }, { key: '2026-11', label: 'Nov' }, { key: '2026-12', label: 'Dec' },
  { key: '2027-01', label: 'Jan' }, { key: '2027-02', label: 'Feb' }, { key: '2027-03', label: 'Mar' },
];

export const CYCLE_MONTHS = { Monthly: 1, Quarterly: 3, 'Term-wise': 4, Annual: 12 };
export const BILLING_CYCLES = ['Monthly', 'Quarterly', 'Term-wise', 'Annual'];
export const PAYMENT_MODES = ['UPI', 'Bank Transfer', 'Card', 'Cash', 'Cheque'];
export const EXPENSE_CATEGORIES = [
  'Salaries & Staff',
  'Rent & Utilities',
  'Transport & Fuel',
  'Daycare Meals & Snacks',
  'Learning Materials & Toys',
  'Events & Celebrations',
  'Cleaning & Safety',
  'Admin & Software',
];

export function fmtINR(num) {
  const val = Math.round(Number(num) || 0);
  return (val < 0 ? '-₹' : '₹') + Math.abs(val).toLocaleString('en-IN');
}

export function fmtINRShort(num) {
  const v = Number(num) || 0;
  if (Math.abs(v) >= 100000) return '₹' + (v / 100000).toFixed(v % 100000 === 0 ? 0 : 1) + 'L';
  if (Math.abs(v) >= 1000) return '₹' + (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1) + 'k';
  return '₹' + Math.round(v);
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function daysBetween(isoStart, isoEnd) {
  const a = new Date(isoStart + 'T00:00:00').getTime();
  const b = new Date(isoEnd + 'T00:00:00').getTime();
  return Math.floor((b - a) / 86400000);
}

export function cleanPhone(p) {
  const digits = String(p || '').replace(/\D/g, '');
  return digits.length === 10 ? '91' + digits : digits;
}

export function numberToIndianWords(amount) {
  let num = Math.round(Math.abs(Number(amount) || 0));
  if (num === 0) return 'Rupees Zero Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (n) => (n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : ''));
  const three = (n) => {
    let s = '';
    if (n >= 100) { s += ones[Math.floor(n / 100)] + ' Hundred'; n %= 100; if (n) s += ' '; }
    if (n) s += two(n);
    return s;
  };
  const parts = [];
  const crore = Math.floor(num / 10000000); num %= 10000000;
  const lakh = Math.floor(num / 100000); num %= 100000;
  const thousand = Math.floor(num / 1000); num %= 1000;
  if (crore) parts.push(three(crore) + ' Crore');
  if (lakh) parts.push(two(lakh) + ' Lakh');
  if (thousand) parts.push(two(thousand) + ' Thousand');
  if (num) parts.push(three(num));
  return 'Rupees ' + parts.join(' ') + ' Only';
}

export function csvEscape(val) {
  const s = String(val ?? '');
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCSV(filename, headers, rows) {
  const lines = [headers.map(csvEscape).join(',')];
  rows.forEach((r) => lines.push(r.map(csvEscape).join(',')));
  downloadFile(filename, lines.join('\r\n'), 'text/csv;charset=utf-8;');
}

export function invBalance(inv) {
  return Math.max(0, (Number(inv.total) || 0) - (Number(inv.paid) || 0));
}

export function invStatus(inv) {
  const bal = invBalance(inv);
  if (bal <= 0) return 'Paid';
  if (inv.dueDate < TODAY) return 'Overdue';
  if ((Number(inv.paid) || 0) > 0) return 'Partial';
  return 'Pending';
}

export function invDaysOverdue(inv) {
  if (invBalance(inv) <= 0 || inv.dueDate >= TODAY) return 0;
  return daysBetween(inv.dueDate, TODAY);
}

export function calcCycleBreakdown(student, cycle, programs, transportRoutes, daycarePlans, includeAnnualKit = false) {
  const prog = programs.find((p) => p.id === student.programId) || programs[0] || { monthlyTuition: 0, quarterlyTuition: 0, termTuition: 0, annualTuition: 0, annualKit: 0 };
  const tr = transportRoutes.find((t) => t.id === student.transportId) || { monthlyFee: 0 };
  const dc = daycarePlans.find((d) => d.id === student.daycareId) || { monthlyFee: 0 };
  const mult = CYCLE_MONTHS[cycle] || 1;
  let tuition = 0;
  if (cycle === 'Monthly') tuition = Number(prog.monthlyTuition) || 0;
  else if (cycle === 'Quarterly') tuition = Number(prog.quarterlyTuition) || 0;
  else if (cycle === 'Term-wise') tuition = Number(prog.termTuition) || 0;
  else if (cycle === 'Annual') tuition = Number(prog.annualTuition) || 0;

  const transport = (Number(tr.monthlyFee) || 0) * mult;
  const daycare = (Number(dc.monthlyFee) || 0) * mult;
  const activity = includeAnnualKit ? Number(prog.annualKit) || 0 : 0;
  const gross = tuition + transport + daycare + activity;
  const discount = student.concessionType === 'percent'
    ? Math.round(((tuition + activity) * (Number(student.concessionValue) || 0)) / 100)
    : Math.min(gross, Math.round(Number(student.concessionValue) || 0));
  return { tuition, transport, daycare, activity, discount, lateFee: 0, net: Math.max(0, gross - discount) };
}

export function studentSummary(studentId, invoices) {
  const invs = invoices.filter((i) => i.studentId === studentId);
  const billed = invs.reduce((s, i) => s + (Number(i.total) || 0), 0);
  const paid = invs.reduce((s, i) => s + (Number(i.paid) || 0), 0);
  const due = Math.max(0, billed - paid);
  const overdueInvs = invs.filter((i) => invBalance(i) > 0 && i.dueDate < TODAY);
  const overdueAmt = overdueInvs.reduce((s, i) => s + invBalance(i), 0);
  const maxOverdueDays = overdueInvs.reduce((m, i) => Math.max(m, invDaysOverdue(i)), 0);
  let status = 'Paid';
  if (overdueAmt > 0) status = 'Overdue';
  else if (due > 0 && paid > 0) status = 'Partial';
  else if (due > 0) status = 'Pending';
  return { billed, paid, due, overdueAmt, overdueCount: overdueInvs.length, maxOverdueDays, status, invoices: invs };
}

export function fillTemplate(body, vars) {
  return String(body || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
}

export function nextId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
