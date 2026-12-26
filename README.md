# Wow Kids — Preschool & Daycare Fee Manager

Multi-device fee management web app built with **React + Vite + Supabase (PostgreSQL + Auth)** — **100% free tier** compatible with **Vercel** or **Netlify** (no credit card required).

---

## Features
- **Overview Dashboard**: Live KPIs (Collected, Pending & Overdue, Collection Rate, Net Surplus), Monthly Revenue vs Expenses bar chart, Payment Mode donut chart, Program collection progress, priority follow-ups, and recent receipts.
- **Students Directory**: Add, edit, **archive/restore** students, mixed billing cycles (**Monthly, Quarterly, Term-wise, Annual**), **Transport routes**, **Daycare plans**, sibling/early-bird concessions, and CSV export.
- **Fee Collection & Invoices**: Bulk generate cycle invoices, **edit/waive invoice line items**, collect full or partial payments (UPI / Bank Transfer / Card / Cash / Cheque), void receipts, **Pending Parent UPI Claims** approval queue, and sequential receipt numbering.
- **Official Printable Receipts**: Itemized INR breakdown, **amount in Indian words**, Print / Save PDF, Download `.html`, and one-click WhatsApp share.
- **Overdue & Alerts**: Aging buckets (`1–15`, `16–30`, `31+` days), configurable late-fee rule, editable WhatsApp/SMS reminder templates, `wa.me` launch, and reminder logging.
- **Fee Structure & Settings**: Editable tuition rates, transport routes, daycare plans, school profile, receipt prefix, and UPI ID.
- **Expenses & Reports**: Operating expense tracker with recurring flags, category breakdown chart, monthly P&L cashflow, Print Report, CSV exports, and JSON Backup/Restore.
- **Parent Portal (Role-Based Security)**: Authenticated parents **only** see their own child(ren)'s invoices & receipts (matched by parent email via Postgres Row Level Security) and can submit UPI UTR payment claims for staff verification.
- **Instant Demo Mode**: Runs out of the box without `.env` credentials using browser `localStorage` so you can test every feature immediately.

---

## Free Setup & Deployment (5 Minutes, No Card Needed)

### Step 1 — Create a Free Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a free account & project (choose **Mumbai `ap-south-1`** region for India!).
2. Open **SQL Editor → New Query**.
3. Copy and run the entire contents of [`supabase/schema.sql`](./supabase/schema.sql).
4. Copy and run [`supabase/seed.sql`](./supabase/seed.sql).
5. Go to **Project Settings → API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)

### Step 2 — Push to GitHub
```bash
git remote add origin https://github.com/<your-username>/wow-kids.git
git branch -M main
git push -u origin main
```

### Step 3 — Deploy Free on Vercel or Netlify
- **Vercel** (recommended): Import your GitHub repo on [vercel.com/new](https://vercel.com/new), add the two environment variables (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`), and click **Deploy**.
- **Netlify**: Import your GitHub repo on [app.netlify.com](https://app.netlify.com) (`netlify.toml` is already configured), add the same two environment variables, and click **Deploy site**.

### Step 4 — Create Your Admin Account & Manage Roles
1. Open your live site URL and **Sign Up** with your admin email.
   *(The **first** account created automatically becomes **`admin`**!)*
2. In **Fee Structure → Database Tools**, click **Load Sample Demo Data** if you'd like to populate 14 sample students/invoices/receipts/expenses right away, or start enrolling real students directly.
3. To add a **Staff** user later, have them sign up and run in Supabase SQL Editor:
   ```sql
   update public.profiles set role = 'staff' where email = 'teacher@example.com';
   ```
4. **Parents** simply sign up with the exact **email address** entered on their child's student profile—Postgres Row Level Security automatically shows them **only** their own child's fees & receipts!

---

## Local Development
```bash
npm install
cp .env.example .env   # optional — leave blank for Demo Mode
npm run dev
```

Build for production:
```bash
npm run build
npm run preview
```
