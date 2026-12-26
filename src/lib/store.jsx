import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from './supabase.js';
import { buildDefaultState } from './seedData.js';
import { calcCycleBreakdown, invBalance, invDaysOverdue, nextId, TODAY } from './format.js';

const STORAGE_KEY = 'wow_kids_saas_demo_v1';
const THEME_KEY = 'wow_kids_theme';

const AppContext = createContext(null);

// DB <-> App mappers (snake_case Postgres <-> camelCase JS)
const mapSettings = (r) => r && ({
  schoolName: r.school_name, tagline: r.tagline, academicYear: r.academic_year,
  address: r.address, phone: r.phone, email: r.email, regNo: r.reg_no, upiId: r.upi_id,
  receiptPrefix: r.receipt_prefix, nextReceiptSeq: r.next_receipt_seq, graceDays: r.grace_days,
  lateFeeType: r.late_fee_type, lateFeeAmount: Number(r.late_fee_amount), officeHours: r.office_hours,
});
const mapProgram = (r) => ({
  id: r.id, name: r.name, ageGroup: r.age_group, monthlyTuition: Number(r.monthly_tuition),
  quarterlyTuition: Number(r.quarterly_tuition), termTuition: Number(r.term_tuition),
  annualTuition: Number(r.annual_tuition), annualKit: Number(r.annual_kit), sortOrder: r.sort_order ?? 0,
});
const mapRoute = (r) => ({ id: r.id, name: r.name, zone: r.zone, vehicle: r.vehicle, monthlyFee: Number(r.monthly_fee) });
const mapDaycare = (r) => ({ id: r.id, name: r.name, timing: r.timing, monthlyFee: Number(r.monthly_fee) });
const mapStudent = (r) => ({
  id: r.id, rollNo: r.roll_no, name: r.name, dob: r.dob, programId: r.program_id, section: r.section,
  parentName: r.parent_name, relation: r.relation, phone: r.phone, email: r.email, address: r.address,
  billingCycle: r.billing_cycle, transportId: r.transport_id, daycareId: r.daycare_id,
  concessionType: r.concession_type, concessionValue: Number(r.concession_value),
  concessionReason: r.concession_reason, admissionDate: r.admission_date, status: r.status, notes: r.notes,
});
const toStudentRow = (s) => ({
  id: s.id, roll_no: s.rollNo, name: s.name, dob: s.dob || '2023-01-01', program_id: s.programId,
  section: s.section || 'A', parent_name: s.parentName, relation: s.relation || 'Parent', phone: s.phone,
  email: s.email || '', address: s.address || '', billing_cycle: s.billingCycle,
  transport_id: s.transportId || 'none', daycare_id: s.daycareId || 'none',
  concession_type: s.concessionType || 'percent', concession_value: Number(s.concessionValue) || 0,
  concession_reason: s.concessionReason || '', admission_date: s.admissionDate || TODAY,
  status: s.status || 'Active', notes: s.notes || '',
});
const mapInvoice = (r) => ({
  id: r.id, invNo: r.inv_no, studentId: r.student_id, period: r.period, cycle: r.cycle,
  dueDate: r.due_date, items: r.items || {}, total: Number(r.total), paid: Number(r.paid),
  lastReminder: r.last_reminder, createdAt: r.created_at,
});
const mapPayment = (r) => ({
  id: r.id, receiptNo: r.receipt_no, invoiceId: r.invoice_id, studentId: r.student_id,
  amount: Number(r.amount), date: r.date, mode: r.mode, reference: r.reference || '',
  remarks: r.remarks || '', source: r.source || 'Desk', voided: Boolean(r.voided),
});
const mapClaim = (r) => ({
  id: r.id, invoiceId: r.invoice_id, studentId: r.student_id, amount: Number(r.amount),
  utrReference: r.utr_reference, submittedAt: r.submitted_at, status: r.status, notes: r.notes || '',
});
const mapExpense = (r) => ({
  id: r.id, date: r.date, category: r.category, vendor: r.vendor, description: r.description || '',
  amount: Number(r.amount), mode: r.mode, ref: r.ref || '', recurring: Boolean(r.recurring),
});

