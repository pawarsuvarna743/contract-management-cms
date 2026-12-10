import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { Button, Card, Icon, IconButton, Modal, Select, StatusBadge, useFeedback, Field } from '../ui.jsx';
import { daysUntil, fmtBytes, fmtDate, fmtDateTime, fmtMoney } from '../lib.js';

const Row = ({ label, children }) => <div className="flex flex-col gap-xs"><dt className="text-label-sm text-text-secondary">{label}</dt><dd className="text-body-md text-on-surface">{children}</dd></div>;

export default function ContractDetail() {
  const { id } = useParams(); const nav = useNavigate();
  const { contracts, data, setContractStatus, renewContract, deleteContracts, addDocument, deleteDocument, downloadDocument } = useApp();
  const { confirm, toast } = useFeedback();
  const [renew, setRenew] = useState(false); const [months, setMonths] = useState(12); const fileRef = useRef(null);
  const c = contracts.find((x) => x.id === id);
  if (!c) return <Navigate to="/contracts" replace />;
  const docs = data.documents.filter((d) => d.contractId === c.id);
  const acts = data.activity.filter((a) => a.contractId === c.id).slice(0, 8);
  const d = c.endDate ? daysUntil(c.endDate) : null;

  const del = async () => { if (await confirm({ title: 'Delete contract?', message: `“${c.title}” and its documents will be permanently removed.`, confirmLabel: 'Delete', danger: true })) { await deleteContracts([c.id]); toast('Contract deleted'); nav('/contracts'); } };
  const upload = async (e) => {
    const files = [...e.target.files]; e.target.value = '';
    try { for (const f of files) await addDocument(f, c.id); toast(`${files.length} file${files.length > 1 ? 's' : ''} uploaded`); } catch { toast('Upload failed', 'error'); }
  };
  const doRenew = () => { renewContract(c.id, +months); setRenew(false); toast('Contract renewed'); };
  const terminate = async () => { if (await confirm({ title: 'Terminate contract?', message: 'It will be marked Terminated and removed from renewal tracking.', confirmLabel: 'Terminate', danger: true })) { setContractStatus(c.id, 'terminated'); toast('Contract terminated'); } };

  return (
    <>
      <div className="flex flex-col gap-sm">
        <Link to="/contracts" className="inline-flex items-center gap-xs text-label-md text-text-secondary hover:text-on-surface w-fit"><Icon name="arrow_back" size={16} />All contracts</Link>
        <div className="flex flex-wrap items-start justify-between gap-md">
          <div className="flex flex-col gap-xs min-w-0">
            <div className="flex items-center gap-sm flex-wrap"><h1 className="text-headline-lg text-on-surface">{c.title}</h1><StatusBadge status={c.eff} /></div>
            <span className="font-mono text-mono-sm text-text-secondary">{c.number}</span>
          </div>
          <div className="flex items-center gap-sm flex-wrap">
            {c.status === 'draft' && <Button variant="secondary" icon="check_circle" onClick={() => { setContractStatus(c.id, 'active'); toast('Marked as Active'); }}>Mark active</Button>}
            {c.status !== 'draft' && c.status !== 'terminated' && <Button variant="secondary" icon="autorenew" onClick={() => setRenew(true)}>Renew</Button>}
            {c.status === 'terminated' && <Button variant="secondary" icon="restart_alt" onClick={() => { setContractStatus(c.id, 'active'); toast('Contract reinstated'); }}>Reinstate</Button>}
            <Link to={`/contracts/${c.id}/edit`}><Button variant="secondary" icon="edit">Edit</Button></Link>
            {c.status === 'active' && <Button variant="secondary" icon="block" onClick={terminate}>Terminate</Button>}
            <Button variant="dangerOutline" icon="delete" onClick={del}>Delete</Button>
          </div>
        </div>
      </div>

      {(c.eff === 'expiring' || c.eff === 'expired') && (
        <div role="status" className={`flex items-center gap-sm px-md py-sm rounded-lg text-body-md ${c.eff === 'expired' ? 'bg-error-subtle text-on-error-subtle' : 'bg-warning-subtle text-on-warning-subtle'}`}>
          <Icon name={c.eff === 'expired' ? 'error' : 'schedule'} fill />
          {c.eff === 'expired' ? `This contract expired ${-d} day${-d === 1 ? '' : 's'} ago.` : d === 0 ? 'This contract expires today.' : `This contract expires in ${d} day${d === 1 ? '' : 's'}.`}
          <button type="button" onClick={() => setRenew(true)} className="ml-auto underline font-medium cursor-pointer">Renew now</button>
        </div>)}

      <div className="grid lg:grid-cols-3 gap-md items-start">
        <div className="lg:col-span-2 flex flex-col gap-md">
          <Card className="p-lg"><h2 className="text-title-sm text-on-surface mb-md">Overview</h2>
            <dl className="grid sm:grid-cols-3 gap-md">
              <Row label="Counterparty">{c.cp ? <Link to={`/contracts?cp=${c.cp.id}`} className="text-link hover:underline">{c.cp.name}</Link> : '—'}</Row>
              <Row label="Category">{c.cat?.name || '—'}</Row>
              <Row label="Owner">{c.owner || '—'}</Row>
              <Row label="Value"><span className="tabular-nums">{fmtMoney(c.value, data.settings.currency)}</span></Row>
              <Row label="Start date">{fmtDate(c.startDate)}</Row>
              <Row label="End date">{fmtDate(c.endDate)}{d !== null && c.eff !== 'draft' && <span className="text-text-secondary"> · {d < 0 ? `${-d}d ago` : `${d}d left`}</span>}</Row>
              <Row label="Auto-renew">{c.autoRenew ? 'Yes' : 'No'}</Row>
              <Row label="Created">{fmtDate(new Date(c.createdAt).toISOString().slice(0, 10))}</Row>
              <Row label="Last updated">{fmtDateTime(c.updatedAt)}</Row>
            </dl>
            {c.description && <div className="mt-lg pt-md border-t border-border"><h3 className="text-label-sm text-text-secondary mb-xs">Notes</h3><p className="text-body-md text-on-surface whitespace-pre-wrap">{c.description}</p></div>}
          </Card>

          <Card className="overflow-hidden">
            <div className="px-lg py-md border-b border-border flex items-center justify-between"><h2 className="text-title-sm text-on-surface">Documents <span className="text-text-secondary font-normal">({docs.length})</span></h2>
              <Button size="sm" variant="secondary" icon="upload_file" onClick={() => fileRef.current.click()}>Upload</Button>
              <input ref={fileRef} type="file" multiple hidden onChange={upload} aria-label="Upload documents" /></div>
            {docs.length === 0 ? <p className="p-lg text-body-md text-text-secondary text-center">No documents attached. Upload a signed PDF, SOW or amendment.</p> : (
              <ul className="divide-y divide-border">{docs.map((x) => (
                <li key={x.id} className="px-lg py-sm flex items-center gap-sm">
                  <Icon name="description" className="text-text-secondary" />
                  <div className="flex-1 min-w-0"><div className="text-label-lg text-on-surface truncate">{x.name}</div><div className="text-body-sm text-text-secondary">{fmtBytes(x.size)} · {fmtDateTime(x.uploadedAt)}</div></div>
                  <IconButton icon="download" label={`Download ${x.name}`} onClick={() => downloadDocument(x).catch((e) => toast(e.message, 'error'))} />
                  <IconButton icon="delete" label={`Delete ${x.name}`} onClick={async () => { if (await confirm({ title: 'Delete document?', message: x.name, confirmLabel: 'Delete', danger: true })) { await deleteDocument(x.id); toast('Document deleted'); } }} />
                </li>))}</ul>)}
          </Card>
        </div>

        <Card className="p-lg flex flex-col gap-md"><h2 className="text-title-sm text-on-surface">Activity</h2>
          {acts.length === 0 ? <p className="text-body-md text-text-secondary">No activity yet.</p> : (
            <ul className="flex flex-col gap-md">{acts.map((a) => (
              <li key={a.id} className="flex items-start gap-sm"><span className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${{ warning: 'bg-warning', success: 'bg-success' }[a.color] || 'bg-primary'}`} />
                <div className="flex flex-col"><span className="text-body-sm text-on-surface"><strong>{a.actor}</strong> {a.verb}</span><span className="text-label-sm text-text-secondary">{fmtDateTime(a.at)}</span></div></li>))}</ul>)}
        </Card>
      </div>

      <Modal open={renew} onClose={() => setRenew(false)} title="Renew contract" footer={<><Button variant="secondary" onClick={() => setRenew(false)}>Cancel</Button><Button onClick={doRenew}>Renew</Button></>}>
        <div className="flex flex-col gap-md"><p className="text-body-md text-text-secondary">Extend the end date from {fmtDate(c.endDate)} and mark the contract Active.</p>
          <Field label="Renewal term"><Select value={months} onChange={(e) => setMonths(e.target.value)}>{[[3, '3 months'], [6, '6 months'], [12, '1 year'], [24, '2 years'], [36, '3 years']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field></div>
      </Modal>
    </>
  );
}
