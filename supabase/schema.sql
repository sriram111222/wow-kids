-- =============================================================================
-- Wow Kids Preschool & Daycare Fee Manager — Supabase Schema & RLS Policies
-- Run this entire script once in Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Profiles (links auth.users to app role)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'parent' check (role in ('admin', 'staff', 'parent')),
  created_at timestamptz not null default now()
);

-- Automatically create a profile when someone signs up.
-- First registered user becomes 'admin'; subsequent sign-ups default to 'parent'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  if not exists (select 1 from public.profiles limit 1) then
    v_role := 'admin';
  else
    v_role := 'parent';
  end if;

  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'user'), '@', 1)),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    v_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper functions for RLS (SECURITY DEFINER avoids recursive RLS reads)
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'staff')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.current_user_email()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce(auth.jwt()->>'email', ''));
$$;

-- 2. School settings (singleton row id = 1)
create table if not exists public.school_settings (
  id int primary key default 1 check (id = 1),
  school_name text not null default 'Wow Kids',
  tagline text not null default 'Preschool & Daycare',
  academic_year text not null default '2026–27',
  address text not null default '',
  phone text not null default '',
  email text not null default '',
  reg_no text not null default '',
  upi_id text not null default '',
  receipt_prefix text not null default 'WK/2026-27/',
  next_receipt_seq int not null default 1,
  grace_days int not null default 5,
  late_fee_type text not null default 'flat' check (late_fee_type in ('flat', 'per_day')),
  late_fee_amount numeric not null default 250,
  office_hours text not null default 'Mon–Sat · 8:30 AM – 6:30 PM',
  updated_at timestamptz not null default now()
);

-- 3. Programs / Tuition Tiers
create table if not exists public.programs (
  id text primary key,
  name text not null,
  age_group text not null default '',
  monthly_tuition numeric not null default 0,
  quarterly_tuition numeric not null default 0,
  term_tuition numeric not null default 0,
  annual_tuition numeric not null default 0,
  annual_kit numeric not null default 0,
  sort_order int not null default 0
);

-- 4. Transport Routes
create table if not exists public.transport_routes (
  id text primary key,
  name text not null,
  zone text not null default '—',
  vehicle text not null default '—',
  monthly_fee numeric not null default 0
);

-- 5. Daycare Plans
create table if not exists public.daycare_plans (
  id text primary key,
  name text not null,
  timing text not null default '',
  monthly_fee numeric not null default 0
);

-- 6. Reminder Templates
create table if not exists public.reminder_templates (
  id text primary key,
  name text not null,
  type text not null default 'Reminder',
  body text not null
);

