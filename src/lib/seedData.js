import { CYCLE_MONTHS } from './format.js';

export function buildDefaultState() {
  const settings = {
    schoolName: 'Wow Kids',
    tagline: 'Preschool & Daycare',
    academicYear: '2026–27',
    address: '18, Blossom Avenue, Indiranagar, Bengaluru 560038',
    phone: '+91 98450 22310',
    email: 'fees@wowkidspreschool.in',
    regNo: 'KA/BLR/EC/2021-4829',
    upiId: 'wowkids.preschool@upi',
    receiptPrefix: 'WK/2026-27/',
    nextReceiptSeq: 1,
    graceDays: 5,
    lateFeeType: 'flat',
    lateFeeAmount: 250,
    officeHours: 'Mon–Sat · 8:30 AM – 6:30 PM',
  };

  const programs = [
    { id: 'playgroup', name: 'Playgroup', ageGroup: '1.8 – 2.5 yrs', monthlyTuition: 3800, quarterlyTuition: 10800, termTuition: 14000, annualTuition: 40000, annualKit: 3500, sortOrder: 1 },
    { id: 'nursery', name: 'Nursery', ageGroup: '2.5 – 3.5 yrs', monthlyTuition: 4200, quarterlyTuition: 12000, termTuition: 15600, annualTuition: 44500, annualKit: 4000, sortOrder: 2 },
    { id: 'lkg', name: 'LKG', ageGroup: '3.5 – 4.5 yrs', monthlyTuition: 4600, quarterlyTuition: 13200, termTuition: 17000, annualTuition: 49000, annualKit: 4500, sortOrder: 3 },
    { id: 'ukg', name: 'UKG', ageGroup: '4.5 – 5.5 yrs', monthlyTuition: 5000, quarterlyTuition: 14400, termTuition: 18500, annualTuition: 53000, annualKit: 4800, sortOrder: 4 },
    { id: 'daycare_only', name: 'Daycare Only', ageGroup: '1.5 – 8 yrs', monthlyTuition: 0, quarterlyTuition: 0, termTuition: 0, annualTuition: 0, annualKit: 1500, sortOrder: 5 },
  ];

  const transportRoutes = [
    { id: 'none', name: 'No Transport (Self Drop)', zone: '—', vehicle: '—', monthlyFee: 0 },
    { id: 'route_a', name: 'Route A · Indiranagar / Domlur', zone: '0 – 2 km', vehicle: 'Van KA-03-MN-4120', monthlyFee: 1400 },
    { id: 'route_b', name: 'Route B · Ulsoor / Koramangala', zone: '2 – 5 km', vehicle: 'Van KA-03-MN-4128', monthlyFee: 1900 },
    { id: 'route_c', name: 'Route C · HSR / Whitefield Edge', zone: '5 – 8 km', vehicle: 'Van KA-03-MN-5012', monthlyFee: 2500 },
  ];

  const daycarePlans = [
    { id: 'none', name: 'No Daycare', timing: 'Regular School Hours', monthlyFee: 0 },
    { id: 'half_day', name: 'Half-Day Care', timing: '12:30 PM – 3:30 PM (incl. Lunch)', monthlyFee: 3200 },
    { id: 'full_day', name: 'Full-Day Care', timing: '9:00 AM – 6:30 PM (Meals + Nap)', monthlyFee: 5800 },
    { id: 'extended', name: 'Evening Extended Care', timing: '3:30 PM – 7:00 PM (Snack + Play)', monthlyFee: 2600 },
  ];

  const templates = [
    { id: 'tpl_due_soon', name: 'Friendly Due Soon', type: 'Reminder', body: "Hello {parent}, warm greetings from {school}! This is a gentle reminder that {student}'s fee of {amount} for {period} is due on {dueDate}. You can pay via UPI ({upiId}) or at the school desk. Thank you!" },
    { id: 'tpl_overdue_gentle', name: 'Overdue Gentle Nudge', type: 'Overdue', body: "Dear {parent}, we noticed {student}'s fee of {amount} for {period} (due {dueDate}) is still pending. Requesting you to kindly clear it at your earliest via UPI ({upiId}). Please ignore if already paid. – {school}" },
    { id: 'tpl_overdue_urgent', name: 'Urgent Overdue + Late Fee', type: 'Overdue', body: "Dear {parent}, {student}'s fee balance of {amount} for {period} is overdue since {dueDate} (incl. applicable late fee of {lateFee}). Kindly complete payment today via UPI ({upiId}) or contact {school} office to avoid disruption to transport/daycare services." },
    { id: 'tpl_receipt', name: 'Payment Receipt Thanks', type: 'Receipt', body: 'Thank you {parent}! We have received {amount} for {student} ({period}). Official Receipt No: {receiptNo}. Warm regards, {school}.' },
    { id: 'tpl_addon_renewal', name: 'Transport / Daycare Renewal', type: 'Add-on', body: "Hi {parent}, a quick note from {school} that {student}'s upcoming cycle ({period}) includes active Transport/Daycare add-ons. Total payable: {amount} by {dueDate}. Reach out if you'd like to modify your plan." },
  ];

  const students = [
    { id: 'stu_101', rollNo: 'WK-101', name: 'Aarav Sharma', dob: '2021-06-14', programId: 'ukg', section: 'A', parentName: 'Rajesh Sharma', relation: 'Father', phone: '9845112201', email: 'sharma.family@mail.in', address: '12th Main, Indiranagar', billingCycle: 'Quarterly', transportId: 'route_a', daycareId: 'half_day', concessionType: 'percent', concessionValue: 10, concessionReason: 'Sibling Discount (10%)', admissionDate: '2024-04-02', status: 'Active', notes: 'Sibling of Anaya Sharma (WK-102)' },
    { id: 'stu_102', rollNo: 'WK-102', name: 'Anaya Sharma', dob: '2024-02-19', programId: 'playgroup', section: 'A', parentName: 'Priya Sharma', relation: 'Mother', phone: '9845112202', email: 'sharma.family@mail.in', address: '12th Main, Indiranagar', billingCycle: 'Monthly', transportId: 'route_a', daycareId: 'none', concessionType: 'percent', concessionValue: 10, concessionReason: 'Sibling Discount (10%)', admissionDate: '2026-04-01', status: 'Active', notes: 'Allergy-free diet' },
    { id: 'stu_103', rollNo: 'WK-103', name: 'Vihaan Reddy', dob: '2022-11-08', programId: 'lkg', section: 'A', parentName: 'Karthik Reddy', relation: 'Father', phone: '9880223304', email: 'karthik.r@mail.in', address: '4th Cross, Domlur', billingCycle: 'Monthly', transportId: 'route_b', daycareId: 'extended', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2025-04-03', status: 'Active', notes: '' },
    { id: 'stu_104', rollNo: 'WK-104', name: 'Myra Kapoor', dob: '2023-05-22', programId: 'nursery', section: 'B', parentName: 'Neha Kapoor', relation: 'Mother', phone: '9900334405', email: 'neha.kapoor@mail.in', address: 'CMH Road, Indiranagar', billingCycle: 'Term-wise', transportId: 'none', daycareId: 'half_day', concessionType: 'flat', concessionValue: 500, concessionReason: 'Early Bird', admissionDate: '2025-06-01', status: 'Active', notes: '' },
    { id: 'stu_105', rollNo: 'WK-105', name: 'Diya Nair', dob: '2021-09-10', programId: 'ukg', section: 'A', parentName: 'Arjun Nair', relation: 'Father', phone: '9741445506', email: 'arjun.nair@mail.in', address: 'Koramangala 4th Block', billingCycle: 'Monthly', transportId: 'route_b', daycareId: 'full_day', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2024-04-10', status: 'Active', notes: 'Needs vegetarian meals' },
    { id: 'stu_106', rollNo: 'WK-106', name: 'Kabir Verma', dob: '2023-08-15', programId: 'nursery', section: 'A', parentName: 'Sneha Verma', relation: 'Mother', phone: '9845556607', email: 'sneha.verma@mail.in', address: 'Ulsoor Lake Road', billingCycle: 'Quarterly', transportId: 'route_b', daycareId: 'none', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2025-04-05', status: 'Active', notes: '' },
    { id: 'stu_107', rollNo: 'WK-107', name: 'Saanvi Joshi', dob: '2024-04-12', programId: 'playgroup', section: 'B', parentName: 'Rohan Joshi', relation: 'Father', phone: '9611667708', email: 'rohan.joshi@mail.in', address: 'HAL 2nd Stage', billingCycle: 'Monthly', transportId: 'route_a', daycareId: 'half_day', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2026-04-01', status: 'Active', notes: '' },
    { id: 'stu_108', rollNo: 'WK-108', name: 'Reyansh Patel', dob: '2022-03-30', programId: 'lkg', section: 'B', parentName: 'Meera Patel', relation: 'Mother', phone: '9980778809', email: 'meera.patel@mail.in', address: 'HSR Layout Sector 2', billingCycle: 'Annual', transportId: 'route_c', daycareId: 'none', concessionType: 'percent', concessionValue: 5, concessionReason: 'Annual Full Pay (5%)', admissionDate: '2024-06-15', status: 'Active', notes: 'Paid full year upfront' },
    { id: 'stu_109', rollNo: 'WK-109', name: 'Aanya Iyer', dob: '2021-12-03', programId: 'ukg', section: 'B', parentName: 'Suresh Iyer', relation: 'Father', phone: '9844889910', email: 'suresh.iyer@mail.in', address: 'Cambridge Layout', billingCycle: 'Term-wise', transportId: 'route_a', daycareId: 'extended', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2024-04-04', status: 'Active', notes: '' },
    { id: 'stu_110', rollNo: 'WK-110', name: 'Vivaan Gupta', dob: '2023-01-25', programId: 'nursery', section: 'A', parentName: 'Ankit Gupta', relation: 'Father', phone: '9739990011', email: 'ankit.gupta@mail.in', address: 'Murugeshpalya', billingCycle: 'Monthly', transportId: 'route_c', daycareId: 'full_day', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2025-05-01', status: 'Active', notes: 'Parent travels frequently' },
    { id: 'stu_111', rollNo: 'WK-111', name: 'Ishita Mehta', dob: '2022-07-18', programId: 'lkg', section: 'A', parentName: 'Divya Mehta', relation: 'Mother', phone: '9886101112', email: 'divya.mehta@mail.in', address: 'Defence Colony', billingCycle: 'Quarterly', transportId: 'none', daycareId: 'half_day', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2025-04-01', status: 'Active', notes: '' },
    { id: 'stu_112', rollNo: 'WK-112', name: 'Atharv Kulkarni', dob: '2024-01-05', programId: 'playgroup', section: 'A', parentName: 'Nikhil Kulkarni', relation: 'Father', phone: '9945202213', email: 'nikhil.k@mail.in', address: '100ft Road, Indiranagar', billingCycle: 'Term-wise', transportId: 'none', daycareId: 'none', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2026-04-06', status: 'Active', notes: '' },
    { id: 'stu_113', rollNo: 'WK-113', name: 'Zoya Siddiqui', dob: '2020-10-14', programId: 'daycare_only', section: 'DC', parentName: 'Farhan Siddiqui', relation: 'Father', phone: '9845303314', email: 'farhan.s@mail.in', address: 'Domlur 2nd Stage', billingCycle: 'Monthly', transportId: 'route_a', daycareId: 'full_day', concessionType: 'flat', concessionValue: 0, concessionReason: '', admissionDate: '2026-04-01', status: 'Active', notes: 'After-school care + pickup' },
    { id: 'stu_114', rollNo: 'WK-114', name: 'Advait Rao', dob: '2022-02-09', programId: 'daycare_only', section: 'DC', parentName: 'Kavitha Rao', relation: 'Mother', phone: '9632404415', email: 'kavitha.rao@mail.in', address: 'Old Airport Road', billingCycle: 'Quarterly', transportId: 'none', daycareId: 'half_day', concessionType: 'flat', concessionValue: 500, concessionReason: 'Staff Referral', admissionDate: '2026-05-01', status: 'Active', notes: '' },
  ];

  function calcItems(stu, cycle, kit) {
    const prog = programs.find((p) => p.id === stu.programId);
    const tr = transportRoutes.find((t) => t.id === stu.transportId);
    const dc = daycarePlans.find((d) => d.id === stu.daycareId);
    const mult = CYCLE_MONTHS[cycle] || 1;
    const tuition = cycle === 'Monthly' ? prog.monthlyTuition : cycle === 'Quarterly' ? prog.quarterlyTuition : cycle === 'Term-wise' ? prog.termTuition : prog.annualTuition;
    const transport = tr.monthlyFee * mult;
    const daycare = dc.monthlyFee * mult;
    const activity = kit ? prog.annualKit : 0;
    const gross = tuition + transport + daycare + activity;
    const discount = stu.concessionType === 'percent' ? Math.round(((tuition + activity) * stu.concessionValue) / 100) : Math.min(gross, stu.concessionValue);
    return { tuition, transport, daycare, activity, discount, lateFee: 0 };
  }

  const invoices = [];
  const payments = [];
  let invSeq = 1;
  let recSeq = 1;
  const modeCycle = ['UPI', 'Bank Transfer', 'UPI', 'Card', 'Cash', 'UPI', 'Cheque'];

  function addInv(stu, period, dueDate, cycle, kit, payCfg) {
    const items = calcItems(stu, cycle, kit);
    if (payCfg.lateFee) items.lateFee = payCfg.lateFee;
    const total = Math.max(0, items.tuition + items.transport + items.daycare + items.activity + items.lateFee - items.discount);
    const inv = {
      id: `inv_${String(invSeq).padStart(4, '0')}`,
      invNo: `INV/${String(invSeq).padStart(4, '0')}`,
      studentId: stu.id,
      period, cycle, dueDate, items, total, paid: 0,
      lastReminder: payCfg.lastReminder || null,
      createdAt: payCfg.createdAt || dueDate,
    };
    invSeq++;
    invoices.push(inv);

    if (payCfg.payAmount > 0) {
      const amt = Math.min(total, payCfg.payAmount);
      inv.paid = amt;
      const mode = payCfg.mode || modeCycle[recSeq % modeCycle.length];
      const refs = {
        UPI: `UTR43${String(recSeq).padStart(4, '0')}8891`,
        'Bank Transfer': `NEFT26${String(recSeq).padStart(5, '0')}`,
        Card: `CARD-****${4100 + recSeq}`,
        Cash: 'CASH-DESK',
        Cheque: `CHQ-${620100 + recSeq}`,
      };
      payments.push({
        id: `pay_${String(recSeq).padStart(4, '0')}`,
        receiptNo: settings.receiptPrefix + String(recSeq).padStart(4, '0'),
        invoiceId: inv.id,
        studentId: stu.id,
        amount: amt,
        date: payCfg.payDate || dueDate,
        mode,
        reference: refs[mode] || '',
        remarks: payCfg.remarks || (amt < total ? 'Partial payment received' : 'Full cycle fee settled'),
        source: 'Desk',
        voided: false,
      });
      recSeq++;
    }
  }

  const mPeriods = [
    { key: 'Apr 2026', due: '2026-04-05', kit: true },
    { key: 'May 2026', due: '2026-05-05', kit: false },
    { key: 'Jun 2026', due: '2026-06-05', kit: false },
    { key: 'Jul 2026', due: '2026-07-05', kit: false },
    { key: 'Aug 2026', due: '2026-08-05', kit: false },
    { key: 'Sep 2026', due: '2026-09-05', kit: false },
    { key: 'Oct 2026', due: '2026-10-05', kit: false },
    { key: 'Nov 2026', due: '2026-11-05', kit: false },
    { key: 'Dec 2026', due: '2026-12-05', kit: false },
  ];
  const qPeriods = [
    { key: 'Q1 (Apr–Jun 2026)', due: '2026-04-10', kit: true },
    { key: 'Q2 (Jul–Sep 2026)', due: '2026-07-10', kit: false },
    { key: 'Q3 (Oct–Dec 2026)', due: '2026-10-10', kit: false },
  ];
  const tPeriods = [
    { key: 'Term 1 (Apr–Jul 2026)', due: '2026-04-10', kit: true },
    { key: 'Term 2 (Aug–Nov 2026)', due: '2026-08-10', kit: false },
    { key: 'Term 3 (Dec 2026–Mar 2027)', due: '2026-12-10', kit: false },
  ];

  students.forEach((stu) => {
    if (stu.billingCycle === 'Monthly') {
      mPeriods.forEach((mp, idx) => {
        const it = calcItems(stu, 'Monthly', mp.kit);
        const est = it.tuition + it.transport + it.daycare + it.activity - it.discount;
        let cfg = { payAmount: est, payDate: mp.due.replace('-05', idx % 2 === 0 ? '-03' : '-06') };
        if (stu.id === 'stu_102' && idx === 8) cfg = { payAmount: 0, lastReminder: '2026-12-18' };
        else if (stu.id === 'stu_103' && idx >= 7) cfg = idx === 7 ? { payAmount: Math.round(est * 0.5), payDate: '2026-11-12', lateFee: 250, lastReminder: '2026-12-15' } : { payAmount: 0 };
        else if (stu.id === 'stu_105' && idx === 8) cfg = { payAmount: Math.round(est * 0.6), payDate: '2026-12-12' };
        else if (stu.id === 'stu_110' && idx === 8) cfg = { payAmount: 0, lateFee: 250, lastReminder: '2026-12-20' };
        else if (stu.id === 'stu_113' && idx === 8) cfg = { payAmount: 0 };
        addInv(stu, mp.key, mp.due, 'Monthly', mp.kit, cfg);
      });
      if (stu.id === 'stu_107' || stu.id === 'stu_105') {
        addInv(stu, 'Jan 2027', '2027-01-05', 'Monthly', false, { payAmount: 0, createdAt: '2026-12-22' });
      }
    } else if (stu.billingCycle === 'Quarterly') {
      qPeriods.forEach((qp, idx) => {
        const it = calcItems(stu, 'Quarterly', qp.kit);
        const est = it.tuition + it.transport + it.daycare + it.activity - it.discount;
        let cfg = { payAmount: est, payDate: qp.due.replace('-10', '-08') };
        if (stu.id === 'stu_106' && idx === 2) cfg = { payAmount: 10000, payDate: '2026-10-20', lateFee: 250, lastReminder: '2026-12-10' };
        else if (stu.id === 'stu_111' && idx === 2) cfg = { payAmount: 0, lastReminder: '2026-12-01' };
        addInv(stu, qp.key, qp.due, 'Quarterly', qp.kit, cfg);
      });
    } else if (stu.billingCycle === 'Term-wise') {
      tPeriods.forEach((tp, idx) => {
        const it = calcItems(stu, 'Term-wise', tp.kit);
        const est = it.tuition + it.transport + it.daycare + it.activity - it.discount;
        let cfg = { payAmount: est, payDate: tp.due.replace('-10', '-09') };
        if (stu.id === 'stu_109' && idx === 2) cfg = { payAmount: 0 };
        else if (stu.id === 'stu_112' && idx === 2) cfg = { payAmount: Math.round(est * 0.4), payDate: '2026-12-18' };
        addInv(stu, tp.key, tp.due, 'Term-wise', tp.kit, cfg);
      });
    } else {
      const it = calcItems(stu, 'Annual', true);
      const est = it.tuition + it.transport + it.daycare + it.activity - it.discount;
      addInv(stu, 'AY 2026–27 (Annual)', '2026-04-10', 'Annual', true, { payAmount: est, payDate: '2026-04-04', mode: 'Bank Transfer', remarks: 'Full year prepaid with 5% annual discount' });
    }
  });

  settings.nextReceiptSeq = recSeq;

  const sampleClaimInv = invoices.find((i) => i.studentId === 'stu_102' && i.period === 'Dec 2026');
  const paymentClaims = sampleClaimInv ? [
    {
      id: 'claim_1',
      invoiceId: sampleClaimInv.id,
      studentId: 'stu_102',
      amount: sampleClaimInv.total,
      utrReference: '436019884512',
      submittedAt: '2026-12-25T16:20:00Z',
      status: 'Pending',
      notes: 'Paid via Google Pay (Priya Sharma)',
    },
  ] : [];

  const expenses = [
    { id: 'exp_1', date: '2026-04-02', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'April payroll', amount: 44000, mode: 'Bank Transfer', ref: 'SAL-APR26', recurring: true },
    { id: 'exp_2', date: '2026-04-05', category: 'Rent & Utilities', vendor: 'Blossom Properties', description: 'School premise lease', amount: 22000, mode: 'Bank Transfer', ref: 'RNT-APR26', recurring: true },
    { id: 'exp_3', date: '2026-04-14', category: 'Learning Materials & Toys', vendor: 'Montessori World India', description: 'Annual classroom kits & flashcards', amount: 14500, mode: 'Card', ref: 'INV-MW-902', recurring: false },
    { id: 'exp_4', date: '2026-05-03', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'May payroll', amount: 44000, mode: 'Bank Transfer', ref: 'SAL-MAY26', recurring: true },
    { id: 'exp_5', date: '2026-05-06', category: 'Rent & Utilities', vendor: 'Blossom Properties', description: 'School rent + EB bill', amount: 23500, mode: 'Bank Transfer', ref: 'RNT-MAY26', recurring: true },
    { id: 'exp_6', date: '2026-05-18', category: 'Transport & Fuel', vendor: 'HP Petrol Bunk & Van Service', description: 'Diesel + brake service (2 vans)', amount: 6800, mode: 'UPI', ref: 'UPI-FUEL-05', recurring: true },
    { id: 'exp_7', date: '2026-06-02', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'June payroll', amount: 44500, mode: 'Bank Transfer', ref: 'SAL-JUN26', recurring: true },
    { id: 'exp_8', date: '2026-06-08', category: 'Daycare Meals & Snacks', vendor: 'FreshBasket Organics', description: 'Monthly milk, fruits & groceries', amount: 8400, mode: 'UPI', ref: 'UPI-GRO-06', recurring: true },
    { id: 'exp_9', date: '2026-06-19', category: 'Rent & Utilities', vendor: 'Blossom Properties', description: 'Lease & internet', amount: 23200, mode: 'Bank Transfer', ref: 'RNT-JUN26', recurring: true },
    { id: 'exp_10', date: '2026-07-02', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'July payroll', amount: 44500, mode: 'Bank Transfer', ref: 'SAL-JUL26', recurring: true },
    { id: 'exp_11', date: '2026-07-12', category: 'Transport & Fuel', vendor: 'HP Petrol Bunk', description: 'Van fuel (3 routes)', amount: 7200, mode: 'Card', ref: 'FUEL-JUL26', recurring: true },
    { id: 'exp_12', date: '2026-07-22', category: 'Cleaning & Safety', vendor: 'SafeKids Hygiene', description: 'Sanitization & CCTV maintenance', amount: 4800, mode: 'UPI', ref: 'HYG-221', recurring: false },
    { id: 'exp_13', date: '2026-08-03', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'August payroll', amount: 44500, mode: 'Bank Transfer', ref: 'SAL-AUG26', recurring: true },
    { id: 'exp_14', date: '2026-08-14', category: 'Events & Celebrations', vendor: 'Rainbow Decor & Craft', description: 'Independence Day & Janmashtami props', amount: 5400, mode: 'UPI', ref: 'EVT-0814', recurring: false },
    { id: 'exp_15', date: '2026-08-20', category: 'Daycare Meals & Snacks', vendor: 'FreshBasket Organics', description: 'Groceries & lunch ingredients', amount: 8800, mode: 'UPI', ref: 'UPI-GRO-08', recurring: true },
    { id: 'exp_16', date: '2026-09-02', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'September payroll', amount: 44500, mode: 'Bank Transfer', ref: 'SAL-SEP26', recurring: true },
    { id: 'exp_17', date: '2026-09-05', category: 'Rent & Utilities', vendor: 'Blossom Properties', description: 'Lease + water & power', amount: 23400, mode: 'Bank Transfer', ref: 'RNT-SEP26', recurring: true },
    { id: 'exp_18', date: '2026-10-03', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'October payroll + festival bonus', amount: 52000, mode: 'Bank Transfer', ref: 'SAL-OCT26', recurring: true },
    { id: 'exp_19', date: '2026-10-16', category: 'Transport & Fuel', vendor: 'HP Petrol Bunk & Insurance', description: 'Diesel & van fitness check', amount: 7800, mode: 'Card', ref: 'TRN-OCT26', recurring: true },
    { id: 'exp_20', date: '2026-11-04', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'November payroll', amount: 44500, mode: 'Bank Transfer', ref: 'SAL-NOV26', recurring: true },
    { id: 'exp_21', date: '2026-11-12', category: 'Events & Celebrations', vendor: 'Little Stars Events', description: "Children's Day carnival & gifts", amount: 7400, mode: 'UPI', ref: 'EVT-1112', recurring: false },
    { id: 'exp_22', date: '2026-11-18', category: 'Daycare Meals & Snacks', vendor: 'FreshBasket Organics', description: 'Groceries & seasonal fruits', amount: 8900, mode: 'UPI', ref: 'UPI-GRO-11', recurring: true },
    { id: 'exp_23', date: '2026-12-03', category: 'Salaries & Staff', vendor: 'Teaching & Care Team (4 staff)', description: 'December payroll', amount: 44500, mode: 'Bank Transfer', ref: 'SAL-DEC26', recurring: true },
    { id: 'exp_24', date: '2026-12-06', category: 'Rent & Utilities', vendor: 'Blossom Properties', description: 'December premise lease & power', amount: 23000, mode: 'Bank Transfer', ref: 'RNT-DEC26', recurring: true },
    { id: 'exp_25', date: '2026-12-15', category: 'Admin & Software', vendor: 'Cloud & SMS Credits', description: 'Annual SMS pack & stationery', amount: 3200, mode: 'Card', ref: 'ADM-DEC26', recurring: false },
  ];

  return { settings, programs, transportRoutes, daycarePlans, templates, students, invoices, payments, paymentClaims, expenses };
}
