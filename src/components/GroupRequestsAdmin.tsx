import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, Inbox, Loader2, X } from 'lucide-react';
import { Cell } from './grid/Grid';
import { RowText } from './grid/Rows';
import { approveGroupRequest, fetchGroupRequests, rejectGroupRequest, slugify, type GroupRequest } from '../lib/groupRequests';
import { useGroupsText } from '../i18n/groups';

const px = 'px-[calc(var(--cell)*0.3)]';

// Pedidos de novos grupos (só os em análise). Aprovar cria o grupo e torna quem pediu o líder.
const GroupRequestsAdmin = ({ onApproved }: { onApproved: () => void }) => {
  const r = useGroupsText().requests;
  const [rows, setRows] = useState<GroupRequest[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () => fetchGroupRequests({ pendingOnly: true }).then(setRows).catch(() => setRows([]));
  useEffect(() => {
    void Promise.resolve().then(load);
  }, []);

  const approve = async (req: GroupRequest) => {
    const slug = window.prompt(r.slugPrompt.replace('{slug}', slugify(req.short_name)), slugify(req.short_name));
    if (!slug?.trim()) return;
    setBusy(req.id);
    try {
      await approveGroupRequest(req.id, slugify(slug));
      toast.success(r.approved);
      await load();
      onApproved();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const reject = async (req: GroupRequest) => {
    const note = window.prompt(r.rejectPrompt, '');
    if (note === null) return;
    setBusy(req.id);
    try {
      await rejectGroupRequest(req.id, note);
      toast.success(r.rejected);
      await load();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      <div className="flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Inbox size={18} /></span>
        <h3 className="title flex-1">{r.adminTitle}</h3>
        {rows && rows.length > 0 && <span className="w-[var(--cell)] h-full flex items-center justify-center bg-magenta text-ink font-mono text-sm">{rows.length}</span>}
      </div>
      {!rows && <div className="h-[var(--cell)] flex items-center justify-center shadow-[inset_0_1px_0_var(--line)]"><Loader2 className="animate-spin text-primary-strong" /></div>}
      {rows?.length === 0 && <p className={`${px} h-[var(--cell)] flex items-center text-sm text-muted shadow-[inset_0_1px_0_var(--line)]`}>{r.adminEmpty}</p>}
      {rows?.map((req) => (
        <div key={req.id} className="flex flex-col md:flex-row md:items-stretch shadow-[inset_0_1px_0_var(--line)]">
          <RowText>
            <p className="text-sm font-medium">{req.name} <span className="text-muted">· {req.short_name}</span></p>
            <p className="text-xs text-muted">{[req.institution, req.city, req.country].filter(Boolean).join(' · ')} · {req.contact_email}</p>
            {req.message && <p className="text-xs mt-1 whitespace-pre-line">{req.message}</p>}
          </RowText>
          <div className="flex shrink-0 shadow-[inset_0_1px_0_var(--line)] md:shadow-none">
            <button onClick={() => approve(req)} disabled={busy === req.id} className="gbtn gbtn-primary flex-1 md:flex-none md:w-[calc(var(--cell)*3)]">
              {busy === req.id ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {r.approve}
            </button>
            <button onClick={() => reject(req)} disabled={busy === req.id} className="gbtn gbtn-cell flex-1 md:flex-none md:w-[calc(var(--cell)*3)]"><X size={16} /> {r.reject}</button>
          </div>
        </div>
      ))}
    </Cell>
  );
};

export default GroupRequestsAdmin;
