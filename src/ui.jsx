import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { STATUS } from './lib.js';

export const Icon = ({ name, className = '', size = 18, fill }) => (
  <span aria-hidden="true" className={`material-symbols-outlined ${className}`}
    style={{ fontSize: size, fontVariationSettings: fill ? "'FILL' 1" : undefined }}>{name}</span>
);

const btn = {
  primary: 'bg-primary hover:bg-primary-hover text-on-primary border border-primary',
  secondary: 'bg-surface-card hover:bg-surface-muted text-on-surface border border-border-strong',
  ghost: 'text-text-secondary hover:bg-surface-muted hover:text-on-surface border border-transparent',
  danger: 'bg-error hover:opacity-90 text-on-error border border-error',
  dangerOutline: 'bg-surface-card hover:bg-error-subtle text-error border border-border-strong',
};
export function Button({ variant = 'primary', icon, children, className = '', size = 'md', ...p }) {
  return (
    <button type="button" {...p}
      className={`inline-flex items-center justify-center gap-sm rounded font-label transition-colors duration-state-change disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${size === 'sm' ? 'px-sm py-xs text-label-md' : 'px-md py-sm text-label-lg'} ${btn[variant]} ${className}`}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}{children}
    </button>
  );
}
export const IconButton = ({ icon, label, className = '', ...p }) => (
  <button type="button" aria-label={label} title={label} {...p}
    className={`p-sm rounded text-text-secondary hover:bg-surface-muted hover:text-on-surface cursor-pointer transition-colors duration-state-change ${className}`}>
    <Icon name={icon} size={20} />
  </button>
);

export const inputCls = 'w-full px-sm py-sm bg-surface-card text-on-surface placeholder:text-text-muted border border-border-strong rounded text-body-md focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60';
export function Field({ label, error, hint, required, children, className = '' }) {
  return (
    <label className={`flex flex-col gap-xs ${className}`}>
      <span className="text-label-md text-on-surface">{label}{required && <span className="text-error"> *</span>}</span>
      {children}
      {hint && !error && <span className="text-body-sm text-text-secondary">{hint}</span>}
      {error && <span className="text-body-sm text-error" role="alert">{error}</span>}
    </label>
  );
}
export const Input = ({ className = '', ...p }) => <input {...p} className={`${inputCls} ${className}`} />;
export const Select = ({ className = '', children, ...p }) => <select {...p} className={`${inputCls} ${className}`}>{children}</select>;
export const Textarea = ({ className = '', ...p }) => <textarea {...p} className={`${inputCls} ${className}`} />;

export const Card = ({ className = '', children, ...p }) => <section {...p} className={`bg-surface-card border border-border rounded-lg shadow-xs ${className}`}>{children}</section>;

export function StatusBadge({ status }) {
  const s = STATUS[status];
  return <span className={`inline-flex items-center gap-xs px-sm py-0.5 rounded-full text-label-sm whitespace-nowrap ${s.badge}`}><span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />{s.label}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-md">
      <div className="flex flex-col gap-xs min-w-0">
        <h1 className="text-headline-lg text-on-surface">{title}</h1>
        {subtitle && <p className="text-body-md text-text-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-sm flex-wrap">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon = 'inbox', title, text, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-sm py-2xl px-md">
      <div className="w-12 h-12 rounded-full bg-primary-subtle text-on-primary-subtle flex items-center justify-center"><Icon name={icon} size={24} /></div>
      <h3 className="text-title-sm text-on-surface">{title}</h3>
      {text && <p className="text-body-md text-text-secondary max-w-sm">{text}</p>}
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    ref.current?.querySelector('input,select,textarea')?.focus();
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-md bg-black/50" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title}
        className={`animate-surface w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] flex flex-col bg-surface-card border border-border rounded-lg shadow-2xl`}>
        <div className="flex items-center justify-between px-lg py-md border-b border-border">
          <h2 className="text-headline-md text-on-surface">{title}</h2>
          <IconButton icon="close" label="Close" onClick={onClose} className="!p-xs" />
        </div>
        <div className="p-lg overflow-y-auto">{children}</div>
        {footer && <div className="px-lg py-md border-t border-border flex justify-end gap-sm">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- confirm + toast ---------- */
const FeedbackCtx = createContext(null);
export const useFeedback = () => useContext(FeedbackCtx);
export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dlg, setDlg] = useState(null);
  const toast = useCallback((message, type = 'success') => {
    const id = Math.random(); setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  const confirm = useCallback((opts) => new Promise((resolve) => setDlg({ ...opts, resolve })), []);
  const close = (v) => { dlg.resolve(v); setDlg(null); };
  return (
    <FeedbackCtx.Provider value={{ toast, confirm }}>
      {children}
      <Modal open={!!dlg} onClose={() => close(false)} title={dlg?.title || 'Are you sure?'}
        footer={<><Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
          <Button variant={dlg?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{dlg?.confirmLabel || 'Confirm'}</Button></>}>
        <p className="text-body-md text-text-secondary">{dlg?.message}</p>
      </Modal>
      <div className="fixed bottom-md right-md z-[60] flex flex-col gap-sm" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="animate-surface flex items-center gap-sm px-md py-sm rounded-lg border border-border bg-surface-card text-on-surface shadow-lg text-body-md">
            <Icon name={t.type === 'error' ? 'error' : 'check_circle'} className={t.type === 'error' ? 'text-error' : 'text-success'} fill />{t.message}
          </div>
        ))}
      </div>
    </FeedbackCtx.Provider>
  );
}

export function useClickAway(ref, fn, active = true) {
  useEffect(() => {
    if (!active) return;
    const h = (e) => ref.current && !ref.current.contains(e.target) && fn();
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, [ref, fn, active]);
}

export function Pagination({ page, pages, total, per, onChange }) {
  if (total <= per) return null;
  return (
    <div className="flex items-center justify-between px-lg py-sm border-t border-border text-body-sm text-text-secondary">
      <span>{(page - 1) * per + 1}–{Math.min(page * per, total)} of {total}</span>
      <div className="flex items-center gap-xs">
        <IconButton icon="chevron_left" label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className="!p-xs disabled:opacity-40" />
        <span className="tabular-nums">{page} / {pages}</span>
        <IconButton icon="chevron_right" label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)} className="!p-xs disabled:opacity-40" />
      </div>
    </div>
  );
}
