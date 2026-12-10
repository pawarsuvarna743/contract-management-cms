import { useState } from 'react';
import { useApp } from './store.jsx';
import { useTheme } from './theme.jsx';
import { Button, Field, Icon, IconButton, Input } from './ui.jsx';

export default function Auth() {
  const { signup, login } = useApp(); const { toggle, dark } = useTheme();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', workspace: '', withSample: true });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (mode === 'signup' && f.password.length < 6) return setErr('Password must be at least 6 characters.');
    setBusy(true);
    try { await (mode === 'signup' ? signup(f) : login(f)); } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-2xl bg-primary text-on-primary">
        <div className="flex items-center gap-sm"><div className="w-8 h-8 rounded bg-white/15 flex items-center justify-center"><Icon name="description" /></div><span className="text-title-sm">ContractFlow</span></div>
        <div className="flex flex-col gap-md max-w-md">
          <h2 className="text-display-lg">Every agreement, every deadline, in one place.</h2>
          <p className="text-body-md opacity-90">Track contracts, counterparties and renewals. Get warned before anything expires — and keep every signed document attached to the contract it belongs to.</p>
          <ul className="flex flex-col gap-sm text-body-md">{['Renewal & expiry tracking', 'Counterparty and category management', 'Document storage per contract'].map((t) => <li key={t} className="flex items-center gap-sm"><Icon name="check_circle" fill />{t}</li>)}</ul>
        </div>
        <span className="text-body-sm opacity-70">Data stays in your browser.</span>
      </div>
      <div className="flex flex-col p-md relative">
        <div className="absolute top-md right-md"><IconButton icon={dark ? 'light_mode' : 'dark_mode'} label="Toggle theme" onClick={toggle} /></div>
        <form onSubmit={submit} className="m-auto w-full max-w-sm flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <h1 className="text-headline-lg text-on-surface">{mode === 'login' ? 'Welcome back' : 'Create your workspace'}</h1>
            <p className="text-body-md text-text-secondary">{mode === 'login' ? 'Sign in to continue to ContractFlow.' : 'Start managing contracts in under a minute.'}</p>
          </div>
          {mode === 'signup' && <>
            <Field label="Full name" required><Input required value={f.name} onChange={set('name')} autoComplete="name" /></Field>
            <Field label="Workspace name"><Input value={f.workspace} onChange={set('workspace')} placeholder="Acme Legal Ops" /></Field>
          </>}
          <Field label="Email" required><Input required type="email" value={f.email} onChange={set('email')} autoComplete="email" /></Field>
          <Field label="Password" required><Input required type="password" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>
          {mode === 'signup' && <label className="flex items-center gap-sm text-body-md text-on-surface cursor-pointer"><input type="checkbox" checked={f.withSample} onChange={set('withSample')} className="rounded accent-[rgb(var(--c-primary))]" />Start with sample contracts</label>}
          {err && <p role="alert" className="text-body-sm text-on-error-subtle bg-error-subtle rounded px-sm py-sm">{err}</p>}
          <Button type="submit" disabled={busy}>{mode === 'login' ? 'Sign in' : 'Create account'}</Button>
          <p className="text-body-md text-text-secondary text-center">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button type="button" className="text-link text-label-lg cursor-pointer" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErr(''); }}>{mode === 'login' ? 'Sign up' : 'Sign in'}</button>
          </p>
        </form>
      </div>
    </div>
  );
}