function loadLocalDemo() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.students && parsed.invoices && parsed.settings) {
        if (!parsed.paymentClaims) parsed.paymentClaims = [];
        return parsed;
      }
    }
  } catch { /* ignore */ }
  const fresh = buildDefaultState();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch { /* ignore */ }
  return fresh;
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem(THEME_KEY) || 'light'; } catch { return 'light'; }
  });
  const [data, setData] = useState(() => (isSupabaseConfigured ? buildDefaultState() : loadLocalDemo()));
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(() => (
    isSupabaseConfigured ? null : { id: 'demo_admin', email: 'admin@wowkidspreschool.in', fullName: 'Admin Desk (Demo)', role: 'admin' }
  ));
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
  }, [theme]);

  const toast = useCallback((message, type = 'info') => {
    const id = nextId('t');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const persistLocal = useCallback((updater) => {
    setData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const fetchAllFromSupabase = useCallback(async (user) => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      const [profRes, setRes, progRes, trRes, dcRes, tplRes, stuRes, invRes, payRes, clmRes, expRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase.from('school_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('programs').select('*').order('sort_order', { ascending: true }),
        supabase.from('transport_routes').select('*'),
        supabase.from('daycare_plans').select('*'),
        supabase.from('reminder_templates').select('*'),
        supabase.from('students').select('*').order('created_at', { ascending: false }),
        supabase.from('invoices').select('*').order('due_date', { ascending: false }),
        supabase.from('payments').select('*').order('date', { ascending: false }),
        supabase.from('payment_claims').select('*').order('submitted_at', { ascending: false }),
        supabase.from('expenses').select('*').order('date', { ascending: false }),
      ]);
      const prof = profRes.data
        ? { id: profRes.data.id, email: profRes.data.email, fullName: profRes.data.full_name, role: profRes.data.role }
        : { id: user.id, email: user.email, fullName: user.email, role: 'parent' };
      setProfile(prof);

      const fallback = buildDefaultState();
      setData({
        settings: setRes.data ? mapSettings(setRes.data) : fallback.settings,
        programs: progRes.data?.length ? progRes.data.map(mapProgram) : fallback.programs,
        transportRoutes: trRes.data?.length ? trRes.data.map(mapRoute) : fallback.transportRoutes,
        daycarePlans: dcRes.data?.length ? dcRes.data.map(mapDaycare) : fallback.daycarePlans,
        templates: tplRes.data?.length ? tplRes.data : fallback.templates,
        students: (stuRes.data || []).map(mapStudent),
        invoices: (invRes.data || []).map(mapInvoice),
        payments: (payRes.data || []).map(mapPayment),
        paymentClaims: (clmRes.data || []).map(mapClaim),
        expenses: (expRes.data || []).map(mapExpense),
      });
    } catch (err) {
      toast('Failed to load cloud data: ' + (err.message || err), 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (s?.user) fetchAllFromSupabase(s.user);
      else setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s?.user) fetchAllFromSupabase(s.user);
      else { setProfile(null); setLoading(false); }
    });
    return () => subscription.unsubscribe();
  }, [fetchAllFromSupabase]);

  // Auth helpers
  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };
  const signUp = async (email, password, fullName) => {
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (error) throw error;
  };
  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    if (error) throw error;
  };
  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    else { setProfile({ id: 'demo_admin', email: 'admin@wowkidspreschool.in', fullName: 'Admin Desk (Demo)', role: 'admin' }); }
  };
  const switchDemoRole = (role) => {
    if (isSupabaseConfigured) return;
    setProfile(
      role === 'parent'
        ? { id: 'demo_parent', email: 'sharma.family@mail.in', fullName: 'Rajesh & Priya Sharma (Demo)', role: 'parent' }
        : { id: 'demo_admin', email: 'admin@wowkidspreschool.in', fullName: 'Admin Desk (Demo)', role: 'admin' }
    );
    toast(`Switched to ${role === 'parent' ? 'Parent' : 'Admin'} view (Demo)`, 'info');
  };

  // CRUD actions (transparently route to Supabase OR local demo mode)
  const isStaff = !profile || profile.role === 'admin' || profile.role === 'staff';

  const saveStudent = async (stuObj, isNew, genFirstInv) => {
    if (supabase) {
      const row = toStudentRow(stuObj);
      const { error } = isNew
        ? await supabase.from('students').insert(row)
        : await supabase.from('students').update(row).eq('id', stuObj.id);
      if (error) throw error;
      if (isNew && genFirstInv) {
        const b = calcCycleBreakdown(stuObj, stuObj.billingCycle, data.programs, data.transportRoutes, data.daycarePlans, true);
        const inv = {
          id: nextId('inv'),
          inv_no: `INV/${String(data.invoices.length + 1).padStart(4, '0')}`,
          student_id: stuObj.id,
          period: stuObj.billingCycle === 'Monthly' ? 'Jan 2027' : stuObj.billingCycle === 'Quarterly' ? 'Q4 (Jan–Mar 2027)' : stuObj.billingCycle === 'Term-wise' ? 'Term 3 (Dec 2026–Mar 2027)' : 'AY 2026–27 (Annual)',
          cycle: stuObj.billingCycle,
          due_date: '2027-01-05',
          items: { tuition: b.tuition, transport: b.transport, daycare: b.daycare, activity: b.activity, discount: b.discount, lateFee: 0 },
          total: b.net, paid: 0, last_reminder: null, created_at: TODAY,
        };
        await supabase.from('invoices').insert(inv);
      }
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => {
        const students = isNew ? [stuObj, ...prev.students] : prev.students.map((s) => (s.id === stuObj.id ? stuObj : s));
        let invoices = prev.invoices;
        if (isNew && genFirstInv) {
          const b = calcCycleBreakdown(stuObj, stuObj.billingCycle, prev.programs, prev.transportRoutes, prev.daycarePlans, true);
          invoices = [{
            id: nextId('inv'),
            invNo: `INV/${String(prev.invoices.length + 1).padStart(4, '0')}`,
            studentId: stuObj.id,
            period: stuObj.billingCycle === 'Monthly' ? 'Jan 2027' : stuObj.billingCycle === 'Quarterly' ? 'Q4 (Jan–Mar 2027)' : stuObj.billingCycle === 'Term-wise' ? 'Term 3 (Dec 2026–Mar 2027)' : 'AY 2026–27 (Annual)',
            cycle: stuObj.billingCycle,
            dueDate: '2027-01-05',
            items: { tuition: b.tuition, transport: b.transport, daycare: b.daycare, activity: b.activity, discount: b.discount, lateFee: 0 },
            total: b.net, paid: 0, lastReminder: null, createdAt: TODAY,
          }, ...prev.invoices];
        }
        return { ...prev, students, invoices };
      });
    }
    toast(isNew ? `Enrolled ${stuObj.name}` : `Updated ${stuObj.name}`, 'success');
  };

  const toggleArchiveStudent = async (stu) => {
    const nextStatus = stu.status === 'Archived' ? 'Active' : 'Archived';
    if (supabase) {
      const { error } = await supabase.from('students').update({ status: nextStatus }).eq('id', stu.id);
      if (error) throw error;
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === stu.id ? { ...s, status: nextStatus } : s)),
      }));
    }
    toast(`${stu.name} ${nextStatus === 'Archived' ? 'archived' : 'restored'}`, 'info');
  };

  const recordPayment = async ({ invoiceId, studentId, amount, date, mode, reference, remarks, source = 'Desk' }) => {
    const inv = data.invoices.find((i) => i.id === invoiceId);
    if (!inv) return null;
    const payAmt = Math.min(invBalance(inv), Math.max(1, Math.round(Number(amount) || 0)));

    if (supabase) {
      const { data: rNo, error: seqErr } = await supabase.rpc('next_receipt_number');
      if (seqErr) throw seqErr;
      const pRow = {
        id: nextId('pay'), receipt_no: rNo, invoice_id: invoiceId, student_id: studentId,
        amount: payAmt, date, mode, reference: reference || '', remarks: remarks || '', source, voided: false,
      };
      const { error: pErr } = await supabase.from('payments').insert(pRow);
      if (pErr) throw pErr;
      const { error: iErr } = await supabase.from('invoices').update({ paid: inv.paid + payAmt }).eq('id', invoiceId);
      if (iErr) throw iErr;
      await fetchAllFromSupabase(session.user);
      toast(`Recorded ${payAmt.toLocaleString('en-IN')} · ${rNo}`, 'success');
      return mapPayment(pRow);
    } else {
      let created = null;
      persistLocal((prev) => {
        const rNo = prev.settings.receiptPrefix + String(prev.settings.nextReceiptSeq).padStart(4, '0');
        created = {
          id: nextId('pay'), receiptNo: rNo, invoiceId, studentId,
          amount: payAmt, date, mode, reference: reference || '', remarks: remarks || '', source, voided: false,
        };
        return {
          ...prev,
          settings: { ...prev.settings, nextReceiptSeq: prev.settings.nextReceiptSeq + 1 },
          invoices: prev.invoices.map((i) => (i.id === invoiceId ? { ...i, paid: i.paid + payAmt } : i)),
          payments: [created, ...prev.payments],
        };
      });
      toast(`Recorded ₹${payAmt.toLocaleString('en-IN')} · ${created.receiptNo}`, 'success');
      return created;
    }
  };

  const voidPayment = async (payment) => {
    const inv = data.invoices.find((i) => i.id === payment.invoiceId);
    if (supabase) {
      await supabase.from('payments').update({ voided: true }).eq('id', payment.id);
      if (inv) await supabase.from('invoices').update({ paid: Math.max(0, inv.paid - payment.amount) }).eq('id', inv.id);
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({
        ...prev,
        payments: prev.payments.map((p) => (p.id === payment.id ? { ...p, voided: true } : p)),
        invoices: prev.invoices.map((i) => (i.id === payment.invoiceId ? { ...i, paid: Math.max(0, i.paid - payment.amount) } : i)),
      }));
    }
    toast(`Receipt ${payment.receiptNo} voided`, 'warning');
  };

  const editInvoice = async (invId, items, dueDate) => {
    const clean = {
      tuition: Math.max(0, Number(items.tuition) || 0),
      transport: Math.max(0, Number(items.transport) || 0),
      daycare: Math.max(0, Number(items.daycare) || 0),
      activity: Math.max(0, Number(items.activity) || 0),
      lateFee: Math.max(0, Number(items.lateFee) || 0),
      discount: Math.max(0, Number(items.discount) || 0),
    };
    const total = Math.max(0, clean.tuition + clean.transport + clean.daycare + clean.activity + clean.lateFee - clean.discount);
    if (supabase) {
      await supabase.from('invoices').update({ items: clean, total, due_date: dueDate }).eq('id', invId);
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) => (i.id === invId ? { ...i, items: clean, total, dueDate } : i)),
      }));
    }
    toast('Invoice updated', 'success');
  };

  const bulkGenerateInvoices = async ({ cycle, period, dueDate, includeKit }) => {
    const eligible = data.students.filter(
      (s) => s.status === 'Active' && s.billingCycle === cycle && !data.invoices.some((i) => i.studentId === s.id && i.period.toLowerCase() === period.toLowerCase())
    );
    if (!eligible.length) { toast('No new invoices needed (already billed)', 'info'); return 0; }
    const newRows = eligible.map((s, idx) => {
      const b = calcCycleBreakdown(s, cycle, data.programs, data.transportRoutes, data.daycarePlans, includeKit);
      return {
        id: nextId('inv') + '_' + idx,
        invNo: `INV/${String(data.invoices.length + idx + 1).padStart(4, '0')}`,
        studentId: s.id, period, cycle, dueDate,
        items: { tuition: b.tuition, transport: b.transport, daycare: b.daycare, activity: b.activity, discount: b.discount, lateFee: 0 },
        total: b.net, paid: 0, lastReminder: null, createdAt: TODAY,
      };
    });
    if (supabase) {
      await supabase.from('invoices').insert(newRows.map((i) => ({
        id: i.id, inv_no: i.invNo, student_id: i.studentId, period: i.period, cycle: i.cycle,
        due_date: i.dueDate, items: i.items, total: i.total, paid: 0, last_reminder: null, created_at: i.createdAt,
      })));
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({ ...prev, invoices: [...newRows, ...prev.invoices] }));
    }
    toast(`Generated ${newRows.length} invoice(s) for ${period}`, 'success');
    return newRows.length;
  };

  const applyLateFees = async () => {
    const eligible = data.invoices.filter((i) => {
      const d = invDaysOverdue(i);
      return invBalance(i) > 0 && d > data.settings.graceDays && (!i.items.lateFee || Number(i.items.lateFee) === 0);
    });
    if (!eligible.length) { toast('All eligible overdue invoices already have late fees', 'info'); return; }
    const updates = eligible.map((i) => {
      const d = invDaysOverdue(i);
      const fee = data.settings.lateFeeType === 'per_day'
        ? (d - data.settings.graceDays) * data.settings.lateFeeAmount
        : data.settings.lateFeeAmount;
      return { id: i.id, items: { ...i.items, lateFee: fee }, total: i.total + fee };
    });
    if (supabase) {
      await Promise.all(updates.map((u) => supabase.from('invoices').update({ items: u.items, total: u.total }).eq('id', u.id)));
      await fetchAllFromSupabase(session.user);
    } else {
      const map = new Map(updates.map((u) => [u.id, u]));
      persistLocal((prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) => (map.has(i.id) ? { ...i, ...map.get(i.id) } : i)),
      }));
    }
    toast(`Applied late fee to ${updates.length} overdue invoice(s)`, 'success');
  };

  const logReminder = async (invId) => {
    if (!invId) return;
    if (supabase) {
      await supabase.from('invoices').update({ last_reminder: TODAY }).eq('id', invId);
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) => (i.id === invId ? { ...i, lastReminder: TODAY } : i)),
      }));
    }
    toast('Reminder logged', 'success');
  };

  const submitPaymentClaim = async ({ invoiceId, studentId, amount, utrReference, notes }) => {
    const claim = {
      id: nextId('claim'), invoiceId, studentId, amount: Number(amount),
      utrReference: utrReference.trim(), submittedAt: new Date().toISOString(), status: 'Pending', notes: notes || '',
    };
    if (supabase) {
      const { error } = await supabase.from('payment_claims').insert({
        id: claim.id, invoice_id: invoiceId, student_id: studentId, amount: claim.amount,
        utr_reference: claim.utrReference, submitted_by: session?.user?.id || null, status: 'Pending', notes: claim.notes,
      });
      if (error) throw error;
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({ ...prev, paymentClaims: [claim, ...prev.paymentClaims] }));
    }
    toast('Payment claim submitted for desk verification', 'success');
  };

  const resolvePaymentClaim = async (claim, approve) => {
    if (approve) {
      await recordPayment({
        invoiceId: claim.invoiceId, studentId: claim.studentId, amount: claim.amount,
        date: TODAY, mode: 'UPI', reference: claim.utrReference,
        remarks: `Verified Parent Portal claim (${claim.notes || 'UPI'})`, source: 'Parent Portal',
      });
    }
    const status = approve ? 'Approved' : 'Rejected';
    if (supabase) {
      await supabase.from('payment_claims').update({ status, reviewed_at: new Date().toISOString() }).eq('id', claim.id);
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({
        ...prev,
        paymentClaims: prev.paymentClaims.map((c) => (c.id === claim.id ? { ...c, status } : c)),
      }));
    }
    if (!approve) toast('Payment claim rejected', 'info');
  };

  const savePrograms = async (programs) => {
    if (supabase) {
      await Promise.all(programs.map((p) => supabase.from('programs').update({
        monthly_tuition: p.monthlyTuition, quarterly_tuition: p.quarterlyTuition,
        term_tuition: p.termTuition, annual_tuition: p.annualTuition, annual_kit: p.annualKit,
      }).eq('id', p.id)));
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({ ...prev, programs }));
    }
    toast('Tuition rates saved', 'success');
  };

  const addRoute = async (route) => {
    const r = { ...route, id: nextId('route') };
    if (supabase) {
      await supabase.from('transport_routes').insert({ id: r.id, name: r.name, zone: r.zone, vehicle: r.vehicle, monthly_fee: r.monthlyFee });
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({ ...prev, transportRoutes: [...prev.transportRoutes, r] }));
    }
    toast('Transport route added', 'success');
  };

  const deleteRoute = async (id) => {
    if (supabase) {
      await supabase.from('transport_routes').delete().eq('id', id);
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({
        ...prev,
        transportRoutes: prev.transportRoutes.filter((r) => r.id !== id),
        students: prev.students.map((s) => (s.transportId === id ? { ...s, transportId: 'none' } : s)),
      }));
    }
    toast('Transport route removed', 'info');
  };

  const addDaycare = async (plan) => {
    const d = { ...plan, id: nextId('dc') };
    if (supabase) {
      await supabase.from('daycare_plans').insert({ id: d.id, name: d.name, timing: d.timing, monthly_fee: d.monthlyFee });
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({ ...prev, daycarePlans: [...prev.daycarePlans, d] }));
    }
    toast('Daycare plan added', 'success');
  };

  const deleteDaycare = async (id) => {
    if (supabase) {
      await supabase.from('daycare_plans').delete().eq('id', id);
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({
        ...prev,
        daycarePlans: prev.daycarePlans.filter((d) => d.id !== id),
        students: prev.students.map((s) => (s.daycareId === id ? { ...s, daycareId: 'none' } : s)),
      }));
    }
    toast('Daycare plan removed', 'info');
  };

  const saveSettings = async (s) => {
    if (supabase) {
      await supabase.from('school_settings').upsert({
        id: 1, school_name: s.schoolName, tagline: s.tagline, academic_year: s.academicYear,
        address: s.address, phone: s.phone, email: s.email, reg_no: s.regNo, upi_id: s.upiId,
        receipt_prefix: s.receiptPrefix, grace_days: s.graceDays, late_fee_type: s.lateFeeType,
        late_fee_amount: s.lateFeeAmount, office_hours: s.officeHours,
      });
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({ ...prev, settings: { ...prev.settings, ...s } }));
    }
    toast('School settings saved', 'success');
  };

  const saveTemplate = async (id, body) => {
    if (supabase) {
      await supabase.from('reminder_templates').update({ body }).eq('id', id);
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({ ...prev, templates: prev.templates.map((t) => (t.id === id ? { ...t, body } : t)) }));
    }
    toast('Template saved', 'success');
  };

  const saveExpense = async (exp, isNew) => {
    if (supabase) {
      const row = { id: exp.id, date: exp.date, category: exp.category, vendor: exp.vendor, description: exp.description, amount: exp.amount, mode: exp.mode, ref: exp.ref, recurring: exp.recurring };
      const { error } = isNew ? await supabase.from('expenses').insert(row) : await supabase.from('expenses').update(row).eq('id', exp.id);
      if (error) throw error;
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({
        ...prev,
        expenses: isNew ? [exp, ...prev.expenses] : prev.expenses.map((e) => (e.id === exp.id ? exp : e)),
      }));
    }
    toast(isNew ? 'Expense added' : 'Expense updated', 'success');
  };

  const deleteExpense = async (id) => {
    if (supabase) {
      await supabase.from('expenses').delete().eq('id', id);
      await fetchAllFromSupabase(session.user);
    } else {
      persistLocal((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    }
    toast('Expense deleted', 'info');
  };

  const loadSampleIntoCloud = async () => {
    const sample = buildDefaultState();
    if (supabase) {
      setLoading(true);
      try {
        await supabase.from('students').upsert(sample.students.map(toStudentRow));
        await supabase.from('invoices').upsert(sample.invoices.map((i) => ({
          id: i.id, inv_no: i.invNo, student_id: i.studentId, period: i.period, cycle: i.cycle,
          due_date: i.dueDate, items: i.items, total: i.total, paid: i.paid, last_reminder: i.lastReminder, created_at: i.createdAt,
        })));
        await supabase.from('payments').upsert(sample.payments.map((p) => ({
          id: p.id, receipt_no: p.receiptNo, invoice_id: p.invoiceId, student_id: p.studentId,
          amount: p.amount, date: p.date, mode: p.mode, reference: p.reference, remarks: p.remarks, source: p.source, voided: p.voided,
        })));
        await supabase.from('expenses').upsert(sample.expenses);
        await supabase.from('school_settings').update({ next_receipt_seq: sample.settings.nextReceiptSeq }).eq('id', 1);
        await fetchAllFromSupabase(session.user);
        toast('Sample demo data loaded into Supabase!', 'success');
      } catch (err) {
        toast('Failed to load sample data: ' + err.message, 'error');
      } finally {
        setLoading(false);
      }
    } else {
      persistLocal(sample);
      toast('Demo data restored', 'success');
    }
  };

  const importBackup = (parsed) => {
    if (!parsed?.students || !parsed?.invoices || !parsed?.settings) throw new Error('Invalid backup JSON');
    if (isSupabaseConfigured) throw new Error('Restore JSON directly in Demo Mode or import via Supabase SQL/CSV');
    persistLocal({ ...parsed, paymentClaims: parsed.paymentClaims || [] });
    toast('Backup restored', 'success');
  };

  const value = {
    isSupabaseConfigured,
    theme, toggleTheme: () => setTheme((t) => (t === 'light' ? 'dark' : 'light')),
    session, profile, isStaff, loading,
    data, toasts, toast,
    signIn, signUp, resetPassword, signOut, switchDemoRole,
    saveStudent, toggleArchiveStudent, recordPayment, voidPayment, editInvoice,
    bulkGenerateInvoices, applyLateFees, logReminder, submitPaymentClaim, resolvePaymentClaim,
    savePrograms, addRoute, deleteRoute, addDaycare, deleteDaycare, saveSettings, saveTemplate,
    saveExpense, deleteExpense, loadSampleIntoCloud, importBackup,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
