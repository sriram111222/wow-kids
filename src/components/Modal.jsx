import React, { useEffect } from 'react';
import { IconClose } from './Icons.jsx';

export function Modal({ title, subtitle, maxWidth = 560, onClose, headerExtra, children, footer }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="modal-root" role="dialog" aria-modal="true">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-panel" style={{ maxWidth }}>
        {(title || headerExtra) && (
          <div className="modal-header no-print">
            <div style={{ minWidth: 0 }}>
              {title && <h3>{title}</h3>}
              {subtitle && <p>{subtitle}</p>}
            </div>
            <div className="row-wrap" style={{ flexShrink: 0 }}>
              {headerExtra}
              <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close modal">
                <IconClose />
              </button>
            </div>
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer no-print">{footer}</div>}
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const cls = {
    Paid: 'badge-success',
    Active: 'badge-success',
    Approved: 'badge-success',
    Partial: 'badge-warning',
    Pending: 'badge-primary',
    Overdue: 'badge-error',
    Rejected: 'badge-error',
    Voided: 'badge-muted',
    Archived: 'badge-muted',
  }[status] || 'badge-muted';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function ConfirmModal({ title, message, confirmLabel = 'Confirm', onConfirm, onClose }) {
  return (
    <Modal
      title={title}
      maxWidth={420}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={() => { onClose(); onConfirm(); }}>{confirmLabel}</button>
        </>
      }
    >
      <p className="fs-sm text-muted" style={{ margin: 0 }}>{message}</p>
    </Modal>
  );
}
