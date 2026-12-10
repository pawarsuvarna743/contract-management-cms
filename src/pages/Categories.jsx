import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { Button, Card, EmptyState, Icon, IconButton, PageHeader, useFeedback } from '../ui.jsx';
import { fmtMoney } from '../lib.js';
import { CategoryModal } from '../modals.jsx';

export default function Categories() {
  const { data, contracts, deleteCategory } = useApp(); const { confirm, toast } = useFeedback();
  const [modal, setModal] = useState(null);
  const del = async (c, n) => { if (await confirm({ title: 'Delete category?', message: n ? `${n} contract${n > 1 ? 's use' : ' uses'} “${c.name}”; they will become uncategorised.` : `“${c.name}” will be removed.`, confirmLabel: 'Delete', danger: true })) { deleteCategory(c.id); toast('Category deleted'); } };
  return (
    <>
      <PageHeader title="Categories" subtitle="Group contracts by type to filter and report faster." actions={<Button icon="add" onClick={() => setModal({})}>New category</Button>} />
      {data.categories.length === 0 ? <Card><EmptyState icon="category" title="No categories" text="Create categories like Services or NDA." action={<Button icon="add" onClick={() => setModal({})}>New category</Button>} /></Card> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-md">
          {data.categories.map((c) => {
            const cs = contracts.filter((x) => x.categoryId === c.id); const total = cs.reduce((s, x) => s + (+x.value || 0), 0);
            return (
              <Card key={c.id} className="p-md flex flex-col gap-md">
                <div className="flex items-start justify-between gap-sm">
                  <div className="flex items-center gap-sm min-w-0"><div className="w-9 h-9 rounded bg-primary-subtle text-on-primary-subtle flex items-center justify-center shrink-0"><Icon name="category" /></div><h2 className="text-title-sm text-on-surface truncate">{c.name}</h2></div>
                  <div className="flex shrink-0"><IconButton icon="edit" label={`Rename ${c.name}`} onClick={() => setModal(c)} className="!p-xs" /><IconButton icon="delete" label={`Delete ${c.name}`} onClick={() => del(c, cs.length)} className="!p-xs" /></div>
                </div>
                <div className="flex items-end justify-between"><div><div className="text-display-lg text-on-surface tabular-nums">{cs.length}</div><div className="text-body-sm text-text-secondary">contract{cs.length === 1 ? '' : 's'} · {fmtMoney(total, data.settings.currency)}</div></div>
                  {cs.length > 0 && <Link to={`/contracts?cat=${c.id}`} className="text-label-md text-link hover:underline">View</Link>}</div>
              </Card>);
          })}
        </div>)}
      <CategoryModal open={!!modal} initial={modal?.id ? modal : null} onClose={() => setModal(null)} />
    </>
  );
}
