import { useMemo, useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { Button, Card, EmptyState, Icon, Input, Pagination, PageHeader, Select, StatusBadge, useFeedback } from '../ui.jsx';
import { STATUS, csvCell, downloadText, fmtDate, fmtMoney } from '../lib.js';

const PER = 10;
export default function Contracts() {
  const { contracts, data, deleteContracts } = useApp();
  const { confirm, toast } = useFeedback(); const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(''); const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ key: 'createdAt', dir: 'desc' }); const [sel, setSel] = useState([]);
  const status = sp.get('status') || ''; const cat = sp.get('cat') || ''; const cpId = sp.get('cp') || '';
  const setF = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };
  useEffect(() => { setPage(1); setSel([]); }, [q, status, cat, cpId]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const val = { title: (c) => c.title.toLowerCase(), cp: (c) => c.cp?.name.toLowerCase() || '', value: (c) => +c.value || 0, endDate: (c) => c.endDate || '9999', createdAt: (c) => c.createdAt, status: (c) => c.eff };
    const f = contracts.filter((c) => (!status || c.eff === status) && (!cat || c.categoryId === cat) && (!cpId || c.counterpartyId === cpId)
      && (!s || `${c.title} ${c.number} ${c.cp?.name || ''} ${c.cat?.name || ''}`.toLowerCase().includes(s)));
    const g = val[sort.key]; const m = sort.dir === 'asc' ? 1 : -1;
    return f.sort((a, b) => (g(a) > g(b) ? m : g(a) < g(b) ? -m : 0));
  }, [contracts, q, status, cat, cpId, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const view = rows.slice((page - 1) * PER, page * PER);
  const allSel = view.length > 0 && view.every((c) => sel.includes(c.id));

  const th = (key, label, right) => (
    <th scope="col" className={`px-md py-sm text-label-sm text-text-secondary ${right ? 'text-right' : ''}`} aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="inline-flex items-center gap-xs hover:text-on-surface cursor-pointer" onClick={() => setSort({ key, dir: sort.key === key && sort.dir === 'asc' ? 'desc' : 'asc' })}>
        {label}{sort.key === key && <Icon name={sort.dir === 'asc' ? 'arrow_upward' : 'arrow_downward'} size={14} />}</button></th>);

  const exportCsv = () => {
    const head = ['Number', 'Title', 'Counterparty', 'Category', 'Status', 'Value', 'Start', 'End', 'Auto-renew', 'Owner'];
    const body = rows.map((c) => [c.number, c.title, c.cp?.name, c.cat?.name, STATUS[c.eff].label, c.value, c.startDate, c.endDate, c.autoRenew ? 'Yes' : 'No', c.owner]);
    downloadText('contracts.csv', [head, ...body].map((r) => r.map(csvCell).join(',')).join('\n'));
    toast(`Exported ${rows.length} contracts`);
  };
  const del = async () => {
    if (await confirm({ title: `Delete ${sel.length} contract${sel.length > 1 ? 's' : ''}?`, message: 'This also removes their documents and activity. This cannot be undone.', confirmLabel: 'Delete', danger: true })) {
      await deleteContracts(sel); toast(`${sel.length} deleted`); setSel([]);
    }
  };
  const filtered = q || status || cat || cpId;

  return (
    <>
      <PageHeader title="All Contracts" subtitle={`${contracts.length} contract${contracts.length === 1 ? '' : 's'} in ${data.settings.workspace}`}
        actions={<><Button variant="secondary" icon="download" onClick={exportCsv} disabled={!rows.length}>Export CSV</Button><Link to="/contracts/new"><Button icon="add">New Contract</Button></Link></>} />
      <Card className="overflow-hidden">
        <div className="p-md flex flex-wrap items-center gap-sm border-b border-border">
          <div className="relative flex-1 min-w-[200px] max-w-sm"><Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
            <Input aria-label="Filter contracts" placeholder="Filter by title, number, vendor…" value={q} onChange={(e) => setQ(e.target.value)} className="!pl-9" /></div>
          <Select aria-label="Status" value={status} onChange={(e) => setF('status', e.target.value)} className="!w-auto"><option value="">All statuses</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
          <Select aria-label="Category" value={cat} onChange={(e) => setF('cat', e.target.value)} className="!w-auto"><option value="">All categories</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Select aria-label="Counterparty" value={cpId} onChange={(e) => setF('cp', e.target.value)} className="!w-auto max-w-[200px]"><option value="">All counterparties</option>{data.counterparties.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          {filtered && <Button variant="ghost" size="sm" onClick={() => { setQ(''); setSp({}, { replace: true }); }}>Clear</Button>}
          {sel.length > 0 && <Button variant="dangerOutline" size="sm" icon="delete" onClick={del} className="ml-auto">Delete {sel.length}</Button>}
        </div>
        {rows.length === 0 ? (
          <EmptyState icon="description" title={filtered ? 'No matching contracts' : 'No contracts yet'} text={filtered ? 'Try adjusting your filters.' : 'Create a contract to get started.'}
            action={!filtered && <Link to="/contracts/new"><Button icon="add">New Contract</Button></Link>} />
        ) : (
          <div className="overflow-x-auto"><table className="w-full text-left border-collapse">
            <thead className="bg-surface border-b border-border"><tr>
              <th className="w-10 pl-md py-sm"><input type="checkbox" aria-label="Select all" checked={allSel} onChange={() => setSel(allSel ? [] : view.map((c) => c.id))} className="rounded accent-[rgb(var(--c-primary))]" /></th>
              {th('title', 'Contract')}{th('cp', 'Counterparty')}<th className="px-md py-sm text-label-sm text-text-secondary">Category</th>{th('value', 'Value', true)}{th('endDate', 'Ends')}{th('status', 'Status')}</tr></thead>
            <tbody className="divide-y divide-border">
              {view.map((c) => (
                <tr key={c.id} onClick={() => nav(`/contracts/${c.id}`)} className="hover:bg-surface transition-colors duration-state-change cursor-pointer">
                  <td className="pl-md" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${c.title}`} checked={sel.includes(c.id)} onChange={() => setSel((s) => s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id])} className="rounded accent-[rgb(var(--c-primary))]" /></td>
                  <td className="px-md py-sm"><Link to={`/contracts/${c.id}`} onClick={(e) => e.stopPropagation()} className="text-label-lg text-on-surface hover:text-link block">{c.title}</Link><span className="font-mono text-mono-sm text-text-secondary">{c.number}</span></td>
                  <td className="px-md py-sm text-body-md text-text-secondary">{c.cp?.name || '—'}</td>
                  <td className="px-md py-sm text-body-md text-text-secondary">{c.cat?.name || '—'}</td>
                  <td className="px-md py-sm text-body-md text-on-surface text-right tabular-nums">{fmtMoney(c.value, data.settings.currency)}</td>
                  <td className="px-md py-sm text-body-md text-text-secondary whitespace-nowrap">{fmtDate(c.endDate)}</td>
                  <td className="px-md py-sm"><StatusBadge status={c.eff} /></td>
                </tr>))}
            </tbody></table></div>)}
        <Pagination page={page} pages={pages} total={rows.length} per={PER} onChange={setPage} />
      </Card>
    </>
  );
}
