import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { Button, Card, EmptyState, Icon, IconButton, Input, PageHeader, useFeedback } from '../ui.jsx';
import { fmtMoney } from '../lib.js';
import { CounterpartyModal } from '../modals.jsx';

export default function Counterparties() {
  const { data, contracts, deleteCounterparty } = useApp(); const { confirm, toast } = useFeedback();
  const [modal, setModal] = useState(null); const [q, setQ] = useState('');
  const rows = useMemo(() => data.counterparties.map((p) => {
    const cs = contracts.filter((c) => c.counterpartyId === p.id);
    return { ...p, count: cs.length, total: cs.reduce((s, c) => s + (+c.value || 0), 0), live: cs.filter((c) => c.eff === 'active' || c.eff === 'expiring').length };
  }).filter((p) => !q || `${p.name} ${p.contact} ${p.email}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name)), [data.counterparties, contracts, q]);
  const del = async (p) => {
    if (await confirm({ title: 'Delete counterparty?', message: p.count ? `“${p.name}” is linked to ${p.count} contract${p.count > 1 ? 's' : ''}. They will remain but show no counterparty.` : `“${p.name}” will be removed.`, confirmLabel: 'Delete', danger: true })) { deleteCounterparty(p.id); toast('Counterparty deleted'); }
  };
  return (
    <>
      <PageHeader title="Counterparties" subtitle="Vendors, customers and partners you contract with." actions={<Button icon="add" onClick={() => setModal({})}>New counterparty</Button>} />
      <Card className="overflow-hidden">
        <div className="p-md border-b border-border max-w-sm"><Input aria-label="Search counterparties" placeholder="Search counterparties…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {rows.length === 0 ? <EmptyState icon="business" title={q ? 'No matches' : 'No counterparties yet'} text={q ? '' : 'Add the companies you sign contracts with.'} action={!q && <Button icon="add" onClick={() => setModal({})}>New counterparty</Button>} /> : (
          <div className="overflow-x-auto"><table className="w-full text-left border-collapse">
            <thead className="bg-surface border-b border-border"><tr>{['Name', 'Contact', 'Contracts', 'Total value', ''].map((h, i) => <th key={i} className={`px-md py-sm text-label-sm text-text-secondary ${i === 3 ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">{rows.map((p) => (
              <tr key={p.id} className="hover:bg-surface">
                <td className="px-md py-sm"><div className="flex items-center gap-sm"><span className="w-8 h-8 rounded bg-primary-subtle text-on-primary-subtle flex items-center justify-center text-label-sm">{p.name[0]}</span><span className="text-label-lg text-on-surface">{p.name}</span></div></td>
                <td className="px-md py-sm text-body-md text-text-secondary">{p.contact || '—'}{p.email && <div className="text-body-sm">{p.email}</div>}</td>
                <td className="px-md py-sm text-body-md">{p.count ? <Link to={`/contracts?cp=${p.id}`} className="text-link hover:underline">{p.count} <span className="text-text-secondary">({p.live} live)</span></Link> : <span className="text-text-secondary">0</span>}</td>
                <td className="px-md py-sm text-body-md text-on-surface text-right tabular-nums">{fmtMoney(p.total, data.settings.currency)}</td>
                <td className="px-md py-sm text-right whitespace-nowrap"><IconButton icon="edit" label={`Edit ${p.name}`} onClick={() => setModal(p)} /><IconButton icon="delete" label={`Delete ${p.name}`} onClick={() => del(p)} /></td>
              </tr>))}</tbody></table></div>)}
      </Card>
      <CounterpartyModal open={!!modal} initial={modal?.id ? modal : null} onClose={() => setModal(null)} />
    </>
  );
}
