import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { uid, load, save, sha256, effectiveStatus, addMonthsISO } from './lib.js';
import { emptyData, sampleData } from './seed.js';
import { putFile, getFile, delFile, clearFiles } from './idb.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [users, setUsers] = useState(() => load('cf_users', []));
  const [sessionId, setSessionId] = useState(() => load('cf_session', null));
  const user = users.find((u) => u.id === sessionId) || null;
  const [data, setData] = useState(() => (user ? load('cf_data_' + user.id, emptyData(user.id)) : null));

  useEffect(() => { save('cf_users', users); }, [users]);
  useEffect(() => { save('cf_session', sessionId); }, [sessionId]);
  useEffect(() => { if (user && data && data.uid === user.id) save('cf_data_' + user.id, data); }, [data, user]);

  const update = useCallback((fn) => setData((d) => fn(d)), []);
  const log = (d, entry) => ({ ...d, activity: [{ id: uid(), at: Date.now(), color: 'primary', ...entry }, ...d.activity].slice(0, 300) });

  /* ---------- auth ---------- */
  const signup = async ({ name, email, password, workspace, withSample }) => {
    email = email.trim().toLowerCase();
    if (users.some((u) => u.email === email)) throw new Error('An account with this email already exists.');
    const u = { id: uid(), name: name.trim(), email, title: 'Legal Ops Director', hash: await sha256(password) };
    let d = emptyData(u.id, workspace.trim() || 'My Workspace');
    if (withSample) d = sampleData(d, u.name);
    save('cf_data_' + u.id, d);
    setUsers((x) => [...x, u]); setData(d); setSessionId(u.id);
  };
  const login = async ({ email, password }) => {
    const u = users.find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.hash !== (await sha256(password))) throw new Error('Incorrect email or password.');
    setData(load('cf_data_' + u.id, emptyData(u.id))); setSessionId(u.id);
  };
  const logout = () => { setSessionId(null); setData(null); };
  const updateProfile = (patch) => setUsers((xs) => xs.map((u) => (u.id === user.id ? { ...u, ...patch } : u)));
  const changePassword = async (current, next) => {
    if (user.hash !== (await sha256(current))) throw new Error('Current password is incorrect.');
    updateProfile({ hash: await sha256(next) });
  };
  const deleteAccount = async () => {
    await clearFiles().catch(() => {});
    localStorage.removeItem('cf_data_' + user.id);
    setUsers((xs) => xs.filter((u) => u.id !== user.id)); setSessionId(null); setData(null);
  };

  /* ---------- contracts ---------- */
  const actor = user?.name || 'You';
  const addContract = (c) => {
    const id = uid();
    update((d) => {
      const counter = d.counter + 1;
      const number = `CF-${new Date().getFullYear()}-${String(counter).padStart(3, '0')}`;
      const contract = { ...c, id, number, createdAt: Date.now(), updatedAt: Date.now() };
      return log({ ...d, counter, contracts: [contract, ...d.contracts] }, { type: 'created', actor, verb: 'created', target: c.title, contractId: id });
    });
    return id;
  };
  const updateContract = (id, patch, verb = 'updated') => update((d) => {
    const prev = d.contracts.find((c) => c.id === id); if (!prev) return d;
    return log({ ...d, contracts: d.contracts.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)) },
      { type: 'updated', actor, verb, target: patch.title || prev.title, contractId: id });
  });
  const setContractStatus = (id, status) => {
    const label = { active: 'marked as Active', draft: 'moved to Draft', terminated: 'terminated' }[status];
    updateContract(id, { status }, label);
  };
  const renewContract = (id, months) => update((d) => {
    const c = d.contracts.find((x) => x.id === id); if (!c) return d;
    const base = c.endDate && new Date(c.endDate) > new Date() ? c.endDate : new Date().toISOString().slice(0, 10);
    const endDate = addMonthsISO(base, months);
    return log({ ...d, contracts: d.contracts.map((x) => (x.id === id ? { ...x, endDate, status: 'active', updatedAt: Date.now() } : x)) },
      { type: 'renewed', actor, verb: `renewed (+${months} mo)`, target: c.title, contractId: id, color: 'success' });
  });
  const deleteContracts = async (ids) => {
    const docIds = data.documents.filter((x) => ids.includes(x.contractId)).map((x) => x.id);
    await Promise.all(docIds.map((i) => delFile(i).catch(() => {})));
    update((d) => ({
      ...d, contracts: d.contracts.filter((c) => !ids.includes(c.id)),
      documents: d.documents.filter((x) => !ids.includes(x.contractId)),
      activity: d.activity.filter((a) => !ids.includes(a.contractId)),
    }));
  };

  /* ---------- counterparties & categories ---------- */
  const saveCounterparty = (cp) => { const id = cp.id || uid(); update((d) => ({ ...d, counterparties: d.counterparties.some((x) => x.id === id) ? d.counterparties.map((x) => (x.id === id ? { ...x, ...cp, id } : x)) : [...d.counterparties, { ...cp, id }] })); return id; };
  const deleteCounterparty = (id) => update((d) => ({ ...d, counterparties: d.counterparties.filter((x) => x.id !== id), contracts: d.contracts.map((c) => (c.counterpartyId === id ? { ...c, counterpartyId: '' } : c)) }));
  const saveCategory = (cat) => { const id = cat.id || uid(); update((d) => ({ ...d, categories: d.categories.some((x) => x.id === id) ? d.categories.map((x) => (x.id === id ? { ...x, ...cat, id } : x)) : [...d.categories, { ...cat, id }] })); return id; };
  const deleteCategory = (id) => update((d) => ({ ...d, categories: d.categories.filter((x) => x.id !== id), contracts: d.contracts.map((c) => (c.categoryId === id ? { ...c, categoryId: '' } : c)) }));

  /* ---------- documents ---------- */
  const addDocument = async (file, contractId) => {
    const id = uid();
    await putFile(id, file);
    update((d) => {
      const doc = { id, name: file.name, size: file.size, type: file.type, contractId: contractId || '', uploadedAt: Date.now(), uploadedBy: actor };
      const c = d.contracts.find((x) => x.id === contractId);
      const next = { ...d, documents: [doc, ...d.documents] };
      return c ? log(next, { type: 'uploaded', actor, verb: `uploaded ${file.name} to`, target: c.title, contractId, color: 'primary' }) : next;
    });
  };
  const deleteDocument = async (id) => { await delFile(id).catch(() => {}); update((d) => ({ ...d, documents: d.documents.filter((x) => x.id !== id) })); };
  const downloadDocument = async (doc) => {
    const blob = await getFile(doc.id); if (!blob) throw new Error('File not found in this browser.');
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = doc.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* ---------- settings / data ---------- */
  const updateSettings = (patch) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  const loadSample = () => update((d) => { const s = sampleData(emptyData(d.uid, d.settings.workspace), actor); return { ...s, settings: d.settings, documents: d.documents }; });
  const resetData = async () => { await clearFiles().catch(() => {}); update((d) => emptyData(d.uid, d.settings.workspace)); };
  const importData = (json) => {
    if (!json || !Array.isArray(json.contracts) || !Array.isArray(json.counterparties)) throw new Error('Not a valid ContractFlow export.');
    update((d) => ({ ...emptyData(d.uid), ...json, uid: d.uid, documents: [] }));
  };
  const markNotificationsSeen = (ids) => update((d) => ({ ...d, seenNotifications: [...new Set([...d.seenNotifications, ...ids])] }));

  const derived = useMemo(() => {
    if (!data) return null;
    const win = data.settings.expiryWindow;
    const cpMap = Object.fromEntries(data.counterparties.map((c) => [c.id, c]));
    const catMap = Object.fromEntries(data.categories.map((c) => [c.id, c]));
    const contracts = data.contracts.map((c) => ({ ...c, eff: effectiveStatus(c, win), cp: cpMap[c.counterpartyId], cat: catMap[c.categoryId] }));
    const counts = { total: contracts.length, active: 0, expiring: 0, draft: 0, expired: 0, terminated: 0 };
    contracts.forEach((c) => { counts[c.eff]++; });
    return { contracts, counts, cpMap, catMap };
  }, [data]);

  if (!user || !data) {
    return <Ctx.Provider value={{ user: null, signup, login }}>{children}</Ctx.Provider>;
  }
  return (
    <Ctx.Provider value={{
      user, data, ...derived, signup, login, logout, updateProfile, changePassword, deleteAccount,
      addContract, updateContract, setContractStatus, renewContract, deleteContracts,
      saveCounterparty, deleteCounterparty, saveCategory, deleteCategory,
      addDocument, deleteDocument, downloadDocument, updateSettings, loadSample, resetData, importData, markNotificationsSeen,
    }}>{children}</Ctx.Provider>
  );
}
