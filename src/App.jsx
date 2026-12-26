import React, { useState } from 'react';
import { useApp } from './lib/store.jsx';
import { AuthScreen } from './components/AuthScreen.jsx';
import {
  BrandLogo, IconCard, IconChart, IconClock, IconLogout, IconMoon, IconOverview,
  IconPhone, IconPlus, IconRupee, IconSettings, IconStudents, IconSun,
} from './components/Icons.jsx';
import {
  BulkInvoiceModal, CollectFeeModal, EditInvoiceModal, ExpenseModal,
  ParentPayModal, ReceiptModal, ReminderModal, StudentDetailModal, StudentFormModal,
} from './components/Modals.jsx';
import { OverviewPage } from './pages/Overview.jsx';
import { StudentsPage } from './pages/Students.jsx';
import { FeesPage } from './pages/Fees.jsx';
import { OverduePage } from './pages/Overdue.jsx';
import { StructurePage } from './pages/Structure.jsx';
import { ExpensesPage } from './pages/Expenses.jsx';
import { ReportsPage } from './pages/Reports.jsx';
import { ParentPortalPage } from './pages/ParentPortal.jsx';
import { studentSummary } from './lib/format.js';

const NAV = [
  { id: 'overview', label: 'Overview', short: 'Overview', icon: IconOverview, group: 'ops', subtitle: 'Collection snapshot across Playgroup, Nursery, LKG, UKG & Daycare' },
  { id: 'students', label: 'Students', short: 'Students', icon: IconStudents, group: 'ops', subtitle: 'Enrollments, mixed billing cycles, transport, daycare & archive' },
  { id: 'fees', label: 'Fee Collection', short: 'Fees', icon: IconRupee, group: 'ops', subtitle: 'Invoices, receipts ledger, UPI claims & bulk billing' },
  { id: 'overdue', label: 'Overdue & Alerts', short: 'Overdue', icon: IconClock, group: 'ops', subtitle: 'Aging buckets, late fees & WhatsApp/SMS reminder templates' },
  { id: 'structure', label: 'Fee Structure', short: 'Structure', icon: IconSettings, group: 'mgmt', subtitle: 'Tuition tiers, transport routes, daycare plans & settings' },
  { id: 'expenses', label: 'Expenses', short: 'Expenses', icon: IconCard, group: 'mgmt', subtitle: 'Operating spend, staff payroll & monthly surplus' },
  { id: 'reports', label: 'Reports & Export', short: 'Reports', icon: IconChart, group: 'mgmt', subtitle: 'Program performance, monthly P&L & CSV/JSON backups' },
  { id: 'portal', label: 'Parent Portal', short: 'Portal', icon: IconPhone, group: 'portal', subtitle: 'Parent fee-status & UPI claim submission view' },
];

