import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, Mail, Save, Settings2, Trash2, TriangleAlert } from 'lucide-react';
import { FormCell, FormGrid, FormNote } from './grid/FormGrid';
import { RowText } from './grid/Rows';
import { useGroup } from '../groups/context';
import { useGroupsText } from '../i18n/groups';
import { clearEmailSettings, getEmailSettings, saveEmailSettings, type EmailSettings as Settings } from '../lib/announcements';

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
      <div className="flex items-stretch">
        <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Mail size={18} /></span>
        <RowText>
          <p className="title !text-sm sm:!text-base">{e.title}</p>
          <p className={`text-xs flex items-center gap-1.5 ${ready ? 'text-mint-strong' : 'text-magenta-strong'}`}>
            {settings === null ? <Loader2 size={12} className="animate-spin" /> : ready ? <CheckCircle2 size={13} /> : <TriangleAlert size={13} />}
            {settings === null ? '' : ready ? `${e.ready} · ${settings.from_email}` : leader ? e.notReadyLeader : e.notReadyCore}
          </p>
        </RowText>
        {leader && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="gbtn gbtn-cell shrink-0 w-[var(--cell)] sm:w-[calc(var(--cell)*3)] !px-0 sm:!px-[calc(var(--cell)*0.35)] !justify-center sm:!justify-between">
            <span className="hidden sm:inline">{open ? e.close : e.configure}</span> <Settings2 size={16} />
          </button>
        )}
      </div>

      {leader && open && (
        <form onSubmit={save} className="shadow-[inset_0_1px_0_var(--line)]">
          <FormGrid>
            <FormNote>{e.hint}</FormNote>
            <FormCell span="threeQuarters" label={e.host} htmlFor="smtp-host">
              <input id="smtp-host" required className="field font-mono" placeholder="smtp.gmail.com" value={form.host} onChange={(ev) => set({ host: ev.target.value })} autoComplete="off" />
            </FormCell>
            <FormCell span="quarter" label={e.port} htmlFor="smtp-port">
              <select id="smtp-port" className="field" value={form.port} onChange={(ev) => set({ port: Number(ev.target.value) })}>
                {[465, 587, 25, 2525].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </FormCell>
            <FormCell span="half" label={e.user} htmlFor="smtp-user">
              <input id="smtp-user" required className="field" value={form.user} onChange={(ev) => set({ user: ev.target.value })} autoComplete="off" />
            </FormCell>
            <FormCell span="half" label={e.pass} htmlFor="smtp-pass" hint={ready ? e.passKeep : undefined}>
              <input
                id="smtp-pass" type="password" className="field" autoComplete="new-password"
                required={!ready}
                placeholder={ready ? '••••••••' : ''}
                value={form.pass} onChange={(ev) => set({ pass: ev.target.value })}
              />
            </FormCell>
            <FormCell span="half" label={e.fromEmail} htmlFor="smtp-from">
              <input id="smtp-from" required type="email" className="field" value={form.fromEmail} onChange={(ev) => set({ fromEmail: ev.target.value })} autoComplete="off" />
            </FormCell>
            <FormCell span="half" label={e.fromName} htmlFor="smtp-name" hint={e.fromNameHint}>
              <input id="smtp-name" className="field" maxLength={100} placeholder={group.name} value={form.fromName} onChange={(ev) => set({ fromName: ev.target.value })} autoComplete="off" />
            </FormCell>
            <FormNote>
              <span className="field-label !mb-1">{e.tipsTitle}</span>
              <ul className="space-y-1 list-disc pl-4">{e.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
            </FormNote>
          </FormGrid>
          <div className="flex shadow-[inset_0_1px_0_var(--line)]">
            <button type="submit" disabled={saving} className="gbtn gbtn-primary flex-1">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <>{e.save} <Save size={16} /></>}
            </button>
            {ready && (
              <button type="button" onClick={clear} className="gbtn gbtn-cell text-red-600 w-[var(--cell)] sm:w-[calc(var(--cell)*5)] !px-0 sm:!px-[calc(var(--cell)*0.35)] !justify-center sm:!justify-between">
                <span className="hidden sm:inline">{e.clear}</span> <Trash2 size={16} />
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
};

export default EmailSettings;
