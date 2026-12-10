import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../store.jsx';
import { Button, Card, EmptyState, Field, Icon, IconButton, Input, Modal, PageHeader, Select, useFeedback } from '../ui.jsx';
import { fmtBytes, fmtDateTime } from '../lib.js';

const MAX = 25 * 1024 * 1024;
export default function Documents() {
  const { data, contracts, addDocument, deleteDocument, downloadDocument } = useApp(); const { toast, confirm } = useFeedback();
  const [sp, setSp] = useSearchParams(); const [open, setOpen] = useState(sp.get('upload') === '1');
  const [files, setFiles] = useState([]); const [cid, setCid] = useState(''); const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [drag, setDrag] = useState(false);
  const ref = useRef(null);
  useEffect(() => { if (sp.get('upload')) setSp({}, { replace: true }); }, []); // eslint-disable-line
  const cMap = Object.fromEntries(contracts.map((c) => [c.id, c]));
  const rows = data.documents.filter((d) => !q || `${d.name} ${cMap[d.contractId]?.title || ''}`.toLowerCase().includes(q.toLowerCase()));
  const pick = (list) => { const ok = [...list].filter((f) => f.size <= MAX); if (ok.length < list.length) toast('Files over 25 MB were skipped', 'error'); setFiles((x) => [...x, ...ok]); };
  const close = () => { setOpen(false); setFiles([]); setCid(''); };
  const upload = async () => {
    setBusy(true);
    try { for (const f of files) await addDocument(f, cid); toast(`${files.length} file${files.length > 1 ? 's' : ''} uploaded`); close(); } catch { toast('Upload failed — browser storage may be full', 'error'); }
    setBusy(false);
  };
  return (
    <>
      <PageHeader title="Documents" subtitle="Signed PDFs, SOWs and amendments, stored in this browser." actions={<Button icon="upload_file" onClick={() => setOpen(true)}>Upload</Button>} />
      <Card className="overflow-hidden">
        <div className="p-md border-b border-border max-w-sm"><Input aria-label="Search documents" placeholder="Search documents…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {rows.length === 0 ? <EmptyState icon="folder_open" title={q ? 'No matches' : 'No documents yet'} text={q ? '' : 'Upload files and optionally link them to a contract.'} action={!q && <Button icon="upload_file" onClick={() => setOpen(true)}>Upload</Button>} /> : (
          <div className="overflow-x-auto"><table className="w-full text-left border-collapse">
            <thead className="bg-surface border-b border-border"><tr>{['Name', 'Contract', 'Size', 'Uploaded', ''].map((h, i) => <th key={i} className="px-md py-sm text-label-sm text-text-secondary">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">{rows.map((d) => (
              <tr key={d.id} className="hover:bg-surface">
                <td className="px-md py-sm"><div className="flex items-center gap-sm"><Icon name={d.type?.includes('pdf') ? 'picture_as_pdf' : d.type?.startsWith('image') ? 'image' : 'draft'} className="text-text-secondary" /><span className="text-label-lg text-on-surface">{d.name}</span></div></td>
                <td className="px-md py-sm text-body-md">{cMap[d.contractId] ? <Link to={`/contracts/${d.contractId}`} className="text-link hover:underline">{cMap[d.contractId].title}</Link> : <span className="text-text-secondary">—</span>}</td>
                <td className="px-md py-sm text-body-md text-text-secondary whitespace-nowrap">{fmtBytes(d.size)}</td>
                <td className="px-md py-sm text-body-md text-text-secondary whitespace-nowrap">{fmtDateTime(d.uploadedAt)}</td>
                <td className="px-md py-sm text-right whitespace-nowrap"><IconButton icon="download" label={`Download ${d.name}`} onClick={() => downloadDocument(d).catch((e) => toast(e.message, 'error'))} />
                  <IconButton icon="delete" label={`Delete ${d.name}`} onClick={async () => { if (await confirm({ title: 'Delete document?', message: d.name, confirmLabel: 'Delete', danger: true })) { await deleteDocument(d.id); toast('Document deleted'); } }} /></td>
              </tr>))}</tbody></table></div>)}
      </Card>
      <Modal open={open} onClose={close} title="Upload documents" footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={!files.length || busy} onClick={upload}>{busy ? 'Uploading…' : `Upload ${files.length || ''}`}</Button></>}>
        <div className="flex flex-col gap-md">
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files); }}
            onClick={() => ref.current.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && ref.current.click()}
            className={`border-2 border-dashed rounded-lg p-lg flex flex-col items-center gap-xs text-center cursor-pointer ${drag ? 'border-primary bg-primary-subtle' : 'border-border-strong hover:bg-surface-muted'}`}>
            <Icon name="cloud_upload" size={28} className="text-text-secondary" /><span className="text-label-lg text-on-surface">Drop files or click to browse</span><span className="text-body-sm text-text-secondary">Up to 25 MB each</span>
            <input ref={ref} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ''; }} aria-label="Choose files" />
          </div>
          {files.length > 0 && <ul className="flex flex-col gap-xs">{files.map((f, i) => <li key={i} className="flex items-center justify-between gap-sm text-body-sm bg-surface-muted rounded px-sm py-xs"><span className="truncate">{f.name} <span className="text-text-secondary">· {fmtBytes(f.size)}</span></span><button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="cursor-pointer"><Icon name="close" size={16} /></button></li>)}</ul>}
          <Field label="Attach to contract (optional)"><Select value={cid} onChange={(e) => setCid(e.target.value)}><option value="">Not linked</option>{contracts.map((c) => <option key={c.id} value={c.id}>{c.number} — {c.title}</option>)}</Select></Field>
        </div>
      </Modal>
    </>
  );
}
