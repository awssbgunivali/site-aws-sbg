import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, EyeOff, Handshake, ImageOff, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Cell, SnapBox } from './grid/Grid';
import { useI18n } from '../i18n/context';
import { useGroup } from '../groups/context';
import { deleteSponsor, fetchSponsorRows, removeSponsorLogo, saveSponsor, sponsorLogoUrl, swapOrder, uploadSponsorLogo, type SponsorInput, type SponsorRow } from '../lib/sponsors';

const px = 'px-[calc(var(--cell)*0.3)]';

const EMPTY: SponsorInput = {
  group_id: null,
  name: '', logo: '', logo_bg: null, url: '', tier: 'apoio', description: { pt: '', en: '', es: '' },
  sort_order: 0, active: true,
};

// Painel do Dashboard (equipe): cadastra apoiadores e patrocinadores. Aparecem na seção "Apoiadores" do site
// e nos eventos em que forem vinculados.
const SponsorsAdmin = () => {
  const { t } = useI18n();
  const s = t.dashboard.sponsors;
  const { group } = useGroup();
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<SponsorRow[] | null>(null);
  const [editing, setEditing] = useState<{ id?: string; data: SponsorInput } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  // Só os apoiadores do próprio grupo: os do programa (como a AWS) aparecem no site, mas não se editam aqui
  const load = () =>
    fetchSponsorRows(group.id, { all: true })
      .then((list) => setRows(list.filter((r) => r.group_id === group.id)))
      .catch(() => { setRows([]); toast.error(s.loadError); });
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.id]);

  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const open = (row?: SponsorRow) => {
    setFile(null);
    setPreview('');
    if (fileRef.current) fileRef.current.value = '';
    if (row) {
      const { id, ...data } = row;
      setEditing({ id, data: { ...data, url: data.url ?? '', description: { pt: '', en: '', es: '', ...data.description } } });
    } else {
      const last = Math.max(0, ...(rows ?? []).map((r) => r.sort_order));
      setEditing({ data: { ...EMPTY, group_id: group.id, sort_order: last + 10 } });
    }
  };
  const set = (patch: Partial<SponsorInput>) => setEditing((e) => (e ? { ...e, data: { ...e.data, ...patch } } : e));
  const setDesc = (lang: 'pt' | 'en' | 'es', v: string) => set({ description: { ...editing!.data.description, [lang]: v } });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const d = editing.data;
    if (!d.name.trim()) return;
    if (!d.logo && !file) { toast.error(s.needLogo); return; }
    setSaving(true);
    try {
      const logo = file ? await uploadSponsorLogo(group.id, file) : d.logo;
      const desc = d.description ?? {};
      const clean = (v?: string) => (v && v.trim() ? v.trim() : '');
      await saveSponsor({
        ...d,
        name: d.name.trim(),
        logo,
        url: d.url && d.url.trim() ? d.url.trim() : null,
        description: { pt: clean(desc.pt), en: clean(desc.en), es: clean(desc.es) },
      }, editing.id);
      // Logo trocada: apaga a antiga do armazenamento (só as que estão no bucket do grupo)
      if (file && d.logo && d.logo !== logo) await removeSponsorLogo(d.logo);
      toast.success(s.saved);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(s.saveError + (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: SponsorRow) => {
    if (!window.confirm(s.removeConfirm.replace('{name}', row.name))) return;
    setBusy(row.id);
    try {
      await deleteSponsor(row);
      toast.success(s.removed);
      if (editing?.id === row.id) setEditing(null);
      await load();
    } catch (err) {
      toast.error(s.removeError + (err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const move = async (row: SponsorRow, dir: -1 | 1) => {
    const group = (rows ?? []).filter((r) => r.tier === row.tier);
    const other = group[group.findIndex((r) => r.id === row.id) + dir];
    if (!other) return;
    setBusy(row.id);
    try {
      // Mesmo sort_order nos dois (seed ou cadastros antigos) não troca nada: desempata antes
      if (row.sort_order === other.sort_order) await saveSponsor({ ...other, sort_order: other.sort_order - dir }, other.id);
      else await swapOrder(row, other);
      await load();
    } catch (err) {
      toast.error(s.orderError + (err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const d = editing?.data;
  const shownLogo = preview || (d?.logo ? sponsorLogoUrl(d.logo) : '');

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      <div className="flex items-stretch min-h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Handshake size={18} /></span>
        <h3 className={`title flex-1 self-center ${px}`}>{s.title}</h3>
        {!editing && (
          <button type="button" onClick={() => open()} className="gbtn gbtn-primary !w-auto px-4 shrink-0">{s.add} <Plus size={16} /></button>
        )}
      </div>

      {editing && d && (
        <form onSubmit={submit} className="shadow-[inset_0_-1px_0_var(--line)]">
          <SnapBox className={`${px} py-[calc(var(--cell)*0.3)] grid md:grid-cols-3 gap-4`}>
            <div>
              <label className="field-label">{s.name}</label>
              <input value={d.name} onChange={(e) => set({ name: e.target.value })} maxLength={80} required className="field" />
            </div>
            <div>
              <label className="field-label">{s.tier}</label>
              <select value={d.tier} onChange={(e) => set({ tier: e.target.value as SponsorInput['tier'] })} className="field">
                <option value="principal">{s.tierPrincipal}</option>
                <option value="apoio">{s.tierSupport}</option>
              </select>
            </div>
            <div>
              <label className="field-label">{s.url}</label>
              <input type="url" value={d.url ?? ''} onChange={(e) => set({ url: e.target.value })} placeholder="https://" className="field" />
            </div>

            <div className="md:col-span-2">
              <label className="field-label">{s.logo}</label>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="field file:mr-3 file:border-0 file:bg-ink file:text-white file:px-3 file:py-1.5 file:font-mono file:text-xs file:cursor-pointer"
              />
              <p className="text-xs text-muted mt-1">{s.logoHint}</p>
            </div>
            <div>
              <label className="field-label">{s.logoBg}</label>
              <div className="flex items-center gap-2">
                <input type="color" value={d.logo_bg ?? '#ffffff'} onChange={(e) => set({ logo_bg: e.target.value })} className="h-10 w-14 border border-[var(--line)] bg-transparent cursor-pointer" aria-label={s.logoBg} />
                {d.logo_bg && <button type="button" onClick={() => set({ logo_bg: null })} className="label text-muted hover:text-ink underline">{s.logoBgClear}</button>}
              </div>
              <div className="mt-2 h-[calc(var(--cell)*1.2)] flex items-center justify-center border border-[var(--line)]" style={{ backgroundColor: d.logo_bg ?? '#ffffff' }}>
                {shownLogo ? <img src={shownLogo} alt="" className="max-w-[70%] max-h-[70%] object-contain" /> : <ImageOff size={18} className="text-muted" />}
              </div>
            </div>

            {(['pt', 'en', 'es'] as const).map((lang) => (
              <div key={lang}>
                <label className="field-label">{s.description} ({lang.toUpperCase()})</label>
                <textarea value={d.description?.[lang] ?? ''} onChange={(e) => setDesc(lang, e.target.value)} rows={4} maxLength={400} className="field" />
              </div>
            ))}
            <p className="md:col-span-3 text-xs text-muted -mt-2">{s.descriptionHint}</p>

            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={d.active} onChange={(e) => set({ active: e.target.checked })} className="mt-0.5 accent-[var(--primary)]" />
              <span className="text-sm">{s.active}<span className="block text-xs text-muted">{s.activeHint}</span></span>
            </label>
          </SnapBox>
          <div className="flex">
            <button type="button" onClick={() => setEditing(null)} className="gbtn flex-1 md:flex-none md:w-[calc(var(--cell)*4)]">{s.cancel}</button>
            <button type="submit" disabled={saving} className="gbtn gbtn-primary flex-1">
              {saving ? s.saving : editing.id ? s.save : s.add}
              {saving && <Loader2 size={16} className="animate-spin" />}
            </button>
          </div>
        </form>
      )}

      {rows === null ? (
        <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}><Loader2 size={16} className="animate-spin text-muted" /></SnapBox>
      ) : rows.length === 0 ? (
        <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}><p className="text-sm text-muted">{s.empty}</p></SnapBox>
      ) : (
        <ul>
          {rows.map((row) => {
            const group = rows.filter((r) => r.tier === row.tier);
            const at = group.findIndex((r) => r.id === row.id);
            return (
              <li key={row.id} className="flex items-stretch min-h-[calc(var(--cell)*1.5)] shadow-[inset_0_-1px_0_var(--line)]">
                <span className="w-[calc(var(--cell)*2)] shrink-0 flex items-center justify-center p-2 shadow-[inset_-1px_0_0_var(--line)]" style={{ backgroundColor: row.logo_bg ?? '#ffffff' }}>
                  <img src={sponsorLogoUrl(row.logo)} alt="" loading="lazy" className="max-w-full max-h-[calc(var(--cell)*0.9)] object-contain" />
                </span>
                <div className={`flex-1 min-w-0 self-center ${px} py-2`}>
                  <p className="font-semibold truncate">{row.name}</p>
                  <p className="label text-muted flex flex-wrap items-center gap-x-3">
                    <span>{row.tier === 'principal' ? s.tierPrincipal : s.tierSupport}</span>
                    {!row.active && <span className="inline-flex items-center gap-1"><EyeOff size={12} /> {s.hidden}</span>}
                  </p>
                </div>
                <div className="flex items-center shrink-0">
                  <button type="button" onClick={() => move(row, -1)} disabled={at === 0 || busy === row.id} aria-label={s.moveUp} className="w-[var(--cell)] h-full min-h-[var(--cell)] flex items-center justify-center hover:bg-[var(--bg-hover)] disabled:opacity-30"><ArrowUp size={16} /></button>
                  <button type="button" onClick={() => move(row, 1)} disabled={at === group.length - 1 || busy === row.id} aria-label={s.moveDown} className="w-[var(--cell)] h-full min-h-[var(--cell)] flex items-center justify-center hover:bg-[var(--bg-hover)] disabled:opacity-30"><ArrowDown size={16} /></button>
                  <button type="button" onClick={() => open(row)} aria-label={`${s.edit}: ${row.name}`} className="w-[var(--cell)] h-full min-h-[var(--cell)] flex items-center justify-center hover:bg-[var(--bg-hover)]"><Pencil size={16} /></button>
                  <button type="button" onClick={() => remove(row)} disabled={busy === row.id} aria-label={`${s.remove}: ${row.name}`} className="w-[var(--cell)] h-full min-h-[var(--cell)] flex items-center justify-center hover:bg-red-600 hover:text-white">
                    {busy === row.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Cell>
  );
};

export default SponsorsAdmin;
