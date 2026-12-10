import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { Card, Icon, PageHeader, StatusBadge, EmptyState, Button } from '../ui.jsx';
import { STATUS, daysUntil, fmtDate, fmtDateTime, fmtMoney } from '../lib.js';

function Kpi({ label, icon, iconCls, value, chip, chipCls = 'text-text-secondary' }) {
  return (
    <Card className="p-md flex flex-col justify-between gap-sm h-full" aria-label={label}>
      <header className="flex items-center justify-between gap-sm"><h2 className="text-label-md text-text-secondary">{label}</h2><Icon name={icon} className={iconCls} /></header>
      <div className="flex items-baseline justify-between gap-sm"><span className="text-display-lg text-on-surface tabular-nums">{value}</span><span className={`text-label-sm tabular-nums ${chipCls}`}>{chip}</span></div>
    </Card>
  );
}

function Donut({ counts }) {
  const order = ['active', 'expiring', 'draft', 'expired', 'terminated'];
  let offset = 0;
  const segs = order.map((k) => { const pct = counts.total ? (counts[k] / counts.total) * 100 : 0; const s = { k, pct, offset }; offset += pct; return s; });
  return (
    <Card className="lg:col-span-4 p-lg flex flex-col justify-between gap-md">
      <div className="flex items-center justify-between"><h2 className="text-title-sm text-on-surface">Contract Overview</h2><span className="text-body-sm text-text-secondary">By status</span></div>
      <div className="flex items-center gap-lg">
        <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 36 36" className="w-36 h-36 -rotate-90" role="img" aria-label="Contract status breakdown donut chart">
            <circle cx="18" cy="18" r="15.9155" fill="transparent" style={{ stroke: 'rgb(var(--c-border))' }} strokeWidth="3.5" />
            {segs.filter((s) => s.pct > 0).map((s) => (
              <circle key={s.k} cx="18" cy="18" r="15.9155" fill="transparent" strokeWidth="3.5"
                style={{ stroke: `rgb(var(${STATUS[s.k].hex}))` }} strokeDasharray={`${s.pct} ${100 - s.pct}`} strokeDashoffset={-s.offset} />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-headline-md text-on-surface tabular-nums">{counts.total}</span><span className="text-label-sm text-text-secondary">Total</span></div>
        </div>
        <ul className="flex-1 flex flex-col gap-sm">
          {order.filter((k) => k !== 'terminated' || counts.terminated > 0).map((k) => (
            <li key={k}><Link to={`/contracts?status=${k}`} className="flex items-center justify-between hover:opacity-80">
              <span className="flex items-center gap-sm text-body-sm text-on-surface"><span className={`w-2.5 h-2.5 rounded-full ${STATUS[k].dot}`} style={k === 'active' ? { background: 'rgb(var(--c-primary))' } : undefined} />{STATUS[k].label.replace(' Soon', ' Soon')}</span>
              <span className="text-label-sm text-on-surface tabular-nums">{counts[k]}</span></Link></li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function MonthlyChart({ contracts, activity }) {
  const months = useMemo(() => {
    const out = [];
    for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); out.push({ y: d.getFullYear(), m: d.getMonth(), label: d.toLocaleString('en-US', { month: 'short' }), created: 0, renewed: 0 }); }
    const slot = (ts) => { const d = new Date(ts); return out.find((x) => x.y === d.getFullYear() && x.m === d.getMonth()); };
    contracts.forEach((c) => { const s = slot(c.createdAt); if (s) s.created++; });
    activity.filter((a) => a.type === 'renewed').forEach((a) => { const s = slot(a.at); if (s) s.renewed++; });
    return out;
  }, [contracts, activity]);
  const max = Math.max(1, ...months.map((m) => Math.max(m.created, m.renewed)));
  return (
    <Card className="lg:col-span-5 p-lg flex flex-col justify-between gap-md">
      <div className="flex items-center justify-between flex-wrap gap-sm">
        <h2 className="text-title-sm text-on-surface">Monthly Contract Activity</h2>
        <div className="flex items-center gap-md">
          <span className="flex items-center gap-xs text-label-sm text-text-secondary"><span className="w-2.5 h-2.5 rounded-sm bg-primary" />Created</span>
          <span className="flex items-center gap-xs text-label-sm text-text-secondary"><span className="w-2.5 h-2.5 rounded-sm bg-primary-subtle border border-primary" />Renewed</span>
        </div>
      </div>
      <div className="h-40 grid grid-cols-6 gap-md items-end pt-md border-b border-border pb-xs" role="img" aria-label="Monthly created and renewed contracts, last six months">
        {months.map((m, i) => (
          <div key={m.label + i} className="flex flex-col items-center gap-xs h-full justify-end">
            <div className="w-full flex items-end justify-center gap-xs h-28">
              <div title={`${m.created} created`} className="w-4 bg-primary rounded-t transition-all" style={{ height: `${(m.created / max) * 100}%`, minHeight: m.created ? 3 : 0 }} />
              <div title={`${m.renewed} renewed`} className="w-4 bg-primary-subtle border border-primary rounded-t transition-all" style={{ height: `${(m.renewed / max) * 100}%`, minHeight: m.renewed ? 3 : 0 }} />
            </div>
            <span className={`text-label-sm ${i === 5 ? 'text-on-surface' : 'text-text-secondary'}`}>{m.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { user, data, contracts, counts } = useApp();
  const cur = data.settings.currency;
  const recent = [...contracts].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  const upcoming = contracts.filter((c) => (c.eff === 'active' || c.eff === 'expiring') && c.endDate).sort((a, b) => a.endDate.localeCompare(b.endDate)).slice(0, 4);
  const pct = counts.total ? ((counts.active / counts.total) * 100).toFixed(1) : '0.0';
  const thisMonth = contracts.filter((c) => { const d = new Date(c.createdAt), n = new Date(); return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); }).length;
  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(' ')[0]}`} subtitle="Here is an overview of your active agreements, upcoming renewals, and recent contract activity."
        actions={<Link to="/contracts/new"><Button icon="add">New Contract</Button></Link>} />

      <section aria-label="Contract summary metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-md items-stretch">
        <Kpi label="Total Contracts" icon="description" iconCls="text-link" value={counts.total} chip={`+${thisMonth} this mo`} chipCls="text-on-success-subtle bg-success-subtle px-sm py-0.5 rounded-full" />
        <Kpi label="Active Contracts" icon="check_circle" iconCls="text-success" value={counts.active} chip={`${pct}%`} />
        <Kpi label="Draft Contracts" icon="edit_document" iconCls="text-text-secondary" value={counts.draft} chip="In review" />
        <Kpi label="Expiring Soon" icon="schedule" iconCls="text-warning" value={counts.expiring} chip={`Next ${data.settings.expiryWindow}d`} chipCls="text-on-warning-subtle bg-warning-subtle px-sm py-0.5 rounded-full" />
        <Kpi label="Expired Contracts" icon="error" iconCls="text-error" value={counts.expired} chip={counts.expired ? 'Action needed' : 'All clear'} chipCls={counts.expired ? 'text-on-error-subtle bg-error-subtle px-sm py-0.5 rounded-full' : 'text-text-secondary'} />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-md items-stretch">
        <Donut counts={counts} />
        <MonthlyChart contracts={contracts} activity={data.activity} />
        <div className="lg:col-span-3 flex flex-col gap-md">
          {[['/contracts/new', 'note_add', 'Create Contract', 'Draft a new agreement', true], ['/documents?upload=1', 'upload_file', 'Upload Document', 'Add signed PDF or SOW']].map(([to, icon, t, s, primary]) => (
            <Link key={to} to={to} className="flex-1 bg-surface-card border border-border hover:border-primary rounded-lg p-md shadow-xs flex items-center gap-md transition-colors duration-state-change">
              <div className={`w-10 h-10 rounded flex items-center justify-center shrink-0 ${primary ? 'bg-primary-subtle text-on-primary-subtle' : 'bg-surface-muted text-on-surface-muted'}`}><Icon name={icon} size={20} /></div>
              <div className="flex flex-col"><span className="text-title-sm text-on-surface">{t}</span><span className="text-body-sm text-text-secondary">{s}</span></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-md items-start">
        <Card className="lg:col-span-7 overflow-hidden">
          <div className="px-lg py-md border-b border-border flex items-center justify-between"><h2 className="text-title-sm text-on-surface">Recent Contracts</h2><Link to="/contracts" className="text-label-md text-link hover:underline">View all</Link></div>
          {recent.length === 0 ? <EmptyState icon="description" title="No contracts yet" text="Create your first contract to see it here." action={<Link to="/contracts/new"><Button icon="add">New Contract</Button></Link>} /> : (
            <div className="overflow-x-auto"><table className="w-full text-left border-collapse">
              <thead className="bg-surface border-b border-border"><tr>{['Contract', 'Counterparty', 'Value', 'Status'].map((h, i) => <th key={h} scope="col" className={`px-md py-sm text-label-sm text-text-secondary ${i === 2 ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                {recent.map((c) => (
                  <tr key={c.id} className="hover:bg-surface transition-colors duration-state-change">
                    <td className="px-md py-sm"><Link to={`/contracts/${c.id}`} className="text-label-lg text-on-surface hover:text-link block">{c.title}</Link><span className="font-mono text-mono-sm text-text-secondary">{c.number}</span></td>
                    <td className="px-md py-sm text-body-md text-text-secondary">{c.cp?.name || '—'}</td>
                    <td className="px-md py-sm text-body-md text-on-surface text-right tabular-nums">{fmtMoney(c.value, cur)}</td>
                    <td className="px-md py-sm"><StatusBadge status={c.eff} /></td>
                  </tr>))}
              </tbody></table></div>)}
        </Card>

        <div className="lg:col-span-5 flex flex-col gap-md">
          <Card className="p-lg flex flex-col gap-md">
            <div className="flex items-center justify-between"><h2 className="text-title-sm text-on-surface">Upcoming Renewals</h2><Link to="/renewals" className="text-label-md text-link hover:underline">View all</Link></div>
            {upcoming.length === 0 ? <p className="text-body-md text-text-secondary">No upcoming renewals.</p> : (
              <ul className="divide-y divide-border">
                {upcoming.map((c) => { const d = daysUntil(c.endDate); return (
                  <li key={c.id} className="py-sm first:pt-0 last:pb-0 flex items-center justify-between gap-sm">
                    <Link to={`/contracts/${c.id}`} className="flex flex-col min-w-0"><span className="text-label-md text-on-surface truncate">{c.title}</span><span className="text-body-sm text-text-secondary truncate">{c.cp?.name || '—'} · {fmtDate(c.endDate)}</span></Link>
                    <span className={`px-sm py-0.5 rounded-full text-label-sm tabular-nums shrink-0 ${d <= 7 ? 'bg-error-subtle text-on-error-subtle' : d <= data.settings.expiryWindow ? 'bg-warning-subtle text-on-warning-subtle' : 'bg-surface-muted text-on-surface-muted'}`}>{d}d left</span>
                  </li>); })}
              </ul>)}
          </Card>
          <Card className="p-lg flex flex-col gap-md">
            <h2 className="text-title-sm text-on-surface">Recent Activity</h2>
            {data.activity.length === 0 ? <p className="text-body-md text-text-secondary">Activity will appear here as you work.</p> : (
              <ul className="flex flex-col gap-md">
                {data.activity.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex items-start gap-sm">
                    <span className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${{ warning: 'bg-warning', success: 'bg-success' }[a.color] || 'bg-primary'}`} />
                    <div className="flex flex-col"><span className="text-body-sm text-on-surface"><strong>{a.actor}</strong> {a.verb} {a.contractId ? <Link to={`/contracts/${a.contractId}`} className="text-link font-medium">{a.target}</Link> : <strong>{a.target}</strong>}</span>
                      <span className="text-label-sm text-text-secondary">{fmtDateTime(a.at)}</span></div>
                  </li>))}
              </ul>)}
          </Card>
        </div>
      </section>
    </>
  );
}
