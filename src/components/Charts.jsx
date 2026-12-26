import React, { useState } from 'react';
import { fmtINR, fmtINRShort } from '../lib/format.js';

export function RevenueExpenseChart({ data }) {
  const [tip, setTip] = useState(null);
  const w = 640, h = 216, padL = 50, padR = 14, padT = 16, padB = 30;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const maxVal = Math.max(10000, ...data.flatMap((d) => [d.rev, d.exp]));
  const gw = plotW / Math.max(1, data.length);
  const bw = Math.min(20, gw * 0.34);

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', minWidth: 440, height: 'auto', display: 'block' }} role="img" aria-label="Monthly Revenue versus Expenses chart">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + plotH * (1 - f);
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="var(--border)" strokeDasharray={f === 0 ? '' : '3 3'} />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="var(--muted)" fontSize="12">{fmtINRShort(maxVal * f)}</text>
            </g>
          );
        })}
        {data.map((d, idx) => {
          const cx = padL + gw * idx + gw / 2;
          const rh = (d.rev / maxVal) * plotH;
          const eh = (d.exp / maxVal) * plotH;
          return (
            <g
              key={d.label}
              style={{ cursor: 'pointer' }}
              onMouseMove={(e) => setTip({ x: e.clientX, y: e.clientY, d })}
              onMouseLeave={() => setTip(null)}
            >
              <rect x={cx - gw / 2} y={padT} width={gw} height={plotH} fill="transparent" />
              <rect x={cx - bw - 2} y={padT + plotH - rh} width={bw} height={Math.max(2, rh)} rx="3" fill="var(--chart-1)" />
              <rect x={cx + 2} y={padT + plotH - eh} width={bw} height={Math.max(2, eh)} rx="3" fill="var(--chart-3)" opacity="0.9" />
              <text x={cx} y={h - 8} textAnchor="middle" fill="var(--muted)" fontSize="12">{d.label}</text>
            </g>
          );
        })}
      </svg>
      {tip && (
        <div className="chart-tooltip" style={{ left: Math.min(window.innerWidth - 200, tip.x + 12), top: Math.max(8, tip.y - 68) }}>
          <div className="fw-700">{tip.d.label} 2026</div>
          <div>Collected: {fmtINR(tip.d.rev)}</div>
          <div>Expenses: {fmtINR(tip.d.exp)}</div>
          <div>Net: {fmtINR(tip.d.rev - tip.d.exp)}</div>
        </div>
      )}
    </div>
  );
}

export function PaymentModeDonut({ items, total }) {
  const [tip, setTip] = useState(null);
  const r = 52, circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}>
        <svg viewBox="0 0 140 140" width="144" height="144" style={{ transform: 'rotate(-90deg)' }} role="img" aria-label="Payment mode distribution">
          <circle cx="70" cy="70" r={r} fill="none" stroke="var(--border)" strokeWidth="20" />
          {items.map((mt) => {
            const frac = total > 0 ? mt.value / total : 0;
            const dash = frac * circ;
            const curOffset = offset;
            offset += dash;
            return (
              <circle
                key={mt.mode}
                cx="70" cy="70" r={r} fill="none"
                stroke={mt.color} strokeWidth="20"
                strokeDasharray={`${dash} ${circ - dash}`}
                strokeDashoffset={-curOffset}
                style={{ cursor: 'pointer' }}
                onMouseMove={(e) => setTip({ x: e.clientX, y: e.clientY, mt, pct: Math.round(frac * 100) })}
                onMouseLeave={() => setTip(null)}
              />
            );
          })}
        </svg>
      </div>
      <div className="stack-xs">
        {items.map((mt) => (
          <div key={mt.mode} className="row-between fs-xs">
            <span className="row" style={{ color: 'var(--muted)' }}>
              <span style={{ width: 9, height: 9, borderRadius: 99, background: mt.color, display: 'inline-block' }} />
              {mt.mode}
            </span>
            <span className="fw-600 tabular-nums">{fmtINR(mt.value)} · {Math.round((mt.value / Math.max(1, total)) * 100)}%</span>
          </div>
        ))}
      </div>
      {tip && (
        <div className="chart-tooltip" style={{ left: Math.min(window.innerWidth - 180, tip.x + 12), top: Math.max(8, tip.y - 44) }}>
          <div className="fw-700">{tip.mt.mode}</div>
          <div>{fmtINR(tip.mt.value)} ({tip.pct}%)</div>
        </div>
      )}
    </>
  );
}

export function ProgressRing({ percent, size = 48 }) {
  const r = 16, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} style={{ transform: 'rotate(-90deg)', flexShrink: 0 }} aria-hidden="true">
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--border)" strokeWidth="5" />
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--primary)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(percent / 100) * c} ${c}`} />
    </svg>
  );
}
