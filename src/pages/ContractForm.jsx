import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { Button, Card, Field, Input, PageHeader, Select, Textarea, useFeedback } from '../ui.jsx';
import { addMonthsISO, todayISO } from '../lib.js';
import { CategoryModal, CounterpartyModal } from '../modals.jsx';

export default function ContractForm() {
  const { id } = useParams(); const nav = useNavigate();
  const { data, user, addContract, updateContract } = useApp(); const { toast } = useFeedback();
  const existing = id ? data.contracts.find((c) => c.id === id) : null;
  const [f, setF] = useState(() => existing ? { ...existing } : {
    title: '', counterpartyId: '', categoryId: '', value: '', startDate: todayISO(), endDate: addMonthsISO(todayISO(), 12),
    status: 'draft', autoRenew: false, owner: user.name, description: '',
  });
  const [errs, setErrs] = useState({}); const [cpModal, setCp] = useState(false); const [catModal, setCat] = useState(false);
  if (id && !existing) return <Navigate to="/contracts" replace />;
  const s = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = (e) => {
    e.preventDefault(); const er = {};
    if (!f.title.trim()) er.title = 'Title is required.';
    if (!f.counterpartyId) er.counterpartyId = 'Choose a counterparty.';
    if (f.value !== '' && (Number.isNaN(+f.value) || +f.value < 0)) er.value = 'Enter a valid amount.';
    if (f.status !== 'draft' && !f.endDate && f.autoRenew) er.endDate = 'Auto-renewing contracts need an end date.';
    if (f.startDate && f.endDate && f.endDate < f.startDate) er.endDate = 'End date must be after the start date.';
    setErrs(er); if (Object.keys(er).length) return;
    const clean = { ...f, title: f.title.trim(), value: f.value === '' ? 0 : +f.value };
    if (existing) { updateContract(existing.id, clean); toast('Contract updated'); nav(`/contracts/${existing.id}`); }
    else { const nid = addContract(clean); toast('Contract created'); nav(`/contracts/${nid}`); }
  };

  return (
    <>
      <PageHeader title={existing ? 'Edit contract' : 'New contract'} subtitle={existing ? existing.number : 'Fill in the details below. You can attach documents after saving.'} />
      <form onSubmit={submit} noValidate>
        <Card className="p-lg max-w-3xl flex flex-col gap-md">
          <Field label="Contract title" required error={errs.title}><Input value={f.title} onChange={s('title')} placeholder="e.g. Enterprise MSA 2027" /></Field>
          <div className="grid sm:grid-cols-2 gap-md">
            <Field label="Counterparty" required error={errs.counterpartyId} hint={<button type="button" className="text-link cursor-pointer" onClick={() => setCp(true)}>+ Add new counterparty</button>}>
              <Select value={f.counterpartyId} onChange={s('counterpartyId')}><option value="">Select…</option>{data.counterparties.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Category" hint={<button type="button" className="text-link cursor-pointer" onClick={() => setCat(true)}>+ Add new category</button>}>
              <Select value={f.categoryId} onChange={s('categoryId')}><option value="">None</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-md">
            <Field label={`Value (${data.settings.currency})`} error={errs.value}><Input type="number" min="0" step="any" value={f.value} onChange={s('value')} placeholder="0" /></Field>
            <Field label="Start date"><Input type="date" value={f.startDate} onChange={s('startDate')} /></Field>
            <Field label="End date" error={errs.endDate}><Input type="date" value={f.endDate} onChange={s('endDate')} /></Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-md">
            <Field label="Status" hint="Expiring Soon and Expired are set automatically from the end date.">
              <Select value={f.status} onChange={s('status')}><option value="draft">Draft</option><option value="active">Active</option><option value="terminated">Terminated</option></Select></Field>
            <Field label="Owner"><Input value={f.owner} onChange={s('owner')} /></Field>
          </div>
          <label className="flex items-center gap-sm text-body-md text-on-surface cursor-pointer w-fit"><input type="checkbox" checked={f.autoRenew} onChange={s('autoRenew')} className="rounded accent-[rgb(var(--c-primary))]" />Auto-renews at end of term</label>
          <Field label="Description / notes"><Textarea rows={4} value={f.description} onChange={s('description')} placeholder="Key terms, obligations, renewal conditions…" /></Field>
          <div className="flex justify-end gap-sm pt-sm border-t border-border">
            <Link to={existing ? `/contracts/${existing.id}` : '/contracts'}><Button variant="secondary">Cancel</Button></Link>
            <Button type="submit">{existing ? 'Save changes' : 'Create contract'}</Button>
          </div>
        </Card>
      </form>
      <CounterpartyModal open={cpModal} onClose={() => setCp(false)} onSaved={(i) => setF((x) => ({ ...x, counterpartyId: i }))} />
      <CategoryModal open={catModal} onClose={() => setCat(false)} onSaved={(i) => setF((x) => ({ ...x, categoryId: i }))} />
    </>
  );
}
