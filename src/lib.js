export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const todayISO = () => toISO(new Date());
export const toISO = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDaysISO = (n, from = new Date()) => { const d = startOfDay(from); d.setDate(d.getDate() + n); return toISO(d); };
export const addMonthsISO = (iso, n) => {
  const d = parseISO(iso); const day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toISO(d);
};
export const daysUntil = (iso) => Math.round((parseISO(iso) - startOfDay(new Date())) / 86400000);

export const fmtDate = (iso, opts) => !iso ? '—' : parseISO(iso.slice(0, 10)).toLocaleDateString('en-US', opts || { month: 'short', day: '2-digit', year: 'numeric' });
export const fmtDateTime = (ts) => {
  const d = new Date(ts); const now = new Date();
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const diff = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  if (diff === 0) return `Today, ${time}`;
  if (diff === 1) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}`;
};
export const fmtMoney = (n, currency = 'USD') => (n === '' || n == null || Number.isNaN(+n) || +n === 0) ? '—'
  : new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(+n);
export const fmtBytes = (b) => b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`;

/** stored status: draft | active | terminated  → effective status adds expiring / expired */
export function effectiveStatus(c, windowDays = 30) {
  if (c.status === 'draft') return 'draft';
  if (c.status === 'terminated') return 'terminated';
  if (!c.endDate) return 'active';
  const d = daysUntil(c.endDate);
  if (d < 0) return 'expired';
  if (d <= windowDays) return 'expiring';
  return 'active';
}
export const STATUS = {
  active: { label: 'Active', badge: 'bg-success-subtle text-on-success-subtle', dot: 'bg-success', hex: '--c-primary' },
  expiring: { label: 'Expiring Soon', badge: 'bg-warning-subtle text-on-warning-subtle', dot: 'bg-warning', hex: '--c-warning' },
  draft: { label: 'Draft', badge: 'bg-surface-muted text-on-surface-muted', dot: 'bg-text-secondary', hex: '--c-text-muted' },
  expired: { label: 'Expired', badge: 'bg-error-subtle text-on-error-subtle', dot: 'bg-error', hex: '--c-error' },
  terminated: { label: 'Terminated', badge: 'bg-info-subtle text-on-info-subtle', dot: 'bg-info', hex: '--c-info' },
};

export function downloadText(filename, text, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
export const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export async function sha256(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch { return 'plain:' + text; }
}
export const load = (k, fallback) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
export const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } };
