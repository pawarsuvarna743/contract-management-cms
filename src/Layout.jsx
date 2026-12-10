import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { useApp } from './store.jsx';
import { useTheme } from './theme.jsx';
import { Icon, IconButton, useClickAway, StatusBadge } from './ui.jsx';
import { daysUntil, fmtDate } from './lib.js';

const initials = (n = '') => n.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('') || '?';
export const Avatar = ({ name, size = 8 }) => (
  <span className={`w-${size} h-${size} rounded-full bg-primary-subtle text-on-primary-subtle border border-border flex items-center justify-center text-label-sm shrink-0`}>{initials(name)}</span>
);

const TITLES = [['/contracts/new', 'New Contract'], ['/edit', 'Edit Contract'], ['/contracts/', 'Contract Details'], ['/contracts', 'All Contracts'],
  ['/counterparties', 'Counterparties'], ['/categories', 'Categories'], ['/renewals', 'Renewals & Expiry'], ['/documents', 'Documents'], ['/settings', 'Settings']];

function Sidebar({ collapsed, setCollapsed, mobileOpen, closeMobile }) {
  const { data, counts, user } = useApp();
  const alerts = counts.expiring + counts.expired;
  const items = [
    ['/', 'dashboard', 'Dashboard', null, true], ['/contracts', 'description', 'All Contracts', counts.total],
    ['/counterparties', 'business', 'Counterparties'], ['/categories', 'category', 'Categories'],
    ['/renewals', 'event_repeat', 'Renewals & Expiry', alerts, false, true], ['/documents', 'folder_open', 'Documents'], ['/settings', 'settings', 'Settings'],
  ];
  const w = collapsed ? 'lg:w-16' : 'lg:w-60';
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={closeMobile} />}
      <aside className={`fixed lg:sticky top-0 z-40 h-screen w-60 ${w} shrink-0 bg-surface-card border-r border-border flex flex-col justify-between transition-all duration-surface-enter ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex flex-col gap-md p-md overflow-y-auto">
          <div className="flex items-center justify-between px-xs">
            <Link to="/" className="flex items-center gap-sm min-w-0">
              <div className="w-7 h-7 rounded bg-primary text-on-primary flex items-center justify-center shrink-0"><Icon name="description" /></div>
              {!collapsed && <span className="text-title-sm text-on-surface">ContractFlow</span>}
            </Link>
            <button type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}
              className={`hidden lg:block p-xs rounded text-text-secondary hover:bg-surface-muted hover:text-on-surface cursor-pointer ${collapsed ? 'absolute right-1 top-[60px]' : ''}`}>
              <Icon name="dock_to_right" />
            </button>
          </div>
          <NavLink to="/settings" onClick={closeMobile} title={data.settings.workspace}
            className="w-full flex items-center justify-between px-sm py-sm bg-surface border border-border rounded hover:bg-surface-muted transition-colors duration-state-change">
            <div className="flex items-center gap-sm min-w-0">
              <span className="w-6 h-6 rounded-sm bg-primary-subtle text-on-primary-subtle flex items-center justify-center text-label-sm shrink-0">{initials(data.settings.workspace)}</span>
              {!collapsed && <span className="text-label-md text-on-surface truncate">{data.settings.workspace}</span>}
            </div>
            {!collapsed && <Icon name="unfold_more" size={16} className="text-text-secondary" />}
          </NavLink>
          <nav aria-label="Main navigation" className="flex flex-col gap-xs">
            {items.map(([to, icon, label, count, end, warn]) => (
              <NavLink key={to} to={to} end={end || to === '/contracts'} onClick={closeMobile} title={label}
                className={({ isActive }) => `flex items-center justify-between px-sm py-sm rounded transition-colors duration-state-change ${isActive ? 'bg-primary-subtle text-on-primary-subtle' : 'text-text-secondary hover:bg-surface-muted hover:text-on-surface'}`}>
                <span className="flex items-center gap-sm"><Icon name={icon} />{!collapsed && <span className="text-label-md">{label}</span>}</span>
                {!collapsed && count > 0 && (warn
                  ? <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-xs rounded-full bg-warning-subtle text-on-warning-subtle text-label-sm tabular-nums">{count}</span>
                  : <span className="text-label-sm text-text-secondary tabular-nums">{count}</span>)}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="p-md border-t border-border">
          <NavLink to="/settings" onClick={closeMobile} className="flex items-center gap-sm p-xs rounded hover:bg-surface-muted">
            <Avatar name={user.name} />
            {!collapsed && <div className="flex flex-col min-w-0"><span className="text-label-md text-on-surface truncate">{user.name}</span><span className="text-body-sm text-text-secondary truncate">{user.title}</span></div>}
          </NavLink>
        </div>
      </aside>
    </>
  );
}

function SearchPalette({ open, onClose }) {
  const { contracts, data } = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState(''); const [idx, setIdx] = useState(0);
  useEffect(() => { if (open) { setQ(''); setIdx(0); } }, [open]);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const cs = contracts.filter((c) => !s || `${c.title} ${c.number} ${c.cp?.name || ''}`.toLowerCase().includes(s)).slice(0, 6)
      .map((c) => ({ key: c.id, icon: 'description', title: c.title, sub: `${c.number} · ${c.cp?.name || 'No counterparty'}`, to: `/contracts/${c.id}` }));
    const ps = s ? data.counterparties.filter((p) => p.name.toLowerCase().includes(s)).slice(0, 3)
      .map((p) => ({ key: p.id, icon: 'business', title: p.name, sub: 'Counterparty', to: `/contracts?cp=${p.id}` })) : [];
    return [...cs, ...ps];
  }, [q, contracts, data.counterparties]);
  if (!open) return null;
  const go = (r) => { onClose(); nav(r.to); };
  const key = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && results[idx]) go(results[idx]);
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-[12vh] px-md" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="animate-surface w-full max-w-xl bg-surface-card border border-border rounded-lg shadow-2xl overflow-hidden" role="dialog" aria-label="Search">
        <div className="flex items-center gap-sm px-md border-b border-border">
          <Icon name="search" className="text-text-secondary" />
          <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }} onKeyDown={key} placeholder="Search contracts, vendors..."
            aria-label="Search contracts" className="flex-1 py-md bg-transparent outline-none text-body-md text-on-surface placeholder:text-text-muted" />
          <kbd className="px-xs py-0.5 border border-border rounded-sm font-mono text-mono-sm text-text-secondary">esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-xs">
          {results.length === 0 && <li className="px-md py-lg text-center text-body-md text-text-secondary">No results for “{q}”</li>}
          {results.map((r, i) => (
            <li key={r.key}>
              <button type="button" onClick={() => go(r)} onMouseEnter={() => setIdx(i)}
                className={`w-full flex items-center gap-sm px-sm py-sm rounded text-left cursor-pointer ${i === idx ? 'bg-primary-subtle' : ''}`}>
                <Icon name={r.icon} className="text-text-secondary" />
                <span className="flex flex-col min-w-0"><span className="text-label-lg text-on-surface truncate">{r.title}</span><span className="text-body-sm text-text-secondary truncate">{r.sub}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Notifications() {
  const { contracts, data, markNotificationsSeen } = useApp();
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useClickAway(ref, () => setOpen(false), open);
  const items = useMemo(() => contracts.filter((c) => c.eff === 'expiring' || c.eff === 'expired')
    .map((c) => ({ id: `${c.id}:${c.eff}:${c.endDate}`, c, d: daysUntil(c.endDate) })).sort((a, b) => a.d - b.d), [contracts]);
  const unseen = items.filter((i) => !data.seenNotifications.includes(i.id));
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-label={`Notifications (${unseen.length} unread)`} onClick={() => setOpen(!open)}
        className="relative p-sm rounded text-text-secondary hover:bg-surface-muted hover:text-on-surface cursor-pointer">
        <Icon name="notifications" size={20} />
        {unseen.length > 0 && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary" />}
      </button>
      {open && (
        <div className="animate-surface absolute right-0 mt-xs w-80 max-w-[90vw] bg-surface-card border border-border rounded-lg shadow-xl z-30">
          <div className="flex items-center justify-between px-md py-sm border-b border-border">
            <span className="text-title-sm text-on-surface">Notifications</span>
            {unseen.length > 0 && <button type="button" onClick={() => markNotificationsSeen(items.map((i) => i.id))} className="text-label-md text-link cursor-pointer">Mark all read</button>}
          </div>
          <ul className="max-h-80 overflow-y-auto divide-y divide-border">
            {items.length === 0 && <li className="p-lg text-center text-body-md text-text-secondary">You're all caught up.</li>}
            {items.map(({ id, c, d }) => (
              <li key={id}>
                <Link to={`/contracts/${c.id}`} onClick={() => setOpen(false)} className="flex items-start gap-sm px-md py-sm hover:bg-surface-muted">
                  <span className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${data.seenNotifications.includes(id) ? 'bg-border-strong' : c.eff === 'expired' ? 'bg-error' : 'bg-warning'}`} />
                  <span className="flex flex-col"><span className="text-label-md text-on-surface">{c.title}</span>
                    <span className="text-body-sm text-text-secondary">{d < 0 ? `Expired ${-d}d ago` : d === 0 ? 'Expires today' : `Expires in ${d}d`} · {fmtDate(c.endDate)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { user, logout } = useApp(); const nav = useNavigate();
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useClickAway(ref, () => setOpen(false), open);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-label="Open profile menu" onClick={() => setOpen(!open)} className="flex items-center gap-xs p-xs rounded hover:bg-surface-muted cursor-pointer">
        <Avatar name={user.name} size={7} /><Icon name="expand_more" size={16} className="text-text-secondary" />
      </button>
      {open && (
        <div className="animate-surface absolute right-0 mt-xs w-60 bg-surface-card border border-border rounded-lg shadow-xl z-30 p-xs">
          <div className="px-sm py-sm border-b border-border mb-xs"><div className="text-label-lg text-on-surface truncate">{user.name}</div><div className="text-body-sm text-text-secondary truncate">{user.email}</div></div>
          <button type="button" onClick={() => { setOpen(false); nav('/settings'); }} className="w-full flex items-center gap-sm px-sm py-sm rounded text-body-md text-on-surface hover:bg-surface-muted cursor-pointer"><Icon name="settings" />Settings</button>
          <button type="button" onClick={logout} className="w-full flex items-center gap-sm px-sm py-sm rounded text-body-md text-on-surface hover:bg-surface-muted cursor-pointer"><Icon name="logout" />Sign out</button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { pathname } = useLocation(); const { toggle, dark } = useTheme();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('cf_collapsed') === '1');
  const [mobile, setMobile] = useState(false); const [search, setSearch] = useState(false);
  useEffect(() => { localStorage.setItem('cf_collapsed', collapsed ? '1' : '0'); }, [collapsed]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true); } };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, []);
  const title = pathname === '/' ? 'Dashboard' : TITLES.find(([p]) => pathname.includes(p))?.[1];
  return (
    <div className="min-h-screen flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} mobileOpen={mobile} closeMobile={() => setMobile(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-surface-card border-b border-border px-md lg:px-lg flex items-center justify-between gap-md sticky top-0 z-20">
          <div className="flex items-center gap-sm">
            <IconButton icon="menu" label="Open menu" onClick={() => setMobile(true)} className="lg:!hidden" />
            <nav aria-label="Breadcrumb" className="flex items-center gap-xs text-text-secondary">
              <span className="text-body-sm hidden sm:inline">ContractFlow</span><Icon name="chevron_right" size={16} className="hidden sm:inline" />
              <span className="text-label-md text-on-surface">{title}</span>
            </nav>
          </div>
          <div className="flex items-center gap-sm md:gap-md">
            <button type="button" onClick={() => setSearch(true)} aria-label="Global search"
              className="relative w-72 hidden md:flex items-center pl-9 pr-12 py-xs bg-surface border border-border rounded text-body-sm text-text-muted hover:border-border-strong cursor-pointer text-left">
              <Icon name="search" size={16} className="text-text-secondary absolute left-3" />Search contracts, vendors...
              <kbd className="absolute right-2 px-xs py-0.5 bg-surface-card border border-border rounded-sm font-mono text-mono-sm text-text-secondary">⌘K</kbd>
            </button>
            <IconButton icon="search" label="Search" onClick={() => setSearch(true)} className="md:!hidden" />
            <IconButton icon={dark ? 'light_mode' : 'dark_mode'} label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle} />
            <Notifications />
            <ProfileMenu />
          </div>
        </header>
        <main className="p-md lg:p-lg flex flex-col gap-lg max-w-[1440px] w-full"><Outlet /></main>
      </div>
      <SearchPalette open={search} onClose={() => setSearch(false)} />
    </div>
  );
}
