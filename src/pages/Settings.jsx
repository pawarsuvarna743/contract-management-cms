import { useRef, useState } from 'react';
import { useApp } from '../store.jsx';
import { useTheme } from '../theme.jsx';
import { Button, Card, Field, Icon, Input, PageHeader, Select, useFeedback } from '../ui.jsx';
import { downloadText } from '../lib.js';

const Section = ({ title, desc, children }) => (
  <Card className="p-lg grid lg:grid-cols-3 gap-lg"><div><h2 className="text-title-sm text-on-surface">{title}</h2><p className="text-body-sm text-text-secondary mt-xs">{desc}</p></div><div className="lg:col-span-2 flex flex-col gap-md">{children}</div></Card>
);

export default function Settings() {
  const { user, data, updateProfile, changePassword, updateSettings, loadSample, resetData, importData, deleteAccount, logout } = useApp();
  const { pref, set } = useTheme(); const { toast, confirm } = useFeedback(); const fileRef = useRef(null);
  const [p, setP] = useState({ name: user.name, title: user.title || '' });
  const [ws, setWs] = useState({ ...data.settings });
  const [pw, setPw] = useState({ cur: '', next: '' }); const [pwErr, setPwErr] = useState('');

  const savePw = async (e) => { e.preventDefault(); setPwErr('');
    if (pw.next.length < 6) return setPwErr('New password must be at least 6 characters.');
    try { await changePassword(pw.cur, pw.next); setPw({ cur: '', next: '' }); toast('Password changed'); } catch (x) { setPwErr(x.message); } };
  const doImport = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { importData(JSON.parse(await f.text())); toast('Data imported'); } catch (x) { toast(x.message || 'Invalid file', 'error'); } };

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your profile, workspace, appearance and data." />
      <Section title="Appearance" desc="Choose how ContractFlow looks on this device.">
        <div className="grid grid-cols-3 gap-sm max-w-md" role="radiogroup" aria-label="Theme">
          {[['light', 'light_mode', 'Light'], ['dark', 'dark_mode', 'Dark'], ['system', 'computer', 'System']].map(([k, i, l]) => (
            <button key={k} role="radio" aria-checked={pref === k} type="button" onClick={() => set(k)}
              className={`flex flex-col items-center gap-xs p-md rounded-lg border cursor-pointer transition-colors ${pref === k ? 'border-primary bg-primary-subtle text-on-primary-subtle' : 'border-border hover:bg-surface-muted text-on-surface'}`}><Icon name={i} size={22} /><span className="text-label-md">{l}</span></button>))}
        </div>
      </Section>
      <Section title="Profile" desc="Your name appears on activity and as the default contract owner.">
        <form className="flex flex-col gap-md max-w-md" onSubmit={(e) => { e.preventDefault(); if (!p.name.trim()) return; updateProfile({ name: p.name.trim(), title: p.title }); toast('Profile saved'); }}>
          <Field label="Full name" required><Input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
          <Field label="Job title"><Input value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} /></Field>
          <Field label="Email"><Input value={user.email} disabled /></Field>
          <Button type="submit" className="w-fit">Save profile</Button>
        </form>
      </Section>
      <Section title="Workspace" desc="Organisation-wide preferences.">
        <form className="flex flex-col gap-md max-w-md" onSubmit={(e) => { e.preventDefault(); updateSettings({ workspace: ws.workspace.trim() || 'My Workspace', expiryWindow: Math.max(1, +ws.expiryWindow || 30), currency: ws.currency }); toast('Workspace saved'); }}>
          <Field label="Workspace name"><Input value={ws.workspace} onChange={(e) => setWs({ ...ws, workspace: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-md">
            <Field label="“Expiring soon” window (days)"><Input type="number" min="1" max="365" value={ws.expiryWindow} onChange={(e) => setWs({ ...ws, expiryWindow: e.target.value })} /></Field>
            <Field label="Currency"><Select value={ws.currency} onChange={(e) => setWs({ ...ws, currency: e.target.value })}>{['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY'].map((c) => <option key={c}>{c}</option>)}</Select></Field>
          </div>
          <Button type="submit" className="w-fit">Save workspace</Button>
        </form>
      </Section>
      <Section title="Password" desc="Change your sign-in password.">
        <form className="flex flex-col gap-md max-w-md" onSubmit={savePw}>
          <Field label="Current password"><Input type="password" value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="New password" error={pwErr}><Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></Field>
          <Button type="submit" variant="secondary" className="w-fit" disabled={!pw.cur || !pw.next}>Change password</Button>
        </form>
      </Section>
      <Section title="Data" desc="All data is stored locally in this browser. Export a backup regularly.">
        <div className="flex flex-wrap gap-sm">
          <Button variant="secondary" icon="download" onClick={() => { downloadText('contractflow-backup.json', JSON.stringify({ ...data, documents: [] }, null, 2), 'application/json'); toast('Backup downloaded'); }}>Export JSON</Button>
          <Button variant="secondary" icon="upload" onClick={() => fileRef.current.click()}>Import JSON</Button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={doImport} aria-label="Import backup" />
          <Button variant="secondary" icon="science" onClick={async () => { if (await confirm({ title: 'Load sample data?', message: 'This replaces your current contracts, counterparties and activity.', confirmLabel: 'Load sample' })) { loadSample(); toast('Sample data loaded'); } }}>Load sample data</Button>
        </div>
        <p className="text-body-sm text-text-secondary">Backups include contracts, counterparties and categories — not uploaded files.</p>
      </Section>
      <Section title="Danger zone" desc="These actions cannot be undone.">
        <div className="flex flex-wrap gap-sm">
          <Button variant="dangerOutline" icon="delete_sweep" onClick={async () => { if (await confirm({ title: 'Erase all data?', message: 'All contracts, counterparties and documents will be deleted.', confirmLabel: 'Erase everything', danger: true })) { await resetData(); toast('Workspace cleared'); } }}>Erase workspace data</Button>
          <Button variant="dangerOutline" icon="person_remove" onClick={async () => { if (await confirm({ title: 'Delete account?', message: 'Your account and all its data will be removed from this browser.', confirmLabel: 'Delete account', danger: true })) await deleteAccount(); }}>Delete account</Button>
          <Button variant="ghost" icon="logout" onClick={logout}>Sign out</Button>
        </div>
      </Section>
    </>
  );
}