-- 7. Students
create table if not exists public.students (
  id text primary key default gen_random_uuid()::text,
  roll_no text not null unique,
  name text not null,
  dob text not null default '2023-01-01',
  program_id text not null references public.programs(id),
  section text not null default 'A',
  parent_name text not null,
  relation text not null default 'Parent',
  phone text not null,
  email text not null default '',
  address text not null default '',
  billing_cycle text not null default 'Monthly' check (billing_cycle in ('Monthly', 'Quarterly', 'Term-wise', 'Annual')),
  transport_id text not null default 'none' references public.transport_routes(id) on delete set default,
  daycare_id text not null default 'none' references public.daycare_plans(id) on delete set default,
  concession_type text not null default 'percent' check (concession_type in ('percent', 'flat')),
  concession_value numeric not null default 0,
  concession_reason text not null default '',
  admission_date text not null default to_char(now(), 'YYYY-MM-DD'),
  status text not null default 'Active' check (status in ('Active', 'Archived')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_students_email on public.students (lower(email));
create index if not exists idx_students_status on public.students (status);

-- 8. Invoices
create table if not exists public.invoices (
  id text primary key default gen_random_uuid()::text,
  inv_no text not null,
  student_id text not null references public.students(id) on delete cascade,
  period text not null,
  cycle text not null,
  due_date text not null,
  items jsonb not null default '{}'::jsonb,
  total numeric not null default 0,
  paid numeric not null default 0,
  last_reminder text,
  created_at text not null default to_char(now(), 'YYYY-MM-DD')
);

create index if not exists idx_invoices_student on public.invoices (student_id);
create index if not exists idx_invoices_due_date on public.invoices (due_date);

-- 9. Payments / Official Receipts
create table if not exists public.payments (
  id text primary key default gen_random_uuid()::text,
  receipt_no text not null unique,
  invoice_id text not null references public.invoices(id) on delete restrict,
  student_id text not null references public.students(id) on delete cascade,
  amount numeric not null check (amount > 0),
  date text not null,
  mode text not null,
  reference text not null default '',
  remarks text not null default '',
  source text not null default 'Desk',
  voided boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_student on public.payments (student_id);
create index if not exists idx_payments_invoice on public.payments (invoice_id);
create index if not exists idx_payments_date on public.payments (date);

-- 10. Parent Payment Claims (parents submit UPI UTR; staff approves -> issues receipt)
create table if not exists public.payment_claims (
  id text primary key default gen_random_uuid()::text,
  invoice_id text not null references public.invoices(id) on delete cascade,
  student_id text not null references public.students(id) on delete cascade,
  amount numeric not null check (amount > 0),
  utr_reference text not null,
  submitted_by uuid references auth.users(id) on delete set null,
  submitted_at timestamptz not null default now(),
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  reviewed_at timestamptz,
  notes text not null default ''
);

-- 11. Operating Expenses
create table if not exists public.expenses (
  id text primary key default gen_random_uuid()::text,
  date text not null,
  category text not null,
  vendor text not null,
  description text not null default '',
  amount numeric not null check (amount > 0),
  mode text not null default 'UPI',
  ref text not null default '',
  recurring boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_expenses_date on public.expenses (date);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.school_settings enable row level security;
alter table public.programs enable row level security;
alter table public.transport_routes enable row level security;
alter table public.daycare_plans enable row level security;
alter table public.reminder_templates enable row level security;
alter table public.students enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.payment_claims enable row level security;
alter table public.expenses enable row level security;

-- Helper: does the signed-in parent own this student record (matched by email)?
create or replace function public.is_parent_of(p_student_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id
      and lower(s.email) = public.current_user_email()
      and s.email <> ''
  );
$$;

-- profiles
drop policy if exists "profiles_read_own_or_staff" on public.profiles;
create policy "profiles_read_own_or_staff" on public.profiles
  for select using (id = auth.uid() or public.is_staff());

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- school_settings, programs, transport_routes, daycare_plans (authenticated read, staff write)
drop policy if exists "settings_read_auth" on public.school_settings;
create policy "settings_read_auth" on public.school_settings
  for select using (auth.uid() is not null);
drop policy if exists "settings_write_staff" on public.school_settings;
create policy "settings_write_staff" on public.school_settings
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "programs_read_auth" on public.programs;
create policy "programs_read_auth" on public.programs
  for select using (auth.uid() is not null);
drop policy if exists "programs_write_staff" on public.programs;
create policy "programs_write_staff" on public.programs
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "routes_read_auth" on public.transport_routes;
create policy "routes_read_auth" on public.transport_routes
  for select using (auth.uid() is not null);
drop policy if exists "routes_write_staff" on public.transport_routes;
create policy "routes_write_staff" on public.transport_routes
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists "daycare_read_auth" on public.daycare_plans;
create policy "daycare_read_auth" on public.daycare_plans
  for select using (auth.uid() is not null);
drop policy if exists "daycare_write_staff" on public.daycare_plans;
create policy "daycare_write_staff" on public.daycare_plans
  for all using (public.is_staff()) with check (public.is_staff());

-- reminder_templates (staff only)
drop policy if exists "templates_staff_all" on public.reminder_templates;
create policy "templates_staff_all" on public.reminder_templates
  for all using (public.is_staff()) with check (public.is_staff());

-- students (staff all, parents read own matched by parent email)
drop policy if exists "students_read" on public.students;
create policy "students_read" on public.students
  for select using (
    public.is_staff()
    or (email <> '' and lower(email) = public.current_user_email())
  );
drop policy if exists "students_write_staff" on public.students;
create policy "students_write_staff" on public.students
  for all using (public.is_staff()) with check (public.is_staff());

-- invoices (staff all, parents read own child's invoices)
drop policy if exists "invoices_read" on public.invoices;
create policy "invoices_read" on public.invoices
  for select using (public.is_staff() or public.is_parent_of(student_id));
drop policy if exists "invoices_write_staff" on public.invoices;
create policy "invoices_write_staff" on public.invoices
  for all using (public.is_staff()) with check (public.is_staff());

-- payments (staff all, parents read own child's receipts)
drop policy if exists "payments_read" on public.payments;
create policy "payments_read" on public.payments
  for select using (public.is_staff() or public.is_parent_of(student_id));
drop policy if exists "payments_write_staff" on public.payments;
create policy "payments_write_staff" on public.payments
  for all using (public.is_staff()) with check (public.is_staff());

-- payment_claims (staff all; parents read & insert pending claims for own child)
drop policy if exists "claims_read" on public.payment_claims;
create policy "claims_read" on public.payment_claims
  for select using (public.is_staff() or public.is_parent_of(student_id));
drop policy if exists "claims_insert_parent" on public.payment_claims;
create policy "claims_insert_parent" on public.payment_claims
  for insert with check (
    public.is_staff()
    or (public.is_parent_of(student_id) and status = 'Pending' and submitted_by = auth.uid())
  );
drop policy if exists "claims_update_staff" on public.payment_claims;
create policy "claims_update_staff" on public.payment_claims
  for update using (public.is_staff()) with check (public.is_staff());
drop policy if exists "claims_delete_staff" on public.payment_claims;
create policy "claims_delete_staff" on public.payment_claims
  for delete using (public.is_staff());

-- expenses (staff only)
drop policy if exists "expenses_staff_all" on public.expenses;
create policy "expenses_staff_all" on public.expenses
  for all using (public.is_staff()) with check (public.is_staff());

-- Atomic helper for staff to increment receipt sequence safely
create or replace function public.next_receipt_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_seq int;
begin
  if not public.is_staff() then
    raise exception 'Only staff can generate receipt numbers';
  end if;
  update public.school_settings
  set next_receipt_seq = next_receipt_seq + 1
  where id = 1
  returning receipt_prefix, next_receipt_seq - 1 into v_prefix, v_seq;
  return v_prefix || lpad(v_seq::text, 4, '0');
end;
$$;
