-- =============================================================================
-- Wow Kids Preschool & Daycare Fee Manager — Initial Seed Data
-- Run this right after schema.sql (safe to re-run; uses ON CONFLICT DO NOTHING)
-- =============================================================================

insert into public.school_settings (
  id, school_name, tagline, academic_year, address, phone, email, reg_no,
  upi_id, receipt_prefix, next_receipt_seq, grace_days, late_fee_type, late_fee_amount, office_hours
) values (
  1, 'Wow Kids', 'Preschool & Daycare', '2026–27',
  '18, Blossom Avenue, Indiranagar, Bengaluru 560038',
  '+91 98450 22310', 'fees@wowkidspreschool.in', 'KA/BLR/EC/2021-4829',
  'wowkids.preschool@upi', 'WK/2026-27/', 1, 5, 'flat', 250, 'Mon–Sat · 8:30 AM – 6:30 PM'
) on conflict (id) do nothing;

insert into public.programs (id, name, age_group, monthly_tuition, quarterly_tuition, term_tuition, annual_tuition, annual_kit, sort_order) values
  ('playgroup', 'Playgroup', '1.8 – 2.5 yrs', 3800, 10800, 14000, 40000, 3500, 1),
  ('nursery', 'Nursery', '2.5 – 3.5 yrs', 4200, 12000, 15600, 44500, 4000, 2),
  ('lkg', 'LKG', '3.5 – 4.5 yrs', 4600, 13200, 17000, 49000, 4500, 3),
  ('ukg', 'UKG', '4.5 – 5.5 yrs', 5000, 14400, 18500, 53000, 4800, 4),
  ('daycare_only', 'Daycare Only', '1.5 – 8 yrs', 0, 0, 0, 0, 1500, 5)
on conflict (id) do nothing;

insert into public.transport_routes (id, name, zone, vehicle, monthly_fee) values
  ('none', 'No Transport (Self Drop)', '—', '—', 0),
  ('route_a', 'Route A · Indiranagar / Domlur', '0 – 2 km', 'Van KA-03-MN-4120', 1400),
  ('route_b', 'Route B · Ulsoor / Koramangala', '2 – 5 km', 'Van KA-03-MN-4128', 1900),
  ('route_c', 'Route C · HSR / Whitefield Edge', '5 – 8 km', 'Van KA-03-MN-5012', 2500)
on conflict (id) do nothing;

insert into public.daycare_plans (id, name, timing, monthly_fee) values
  ('none', 'No Daycare', 'Regular School Hours', 0),
  ('half_day', 'Half-Day Care', '12:30 PM – 3:30 PM (incl. Lunch)', 3200),
  ('full_day', 'Full-Day Care', '9:00 AM – 6:30 PM (Meals + Nap)', 5800),
  ('extended', 'Evening Extended Care', '3:30 PM – 7:00 PM (Snack + Play)', 2600)
on conflict (id) do nothing;

insert into public.reminder_templates (id, name, type, body) values
  ('tpl_due_soon', 'Friendly Due Soon', 'Reminder', 'Hello {parent}, warm greetings from {school}! This is a gentle reminder that {student}''s fee of {amount} for {period} is due on {dueDate}. You can pay via UPI ({upiId}) or at the school desk. Thank you!'),
  ('tpl_overdue_gentle', 'Overdue Gentle Nudge', 'Overdue', 'Dear {parent}, we noticed {student}''s fee of {amount} for {period} (due {dueDate}) is still pending. Requesting you to kindly clear it at your earliest via UPI ({upiId}). Please ignore if already paid. – {school}'),
  ('tpl_overdue_urgent', 'Urgent Overdue + Late Fee', 'Overdue', 'Dear {parent}, {student}''s fee balance of {amount} for {period} is overdue since {dueDate} (incl. applicable late fee of {lateFee}). Kindly complete payment today via UPI ({upiId}) or contact {school} office to avoid disruption to transport/daycare services.'),
  ('tpl_receipt', 'Payment Receipt Thanks', 'Receipt', 'Thank you {parent}! We have received {amount} for {student} ({period}). Official Receipt No: {receiptNo}. Warm regards, {school}.'),
  ('tpl_addon_renewal', 'Transport / Daycare Renewal', 'Add-on', 'Hi {parent}, a quick note from {school} that {student}''s upcoming cycle ({period}) includes active Transport/Daycare add-ons. Total payable: {amount} by {dueDate}. Reach out if you''d like to modify your plan.')
on conflict (id) do nothing;

-- Optional: once signed in as Admin, you can click "Load Sample Demo Data"
-- in Settings -> Database Tools inside the app to populate 14 sample students,
-- 78 invoices, 70 receipts, and 25 expenses in one click!
