import React, { useState, useEffect } from 'react';
import { useApp } from '../lib/store.jsx';
import { Modal } from '../components/Modal.jsx';
import { IconBus, IconPlus, IconReset, IconSun, IconTrash } from '../components/Icons.jsx';
import { fmtINR } from '../lib/format.js';

export function StructurePage() {
  const { data, savePrograms, addRoute, deleteRoute, addDaycare, deleteDaycare, saveSettings, loadSampleIntoCloud, isSupabaseConfigured } = useApp();
  const [progs, setProgs] = useState(data.programs);
  const [settings, setSettings] = useState(data.settings);
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [showDcModal, setShowDcModal] = useState(false);
  const [rForm, setRForm] = useState({ name: '', zone: '', vehicle: '', monthlyFee: 2000 });
  const [dForm, setDForm] = useState({ name: '', timing: '', monthlyFee: 3500 });

  useEffect(() => { setProgs(data.programs); }, [data.programs]);
  useEffect(() => { setSettings(data.settings); }, [data.settings]);

  const setProgField = (idx, field, val) => {
    setProgs((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: Math.max(0, Number(val) || 0) } : p)));
  };

  return (
    <div className="stack">
      <div className="card">
        <div className="card-header">
          <div><h2 className="card-title">Program Tuition Structure (INR ₹)</h2><p className="card-sub">Mixed rates for Monthly, Quarterly, Term-wise &amp; Annual cycles</p></div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => savePrograms(progs)}>Save Tuition Rates</button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Program</th><th>Monthly</th><th>Quarterly (3m)</th><th>Term-wise (4m)</th><th>Annual (12m)</th><th>Annual Kit</th></tr></thead>
            <tbody>
              {progs.map((p, idx) => (
                <tr key={p.id}>
                  <td><div className="fw-600">{p.name}</div><div className="fs-xs text-muted">{p.ageGroup}</div></td>
                  {['monthlyTuition', 'quarterlyTuition', 'termTuition', 'annualTuition', 'annualKit'].map((f) => (
                    <td key={f}><input className="input input-sm tabular-nums" style={{ width: 108 }} type="number" min="0" value={p[f]} onChange={(e) => setProgField(idx, f, e.target.value)} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card card-pad stack-sm">
          <div className="row-between">
            <div><h2 className="card-title row"><IconBus /> Transport Routes</h2><p className="card-sub">Monthly charge multiplied by cycle</p></div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowRouteModal(true)}><IconPlus /><span>Add</span></button>
          </div>
          {data.transportRoutes.filter((r) => r.id !== 'none').map((r) => (
            <div key={r.id} className="sub-box row-between">
              <div><div className="fw-600 fs-sm">{r.name}</div><div className="fs-xs text-muted">{r.zone} · {r.vehicle}</div></div>
              <div className="row"><strong className="fs-xs tabular-nums">{fmtINR(r.monthlyFee)}/mo</strong><button type="button" className="btn btn-ghost btn-icon" onClick={() => deleteRoute(r.id)}><IconTrash /></button></div>
            </div>
          ))}
        </div>

        <div className="card card-pad stack-sm">
          <div className="row-between">
            <div><h2 className="card-title row"><IconSun /> Daycare Plans</h2><p className="card-sub">Flexible childcare add-ons incl. meals</p></div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDcModal(true)}><IconPlus /><span>Add</span></button>
          </div>
          {data.daycarePlans.filter((d) => d.id !== 'none').map((d) => (
            <div key={d.id} className="sub-box row-between">
              <div><div className="fw-600 fs-sm">{d.name}</div><div className="fs-xs text-muted">{d.timing}</div></div>
              <div className="row"><strong className="fs-xs tabular-nums">{fmtINR(d.monthlyFee)}/mo</strong><button type="button" className="btn btn-ghost btn-icon" onClick={() => deleteDaycare(d.id)}><IconTrash /></button></div>
            </div>
          ))}
        </div>
      </div>

      <div className="card card-pad stack">
        <div className="row-between">
          <div><h2 className="card-title">School Profile, Receipt &amp; Late Fee Settings</h2><p className="card-sub">Appears on official receipts, WhatsApp reminders &amp; Parent Portal</p></div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => saveSettings(settings)}>Save Settings</button>
        </div>
        <div className="grid-3">
          <label className="field"><span>School Name</span><input className="input input-sm" value={settings.schoolName} onChange={(e) => setSettings((s) => ({ ...s, schoolName: e.target.value }))} /></label>
          <label className="field"><span>Tagline</span><input className="input input-sm" value={settings.tagline} onChange={(e) => setSettings((s) => ({ ...s, tagline: e.target.value }))} /></label>
          <label className="field"><span>Academic Year</span><input className="input input-sm" value={settings.academicYear} onChange={(e) => setSettings((s) => ({ ...s, academicYear: e.target.value }))} /></label>
          <label className="field span-2"><span>Address</span><input className="input input-sm" value={settings.address} onChange={(e) => setSettings((s) => ({ ...s, address: e.target.value }))} /></label>
          <label className="field"><span>Reg / GST No.</span><input className="input input-sm" value={settings.regNo} onChange={(e) => setSettings((s) => ({ ...s, regNo: e.target.value }))} /></label>
          <label className="field"><span>Phone</span><input className="input input-sm" value={settings.phone} onChange={(e) => setSettings((s) => ({ ...s, phone: e.target.value }))} /></label>
          <label className="field"><span>Email</span><input className="input input-sm" value={settings.email} onChange={(e) => setSettings((s) => ({ ...s, email: e.target.value }))} /></label>
          <label className="field"><span>UPI ID</span><input className="input input-sm" value={settings.upiId} onChange={(e) => setSettings((s) => ({ ...s, upiId: e.target.value }))} /></label>
          <label className="field"><span>Receipt Prefix</span><input className="input input-sm" value={settings.receiptPrefix} onChange={(e) => setSettings((s) => ({ ...s, receiptPrefix: e.target.value }))} /></label>
          <label className="field"><span>Grace Period (Days)</span><input className="input input-sm tabular-nums" type="number" min="0" value={settings.graceDays} onChange={(e) => setSettings((s) => ({ ...s, graceDays: Number(e.target.value) || 0 }))} /></label>
          <label className="field">
            <span>Late Fee Charge</span>
            <div className="row">
              <input className="input input-sm tabular-nums" type="number" min="0" value={settings.lateFeeAmount} onChange={(e) => setSettings((s) => ({ ...s, lateFeeAmount: Number(e.target.value) || 0 }))} />
              <select className="select input-sm" style={{ width: 92 }} value={settings.lateFeeType} onChange={(e) => setSettings((s) => ({ ...s, lateFeeType: e.target.value }))}>
                <option value="flat">Flat</option>
                <option value="per_day">/ Day</option>
              </select>
            </div>
          </label>
        </div>
      </div>

      <div className="card card-pad row-between">
        <div>
          <div className="fw-600 fs-sm">Database Tools</div>
          <div className="fs-xs text-muted">{isSupabaseConfigured ? 'Connected to live Supabase PostgreSQL. Load 14 sample Wow Kids students to test.' : 'Running in local Demo Mode. Reset sample data anytime.'}</div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadSampleIntoCloud}><IconReset /><span>{isSupabaseConfigured ? 'Load Sample Demo Data' : 'Reset Demo Data'}</span></button>
      </div>

      {showRouteModal && (
        <Modal title="Add Transport Route" maxWidth={420} onClose={() => setShowRouteModal(false)}>
          <form className="stack-sm" onSubmit={async (e) => { e.preventDefault(); await addRoute(rForm); setRForm({ name: '', zone: '', vehicle: '', monthlyFee: 2000 }); setShowRouteModal(false); }}>
            <label className="field"><span>Route Name *</span><input className="input" required value={rForm.name} onChange={(e) => setRForm((r) => ({ ...r, name: e.target.value }))} placeholder="Route D · Marathahalli" /></label>
            <div className="grid-2">
              <label className="field"><span>Zone</span><input className="input" value={rForm.zone} onChange={(e) => setRForm((r) => ({ ...r, zone: e.target.value }))} placeholder="5 – 8 km" /></label>
              <label className="field"><span>Monthly Fee (₹) *</span><input className="input tabular-nums" type="number" min="0" required value={rForm.monthlyFee} onChange={(e) => setRForm((r) => ({ ...r, monthlyFee: Number(e.target.value) || 0 }))} /></label>
            </div>
            <label className="field"><span>Vehicle / Driver</span><input className="input" value={rForm.vehicle} onChange={(e) => setRForm((r) => ({ ...r, vehicle: e.target.value }))} placeholder="Van KA-03-MN-6677" /></label>
            <div className="row-between mt-2"><button type="button" className="btn btn-secondary" onClick={() => setShowRouteModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Save Route</button></div>
          </form>
        </Modal>
      )}

      {showDcModal && (
        <Modal title="Add Daycare Plan" maxWidth={420} onClose={() => setShowDcModal(false)}>
          <form className="stack-sm" onSubmit={async (e) => { e.preventDefault(); await addDaycare(dForm); setDForm({ name: '', timing: '', monthlyFee: 3500 }); setShowDcModal(false); }}>
            <label className="field"><span>Plan Name *</span><input className="input" required value={dForm.name} onChange={(e) => setDForm((d) => ({ ...d, name: e.target.value }))} placeholder="Drop-In Care" /></label>
            <label className="field"><span>Timing &amp; Inclusions</span><input className="input" value={dForm.timing} onChange={(e) => setDForm((d) => ({ ...d, timing: e.target.value }))} placeholder="1:00 PM – 5:00 PM" /></label>
            <label className="field"><span>Monthly Fee (₹) *</span><input className="input tabular-nums" type="number" min="0" required value={dForm.monthlyFee} onChange={(e) => setDForm((d) => ({ ...d, monthlyFee: Number(e.target.value) || 0 }))} /></label>
            <div className="row-between mt-2"><button type="button" className="btn btn-secondary" onClick={() => setShowDcModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Save Plan</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
