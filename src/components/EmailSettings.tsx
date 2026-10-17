import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, Mail, Save, Settings2, Trash2, TriangleAlert } from 'lucide-react';
import { SnapBox } from './grid/Grid';
import { useGroup } from '../groups/context';
import { useGroupsText } from '../i18n/groups';
import { clearEmailSettings, getEmailSettings, saveEmailSettings, type EmailSettings as Settings } from '../lib/announcements';

const px = 'px-[calc(var(--cell)*0.3)]';

// Servidor de e-mail (SMTP) do grupo: o líder cadastra, o core team só vê se está pronto.
const EmailSettings = ({ leader, onChange }: { leader: boolean; onChange: (configured: boolean) => void }) => {
  const e = useGroupsText().email;
  const { group } = useGroup();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ host: '', port: 465, user: '', pass: '', fromEmail: '', fromName: '' });

  const load = () =>
    getEmailSettings(group.id)
      .then((s) => {
        setSettings(s);
        onChange(s.configured);
        setForm({ host: s.smtp_host ?? '', port: s.smtp_port || 465, user: s.smtp_user ?? '', pass: '', fromEmail: s.from_email ?? '', fromName: s.from_name ?? '' });
        // Líder sem configuração já vê o formulário aberto
        if (!s.configured && leader) setOpen(true);
      })
      .catch(() => onChange(false));

  useEffect(() => {
    void Promise.resolve().then(load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.id]);

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    try {
      await saveEmailSettings(group.id, form);
      toast.success(e.saved);
      setOpen(false);
      await load();
    } catch (err) {
      toast.error(e.error + (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const clear = async () => {
    if (!window.confirm(e.clearConfirm)) return;
    try {
      await clearEmailSettings(group.id);
      toast.success(e.cleared);
      setOpen(false);
      await load();
    } catch (err) {
      toast.error(e.error + (err as Error).message);
    }
  };

  const ready = settings?.configured === true;

  return (
    <div className="shadow-[inset_0_-1px_0_var(--line)]">
      <div className="flex items-stretch min-h-[var(--cell)]">
        <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Mail size={18} /></span>
        <div className={`flex-1 min-w-0 self-center ${px} py-2`}>
          <p className="title !text-sm sm:!text-base">{e.title}</p>
          <p className={`text-xs flex items-center gap-1.5 ${ready ? 'text-mint-strong' : 'text-magenta-strong'}`}>
            {settings === null ? <Loader2 size={12} className="animate-spin" /> : ready ? <CheckCircle2 size={13} /> : <TriangleAlert size={13} />}
            {settings === null ? '' : ready ? `${e.ready} · ${settings.from_email}` : leader ? e.notReadyLeader : e.notReadyCore}
          </p>
        </div>
        {leader && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="gbtn gbtn-line shrink-0">
            <span className="hidden sm:inline">{open ? e.close : e.configure}</span> <Settings2 size={16} />
          </button>
        )}
      </div>

      {leader && open && (
        <form onSubmit={save} className="shadow-[inset_0_1px_0_var(--line)]">
          <SnapBox className={`${px} py-4 space-y-4`}>
            <p className="text-xs text-muted">{e.hint}</p>
            <div className="grid md:grid-cols-[1fr_8rem] gap-4">
              <div>
                <label htmlFor="smtp-host" className="field-label">{e.host}</label>
                <input id="smtp-host" required className="field font-mono" placeholder="smtp.gmail.com" value={form.host} onChange={(ev) => set({ host: ev.target.value })} autoComplete="off" />
              </div>
              <div>
                <label htmlFor="smtp-port" className="field-label">{e.port}</label>
                <select id="smtp-port" className="field" value={form.port} onChange={(ev) => set({ port: Number(ev.target.value) })}>
                  {[465, 587, 25, 2525].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="smtp-user" className="field-label">{e.user}</label>
                <input id="smtp-user" required className="field" value={form.user} onChange={(ev) => set({ user: ev.target.value })} autoComplete="off" />
              </div>
              <div className="md:col-span-1">
                <label htmlFor="smtp-pass" className="field-label">{e.pass}</label>
                <input
                  id="smtp-pass" type="password" className="field" autoComplete="new-password"
                  required={!ready}
                  placeholder={ready ? '••••••••' : ''}
                  value={form.pass} onChange={(ev) => set({ pass: ev.target.value })}
                />
                {ready && <p className="text-xs text-muted mt-1">{e.passKeep}</p>}
              </div>
              <div>
                <label htmlFor="smtp-from" className="field-label">{e.fromEmail}</label>
                <input id="smtp-from" required type="email" className="field" value={form.fromEmail} onChange={(ev) => set({ fromEmail: ev.target.value })} autoComplete="off" />
              </div>
              <div>
                <label htmlFor="smtp-name" className="field-label">{e.fromName}</label>
                <input id="smtp-name" className="field" maxLength={100} placeholder={group.name} value={form.fromName} onChange={(ev) => set({ fromName: ev.target.value })} autoComplete="off" />
                <p className="text-xs text-muted mt-1">{e.fromNameHint}</p>
              </div>
            </div>
            <div className="border border-[var(--line)] p-3">
              <p className="label !text-xs mb-1.5">{e.tipsTitle}</p>
              <ul className="text-xs text-muted space-y-1 list-disc pl-4">{e.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
            </div>
          </SnapBox>
          <div className="grid md:grid-cols-[1fr_auto] shadow-[inset_0_1px_0_var(--line)]">
            <button type="submit" disabled={saving} className="gbtn gbtn-primary w-full">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <>{e.save} <Save size={16} /></>}
            </button>
            {ready && (
              <button type="button" onClick={clear} className="gbtn gbtn-line text-red-600">
                {e.clear} <Trash2 size={16} />
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
};

export default EmailSettings;
