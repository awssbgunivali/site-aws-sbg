import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Link2, Loader2, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { Cell } from './grid/Grid';
import { FormCell, FormGrid } from './grid/FormGrid';
import { PanelNote, RowLabel, RowText } from './grid/Rows';
import LocalizedField from './LocalizedField';
import { useI18n } from '../i18n/context';
import { useGroupsText } from '../i18n/groups';
import { pickText, type LocalizedText } from '../groups/types';
import { normalizeUrl } from '../lib/groups';
import { deleteStaffLink, fetchStaffLinks, groupByCategory, saveStaffLink, type StaffLink } from '../lib/staffLinks';

const px = 'px-[calc(var(--cell)*0.3)]';

type Form = { title: Required<LocalizedText>; description: Required<LocalizedText>; url: string; category: string; sort_order: number };
const loc = (v?: LocalizedText | null): Required<LocalizedText> => ({ pt: v?.pt ?? '', en: v?.en ?? '', es: v?.es ?? '' });
const clean = (v: Required<LocalizedText>): LocalizedText | null => {
  const out: LocalizedText = {};
  (['pt', 'en', 'es'] as const).forEach((l) => { if (v[l].trim()) out[l] = v[l].trim(); });
  return Object.keys(out).length ? out : null;
};

// /admin: cadastra os links da equipe (valem para todos os grupos; só líderes e core team veem no painel)
const StaffLinksAdmin = () => {
  const { lang } = useI18n();
  const l = useGroupsText().staffLinks;
  const [links, setLinks] = useState<StaffLink[] | null>(null);
  const [editing, setEditing] = useState<{ id?: string; form: Form } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => fetchStaffLinks().then(setLinks).catch((err) => { setLinks([]); toast.error(l.error + err.message); });
  useEffect(() => {
    void Promise.resolve().then(load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = (link?: StaffLink) =>
    setEditing({
      id: link?.id,
      form: {
        title: loc(link?.title), description: loc(link?.description), url: link?.url ?? '', category: link?.category ?? '',
        sort_order: link?.sort_order ?? ((links?.length ?? 0) + 1) * 10,
      },
    });

  const set = (patch: Partial<Form>) => setEditing((e) => (e ? { ...e, form: { ...e.form, ...patch } } : e));

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!editing) return;
    const f = editing.form;
    const title = clean(f.title);
    const url = normalizeUrl(f.url);
    if (!title?.pt || !url) return;
    setSaving(true);
    try {
      await saveStaffLink({ title, description: clean(f.description), url, category: f.category.trim() || null, sort_order: Number(f.sort_order) || 0 }, editing.id);
      toast.success(l.saved);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(l.error + (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (link: StaffLink) => {
    if (!window.confirm(l.removeConfirm.replace('{title}', pickText(link.title, lang)))) return;
    try {
      await deleteStaffLink(link.id);
      toast.success(l.removed);
      await load();
    } catch (err) {
      toast.error(l.error + (err as Error).message);
    }
  };

  const categories = [...new Set((links ?? []).map((x) => x.category?.trim()).filter(Boolean))] as string[];

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      <div className="flex items-stretch h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Link2 size={18} /></span>
        <h3 className={`title flex-1 self-center ${px}`}>{l.title}</h3>
        <button type="button" onClick={() => open()} className="gbtn gbtn-primary w-[var(--cell)] sm:w-[calc(var(--cell)*3)] !px-0 sm:!px-[calc(var(--cell)*0.35)] !justify-center sm:!justify-between">
          <span className="hidden sm:inline">{l.add}</span> <Plus size={16} />
        </button>
      </div>
      <PanelNote>{l.adminHint}</PanelNote>

      {editing && (
        <form onSubmit={save} className="shadow-[inset_0_1px_0_var(--line)]">
          <FormGrid>
            <FormCell>
              <LocalizedField label={l.fieldTitle} value={editing.form.title} onChange={(v) => set({ title: v })} max={120} />
            </FormCell>
            <FormCell label={l.fieldUrl} htmlFor="sl-url">
              <input id="sl-url" required inputMode="url" className="field" placeholder="https://…" maxLength={500} value={editing.form.url} onChange={(e) => set({ url: e.target.value })} />
            </FormCell>
            <FormCell>
              <LocalizedField label={l.fieldDescription} value={editing.form.description} onChange={(v) => set({ description: v })} rows={2} max={300} />
            </FormCell>
            <FormCell span="threeQuarters" label={l.fieldCategory} htmlFor="sl-cat">
              <input id="sl-cat" list="sl-cats" className="field" placeholder={l.categoryPh} maxLength={60} value={editing.form.category} onChange={(e) => set({ category: e.target.value })} />
              <datalist id="sl-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </FormCell>
            <FormCell span="quarter" label={l.fieldOrder} htmlFor="sl-order">
              <input id="sl-order" type="number" className="field" value={editing.form.sort_order} onChange={(e) => set({ sort_order: Number(e.target.value) })} />
            </FormCell>
          </FormGrid>
          <div className="flex">
            <button type="button" onClick={() => setEditing(null)} className="gbtn gbtn-cell w-[calc(var(--cell)*3)]"><X size={16} /> {l.cancel}</button>
            <button type="submit" disabled={saving} className="gbtn gbtn-primary flex-1">{saving ? <Loader2 size={16} className="animate-spin" /> : <>{l.save} <Save size={16} /></>}</button>
          </div>
        </form>
      )}

      {!links && <div className="h-[var(--cell)] flex items-center justify-center shadow-[inset_0_1px_0_var(--line)]"><Loader2 className="animate-spin text-primary-strong" /></div>}
      {links?.length === 0 && !editing && <p className={`${px} h-[var(--cell)] flex items-center text-sm text-muted shadow-[inset_0_1px_0_var(--line)]`}>{l.empty}</p>}
      {links && groupByCategory(links).map(([category, items]) => (
        <div key={category || '_'}>
          <RowLabel>{category || l.general}</RowLabel>
          {items.map((link) => (
            <div key={link.id} className="flex items-stretch shadow-[inset_0_1px_0_var(--line)]">
              <RowText>
                <p className="text-sm font-medium truncate">{pickText(link.title, lang)}</p>
                <p className="text-[0.7rem] text-muted font-mono truncate">{link.url}</p>
              </RowText>
              <button type="button" onClick={() => open(link)} aria-label={`${l.edit}: ${pickText(link.title, lang)}`} className="w-[var(--cell)] shrink-0 flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] hover:bg-[var(--bg-hover)]"><Pencil size={16} /></button>
              <button type="button" onClick={() => remove(link)} aria-label={l.removeConfirm.replace('{title}', pickText(link.title, lang))} className="w-[var(--cell)] shrink-0 flex items-center justify-center text-red-600 shadow-[inset_1px_0_0_var(--line)] hover:bg-red-600 hover:text-white"><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
      ))}
    </Cell>
  );
};

export default StaffLinksAdmin;
