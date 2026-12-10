import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { Button, Card, EmptyState, Field, Modal, PageHeader, Select, StatusBadge, useFeedback } from '../ui.jsx';
import { daysUntil, fmtDate, fmtMoney } from '../lib.js';

export default function Renewals() {
  const { contracts, data, renewContract } = useApp(); const { toast } = useFeedback();
  const [tab, setTab] = useState('upcoming'); const [target, setTarget] = useState(null); const [months, setMonths] = useState(12);
  const live = contracts.filter((c) => c.eff === 'active' || c.eff === 'expiring');
  const upcoming = live.filter((c) => c.endDate && daysUntil(c.endDate) <= 90).sort((a, b) => a.endDate.localeCompare(b.endDate));
  const expired = contracts.filter((c) => c.eff === 'expired').sort((a, b) => b.endDate.localeCompare(a.endDate));
  const list = tab === 'upcoming' ? upcoming : expired;
  const go = () => { renewContract(target.id, +months); toast(`Renewed “${target.title}”`); setTarget(null); };

  const groups = list.reduce((m, c) => { const k = new Date(c.endDate + 'T00:00').toLocaleString('en-US', { month: 'long', year: 'numeric' }); (m[k] ||= []).push(c); return m; }, {});
  return (
    <>
      <PageHeader title="Renewals & Expiry" subtitle={`Contracts ending within 90 days, and those that have already expired. “Expiring soon” = within ${data.settings.expiryWindow} days.`} />
      <div className="flex gap-xs border-b border-border" role="tablist">
        {[['upcoming', 'Upcoming', upcoming.length], ['expired', 'Expired', expired.length]].map(([k, l, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)}
            className={`px-md py-sm text-label-lg -mb-px border-b-2 cursor-pointer ${tab === k ? 'border-primary text-link' : 'border-transparent text-text-secondary hover:text-on-surface'}`}>{l} <span className="ml-xs px-xs rounded-full bg-surface-muted text-label-sm tabular-nums">{n}</span></button>))}
      </div>
      {list.length === 0 ? <Card><EmptyState icon={tab === 'upcoming' ? 'event_available' : 'verified'} title={tab === 'upcoming' ? 'Nothing due in the next 90 days' : 'No expired contracts'} text="You're all caught up." /></Card> : (
        Object.entries(groups).map(([month, cs]) => (
          <section key={month} className="flex flex-col gap-sm"><h2 className="text-label-md text-text-secondary uppercase tracking-wide">{month}</h2>
            <Card className="divide-y divide-border">{cs.map((c) => { const d = daysUntil(c.endDate); return (
              <div key={c.id} className="p-md flex flex-wrap items-center gap-md">
                <div className="w-12 text-center shrink-0"><div className="text-label-sm text-text-secondary uppercase">{new Date(c.endDate + 'T00:00').toLocaleString('en-US', { month: 'short' })}</div><div className="text-headline-md text-on-surface tabular-nums">{c.endDate.slice(8)}</div></div>
                <div className="flex-1 min-w-[180px]"><Link to={`/contracts/${c.id}`} className="text-label-lg text-on-surface hover:text-link">{c.title}</Link><div className="text-body-sm text-text-secondary">{c.cp?.name || '—'} · {fmtMoney(c.value, data.settings.currency)}{c.autoRenew && ' · auto-renews'}</div></div>
                <span className={`px-sm py-0.5 rounded-full text-label-sm tabular-nums ${d < 0 ? 'bg-error-subtle text-on-error-subtle' : d <= 7 ? 'bg-error-subtle text-on-error-subtle' : d <= data.settings.expiryWindow ? 'bg-warning-subtle text-on-warning-subtle' : 'bg-surface-muted text-on-surface-muted'}`}>{d < 0 ? `${-d}d ago` : d === 0 ? 'Today' : `${d}d left`}</span>
                <StatusBadge status={c.eff} />
                <Button size="sm" variant="secondary" icon="autorenew" onClick={() => setTarget(c)}>Renew</Button>
              </div>); })}</Card></section>)))}
      <Modal open={!!target} onClose={() => setTarget(null)} title="Renew contract" footer={<><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button onClick={go}>Renew</Button></>}>
        <div className="flex flex-col gap-md"><p className="text-body-md text-text-secondary">{target?.title} currently ends {fmtDate(target?.endDate)}.</p>
          <Field label="Renewal term"><Select value={months} onChange={(e) => setMonths(e.target.value)}>{[[3, '3 months'], [6, '6 months'], [12, '1 year'], [24, '2 years'], [36, '3 years']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field></div>
      </Modal>
    </>
  );
}