export default function App() {
  const { isSupabaseConfigured, session, profile, isStaff, loading, data, theme, toggleTheme, toasts, signOut, switchDemoRole } = useApp();
  const [route, setRoute] = useState('overview');
  const [feesTab, setFeesTab] = useState('invoices');
  const [modal, setModal] = useState(null); // { type, ...props }

  if (isSupabaseConfigured && loading) {
    return (
      <div className="auth-page">
        <div className="card card-pad row" style={{ gap: 12 }}>
          <BrandLogo size={28} />
          <div><div className="fw-700">Wow Kids</div><div className="fs-xs text-muted">Connecting to Supabase…</div></div>
        </div>
      </div>
    );
  }

  if (isSupabaseConfigured && !session) {
    return <AuthScreen />;
  }

  const activeRoute = !isStaff ? 'portal' : route;
  const meta = NAV.find((n) => n.id === activeRoute) || NAV[0];
  const overdueCount = data.students.filter((s) => s.status === 'Active' && studentSummary(s.id, data.invoices).overdueAmt > 0).length;
  const claimCount = data.paymentClaims.filter((c) => c.status === 'Pending').length;

  const navigate = (r, subTab) => {
    if (r === 'fees' && subTab) setFeesTab(subTab);
    setRoute(r);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderNavBtn = (item) => {
    const Icon = item.icon;
    const isActive = activeRoute === item.id;
    return (
      <button key={item.id} type="button" className={`nav-item ${isActive ? 'active' : ''}`} onClick={() => navigate(item.id)}>
        <Icon />
        <span className="truncate" style={{ flex: 1 }}>{item.label}</span>
        {item.id === 'overdue' && overdueCount > 0 && <span className="badge badge-error">{overdueCount}</span>}
        {item.id === 'fees' && claimCount > 0 && <span className="badge badge-primary">{claimCount}</span>}
      </button>
    );
  };

  return (
    <div className="app-shell">
      {isStaff && (
        <aside className="sidebar no-print">
          <div className="sidebar-brand">
            <div className="brand-mark"><BrandLogo size={24} /></div>
            <div style={{ minWidth: 0 }}>
              <div className="fw-700 fs-base truncate">{data.settings.schoolName}</div>
              <div className="fs-xs text-muted truncate">AY {data.settings.academicYear}</div>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="Main navigation">
            <div className="nav-section-label">Operations</div>
            {NAV.filter((n) => n.group === 'ops').map(renderNavBtn)}
            <div className="nav-section-label">Management</div>
            {NAV.filter((n) => n.group === 'mgmt').map(renderNavBtn)}
            <div className="nav-section-label">Parent View</div>
            {NAV.filter((n) => n.group === 'portal').map(renderNavBtn)}
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-stat-box">
              <div className="row-between"><span className="text-muted">Active Kids</span><strong className="tabular-nums">{data.students.filter((s) => s.status === 'Active').length}</strong></div>
              <div className="row-between"><span className="text-muted">Overdue</span><strong className="tabular-nums text-error">{overdueCount}</strong></div>
              <div className="row-between"><span className="text-muted">Role</span><span className="badge badge-primary">{profile?.role || 'admin'}</span></div>
            </div>
            <div className="row">
              <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={toggleTheme}>
                {theme === 'light' ? <IconMoon /> : <IconSun />}<span>{theme === 'light' ? 'Dark' : 'Light'}</span>
              </button>
              {isSupabaseConfigured && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={signOut} title="Sign Out"><IconLogout /></button>
              )}
            </div>
          </div>
        </aside>
      )}

      <div className="main-col">
        {!isSupabaseConfigured && (
          <div className="mode-banner no-print">
            <span><strong>Demo Mode</strong> — Connect Supabase env vars (<code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code>) for live multi-device database &amp; login.</span>
            <div className="row">
              <button type="button" className={`btn btn-sm ${profile?.role !== 'parent' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => switchDemoRole('admin')}>Admin View</button>
              <button type="button" className={`btn btn-sm ${profile?.role === 'parent' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => switchDemoRole('parent')}>Parent View</button>
            </div>
          </div>
        )}

        <header className="top-header no-print">
          <div className="row" style={{ gap: 10, minWidth: 0 }}>
            <div className="brand-mark mobile-only" style={{ display: isStaff ? undefined : 'flex', width: 34, height: 34 }}><BrandLogo size={20} /></div>
            <div style={{ minWidth: 0 }}>
              <h1 className="truncate">{!isStaff ? `${data.settings.schoolName} Parent Portal` : meta.label}</h1>
              <p className="truncate">{!isStaff ? `Signed in as ${profile?.email}` : meta.subtitle}</p>
            </div>
          </div>
          <div className="row" style={{ flexShrink: 0 }}>
            {!isStaff && (
              <>
                <button type="button" className="btn btn-secondary btn-icon" onClick={toggleTheme} aria-label="Toggle theme">{theme === 'light' ? <IconMoon /> : <IconSun />}</button>
                {isSupabaseConfigured && <button type="button" className="btn btn-secondary btn-sm" onClick={signOut}><IconLogout /><span>Sign Out</span></button>}
              </>
            )}
            {isStaff && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setModal({ type: 'collect', studentId: null, invoiceId: null })}>
                <IconPlus /><span>Collect Fee</span>
              </button>
            )}
          </div>
        </header>

        {isStaff && (
          <nav className="mobile-nav no-print" aria-label="Mobile navigation">
            {NAV.map((item) => (
              <button key={item.id} type="button" className={`btn btn-sm ${activeRoute === item.id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => navigate(item.id)}>{item.short}</button>
            ))}
          </nav>
        )}

        <main className="main-content">
          {activeRoute === 'overview' && (
            <OverviewPage
              onNavigate={navigate}
              onCollect={(studentId, invoiceId) => setModal({ type: 'collect', studentId, invoiceId })}
              onReceipt={(paymentId) => setModal({ type: 'receipt', paymentId })}
              onRemind={(studentId, invoiceId) => setModal({ type: 'remind', studentId, invoiceId })}
            />
          )}
          {activeRoute === 'students' && (
            <StudentsPage
              onAddStudent={() => setModal({ type: 'studentForm', student: null })}
              onEditStudent={(student) => setModal({ type: 'studentForm', student })}
              onViewStudent={(studentId) => setModal({ type: 'studentDetail', studentId })}
              onCollect={(studentId, invoiceId) => setModal({ type: 'collect', studentId, invoiceId })}
            />
          )}
          {activeRoute === 'fees' && (
            <FeesPage
              key={feesTab}
              initialTab={feesTab}
              onCollect={(studentId, invoiceId) => setModal({ type: 'collect', studentId, invoiceId })}
              onBulkGenerate={() => setModal({ type: 'bulkInv' })}
              onReceipt={(paymentId) => setModal({ type: 'receipt', paymentId })}
              onViewStudent={(studentId) => setModal({ type: 'studentDetail', studentId })}
              onEditInvoice={(invoice) => setModal({ type: 'editInv', invoice })}
            />
          )}
          {activeRoute === 'overdue' && (
            <OverduePage
              onCollect={(studentId, invoiceId) => setModal({ type: 'collect', studentId, invoiceId })}
              onRemind={(studentId, invoiceId) => setModal({ type: 'remind', studentId, invoiceId })}
              onNavigate={navigate}
            />
          )}
          {activeRoute === 'structure' && <StructurePage />}
          {activeRoute === 'expenses' && (
            <ExpensesPage
              onAddExpense={() => setModal({ type: 'expense', expense: null })}
              onEditExpense={(expense) => setModal({ type: 'expense', expense })}
            />
          )}
          {activeRoute === 'reports' && <ReportsPage />}
          {activeRoute === 'portal' && (
            <ParentPortalPage
              onReceipt={(paymentId) => setModal({ type: 'receipt', paymentId })}
              onPayClaim={(student, invoice) => setModal({ type: 'parentPay', student, invoice })}
            />
          )}
        </main>
      </div>

      {/* Active Modal */}
      {modal?.type === 'collect' && (
        <CollectFeeModal
          initialStudentId={modal.studentId}
          initialInvoiceId={modal.invoiceId}
          onClose={() => setModal(null)}
          onSavedReceipt={(paymentId) => setModal({ type: 'receipt', paymentId })}
        />
      )}
      {modal?.type === 'receipt' && <ReceiptModal paymentId={modal.paymentId} onClose={() => setModal(null)} />}
      {modal?.type === 'studentForm' && <StudentFormModal student={modal.student} onClose={() => setModal(null)} />}
      {modal?.type === 'studentDetail' && (
        <StudentDetailModal
          studentId={modal.studentId}
          onClose={() => setModal(null)}
          onEdit={(student) => setModal({ type: 'studentForm', student })}
          onCollect={(studentId, invoiceId) => setModal({ type: 'collect', studentId, invoiceId })}
          onReceipt={(paymentId) => setModal({ type: 'receipt', paymentId })}
          onRemind={(studentId) => setModal({ type: 'remind', studentId, invoiceId: null })}
          onEditInvoice={(invoice) => setModal({ type: 'editInv', invoice })}
        />
      )}
      {modal?.type === 'editInv' && <EditInvoiceModal invoice={modal.invoice} onClose={() => setModal(null)} />}
      {modal?.type === 'bulkInv' && <BulkInvoiceModal onClose={() => setModal(null)} />}
      {modal?.type === 'remind' && <ReminderModal studentId={modal.studentId} invoiceId={modal.invoiceId} onClose={() => setModal(null)} />}
      {modal?.type === 'expense' && <ExpenseModal expense={modal.expense} onClose={() => setModal(null)} />}
      {modal?.type === 'parentPay' && <ParentPayModal student={modal.student} invoice={modal.invoice} onClose={() => setModal(null)} />}

      {/* Toasts */}
      <div className="toast-container no-print">
        {toasts.map((t) => (
          <div key={t.id} className="toast-item">
            <span className="toast-dot" style={{ background: t.type === 'success' ? 'var(--success)' : t.type === 'error' ? 'var(--error)' : t.type === 'warning' ? 'var(--warning)' : 'var(--primary)' }} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
