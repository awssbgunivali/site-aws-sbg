import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Globe2, Loader2, Save } from 'lucide-react';
import { Cell } from './grid/Grid';
import { FormCell, FormGrid, FormNote } from './grid/FormGrid';
import LocalizedField from './LocalizedField';
import ProgramListEditor, { type FieldSpec } from './ProgramListEditor';
import { supabase } from '../lib/supabase';
import { normalizeUrl } from '../lib/groups';
import { usePlatform } from '../platform/context';
import { defaultProgramList } from '../platform/defaults';
import type { ProgramContent, ProgramListKey } from '../platform/types';
import { SOCIAL_KEYS, type LocalizedText, type SocialKey } from '../groups/types';
import { useGroupsText } from '../i18n/groups';

const LIST_SCHEMAS: Record<ProgramListKey, FieldSpec[]> = {
  stats: [{ key: 'value', kind: 'number' }, { key: 'prefix', kind: 'text' }, { key: 'suffix', kind: 'text' }, { key: 'label', kind: 'loc' }],
  pillars: [{ key: 'title', kind: 'loc' }, { key: 'desc', kind: 'locLong' }],
  offerings: [{ key: 'title', kind: 'loc' }, { key: 'desc', kind: 'locLong' }],
  rewards: [{ key: 'value', kind: 'loc' }, { key: 'title', kind: 'loc' }, { key: 'desc', kind: 'locLong' }],
  faq: [{ key: 'q', kind: 'loc' }, { key: 'a', kind: 'locLong' }],
};
const LIST_MAX: Record<ProgramListKey, number> = { stats: 4, pillars: 4, offerings: 6, rewards: 4, faq: 16 };
const LIST_KEYS = Object.keys(LIST_SCHEMAS) as ProgramListKey[];

const loc = (v?: LocalizedText | null): Required<LocalizedText> => ({ pt: v?.pt ?? '', en: v?.en ?? '', es: v?.es ?? '' });
const cleanLoc = (v: Required<LocalizedText>): LocalizedText | null => {
  const out: LocalizedText = {};
  (['pt', 'en', 'es'] as const).forEach((l) => { if (v[l].trim()) out[l] = v[l].trim(); });
  return Object.keys(out).length ? out : null;
};

// Painel do administrador: identidade da plataforma e os textos do programa da página inicial
const PlatformAdmin = () => {
  const p = useGroupsText().platformAdmin;
  const sl = useGroupsText().settings.socials;
  const { settings, reload, region } = usePlatform();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', region: '', contact: '', tagline: loc(null),
    socials: Object.fromEntries(SOCIAL_KEYS.map((k) => [k, ''])) as Record<SocialKey, string>,
    content: {} as ProgramContent,
  });

  useEffect(() => {
    if (!settings) return;
    setForm({
      name: settings.name ?? '',
      // Sem região salva, mostra a do deploy (.env): salvar não apaga sem querer
      region: settings.region ?? region,
      contact: settings.contact_email ?? '',
      tagline: loc(settings.tagline),
      socials: Object.fromEntries(SOCIAL_KEYS.map((k) => [k, settings.socials?.[k] ?? ''])) as Record<SocialKey, string>,
      content: settings.content ?? {},
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const socials = Object.fromEntries(SOCIAL_KEYS.map((k) => [k, normalizeUrl(form.socials[k])]).filter(([, v]) => v));
    // Listas vazias saem do JSON: o site volta aos textos padrão
    const content = Object.fromEntries(Object.entries(form.content).filter(([, v]) => Array.isArray(v) && v.length));
    const { error } = await supabase
      .from('platform_settings')
      .update({
        name: form.name.trim() || null,
        region: form.region.trim(),
        contact_email: form.contact.trim() || null,
        tagline: cleanLoc(form.tagline),
        socials,
        content,
        updated_at: new Date().toISOString(),
      })
      .eq('id', true);
    setSaving(false);
    if (error) {
      toast.error(p.error + error.message);
      return;
    }
    toast.success(p.saved);
    await reload();
  };

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel reveal={0}>
      <div className="flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Globe2 size={18} /></span>
        <h3 className="title flex-1">{p.title}</h3>
      </div>
      <form onSubmit={save}>
        <FormGrid>
          <FormNote>{p.hint}</FormNote>
          <FormCell span="half" label={p.name} htmlFor="pf-name">
            <input id="pf-name" className="field" maxLength={100} placeholder={p.namePh} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </FormCell>
          <FormCell span="quarter" label={p.region} htmlFor="pf-region" hint={p.regionHint}>
            <input id="pf-region" className="field" maxLength={40} value={form.region} onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))} />
          </FormCell>
          <FormCell span="quarter" label={p.contact} htmlFor="pf-contact">
            <input id="pf-contact" type="email" className="field" value={form.contact} onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))} />
          </FormCell>
          <FormCell>
            <LocalizedField label={p.tagline} value={form.tagline} onChange={(v) => setForm((f) => ({ ...f, tagline: v }))} max={300} />
          </FormCell>
          <FormNote><span className="field-label !mb-0">{p.socials}</span></FormNote>
          {SOCIAL_KEYS.map((k) => (
            <FormCell key={k} span="quarter" label={sl[k]} htmlFor={`pf-soc-${k}`}>
              <input id={`pf-soc-${k}`} placeholder="https://…" inputMode="url" className="field" value={form.socials[k]}
                onChange={(e) => setForm((f) => ({ ...f, socials: { ...f.socials, [k]: e.target.value } }))} />
            </FormCell>
          ))}
          <FormNote>
            <span className="field-label !mb-1">{p.contentTitle}</span>
            {p.contentHint}
          </FormNote>
          {LIST_KEYS.map((key) => (
            <div key={key} style={{ gridColumn: '1 / -1' }}>
              <ProgramListEditor
                title={p.lists[key]}
                schema={LIST_SCHEMAS[key]}
                max={LIST_MAX[key]}
                items={(form.content[key] ?? []) as Record<string, unknown>[]}
                defaults={() => defaultProgramList(key) as Record<string, unknown>[]}
                onChange={(items) => setForm((f) => ({ ...f, content: { ...f.content, [key]: items } }))}
              />
            </div>
          ))}
        </FormGrid>
        <button type="submit" disabled={saving} className="gbtn gbtn-primary w-full">
          {saving ? <Loader2 className="animate-spin mx-auto" size={18} /> : <>{p.save} <Save size={16} /></>}
        </button>
      </form>
    </Cell>
  );
};

export default PlatformAdmin;
