import { useEffect, useState } from 'react';
import { useApp } from './store.jsx';
import { Button, Field, Input, Modal, useFeedback } from './ui.jsx';

export function CounterpartyModal({ open, onClose, initial, onSaved }) {
  const { saveCounterparty, data } = useApp(); const { toast } = useFeedback();
  const blank = { name: '', contact: '', email: '', phone: '' };
  const [f, setF] = useState(blank); const [err, setErr] = useState('');
  useEffect(() => { if (open) { setF(initial || blank); setErr(''); } }, [open]); // eslint-disable-line
  const submit = (e) => {
    e.preventDefault();
    const name = f.name.trim(); if (!name) return setErr('Name is required.');
    if (data.counterparties.some((c) => c.id !== f.id && c.name.toLowerCase() === name.toLowerCase())) return setErr('A counterparty with this name already exists.');
    const id = saveCounterparty({ ...f, name }); toast(initial ? 'Counterparty updated' : 'Counterparty added'); onSaved?.(id); onClose();
  };
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit counterparty' : 'New counterparty'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{initial ? 'Save changes' : 'Add counterparty'}</Button></>}>
      <form onSubmit={submit} className="flex flex-col gap-md">
        <Field label="Company name" required error={err}><Input value={f.name} onChange={s('name')} /></Field>
        <Field label="Contact person"><Input value={f.contact || ''} onChange={s('contact')} /></Field>
        <div className="grid sm:grid-cols-2 gap-md"><Field label="Email"><Input type="email" value={f.email || ''} onChange={s('email')} /></Field><Field label="Phone"><Input value={f.phone || ''} onChange={s('phone')} /></Field></div>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}

export function CategoryModal({ open, onClose, initial, onSaved }) {
  const { saveCategory, data } = useApp(); const { toast } = useFeedback();
  const [name, setName] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { if (open) { setName(initial?.name || ''); setErr(''); } }, [open]); // eslint-disable-line
  const submit = (e) => {
    e.preventDefault(); const n = name.trim(); if (!n) return setErr('Name is required.');
    if (data.categories.some((c) => c.id !== initial?.id && c.name.toLowerCase() === n.toLowerCase())) return setErr('This category already exists.');
    const id = saveCategory({ ...(initial || {}), name: n }); toast(initial ? 'Category updated' : 'Category added'); onSaved?.(id); onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Rename category' : 'New category'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{initial ? 'Save' : 'Add category'}</Button></>}>
      <form onSubmit={submit}><Field label="Category name" required error={err}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field></form>
    </Modal>
  );
}
