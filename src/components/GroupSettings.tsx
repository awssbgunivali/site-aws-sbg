import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Check, Image as ImageIcon, Loader2, Plus, Save, Settings2, Trash2 } from 'lucide-react';
import { Cell, SnapBox } from './grid/Grid';
import { useGroup } from '../groups/context';
import { SOCIAL_KEYS, URL_KEYS, type Group, type LocalizedText, type SocialKey, type UrlKey } from '../groups/types';
import { normalizeUrl, saveGroup, uploadGroupLogo, uploadMascotImage } from '../lib/groups';
import { removePublicFile } from '../lib/storageCleanup';
import { ACCENTS, ACCENT_KEYS, asAccent, type AccentKey } from '../groups/palette';
import { featureOn } from '../groups/config';
import type { FeatureKey } from '../groups/types';
import { LANGS, type Lang } from '../i18n/context';
import { useGroupsText } from '../i18n/groups';
import LocalizedField from './LocalizedField';

const px = 'px-[calc(var(--cell)*0.3)]';

interface Form {
  name: string;
  short_name: string;
  institution: string;
  city: string;
  country: string;
  founded_year: string;
  default_lang: Lang;
  tagline: Required<LocalizedText>;
  about: Required<LocalizedText>;
  socials: Record<SocialKey, string>;
  urls: Record<UrlKey, string>;
  features: Record<FeatureKey, boolean>;
  logoUrl: string;
  accent: AccentKey;
  mascotName: string;
  mascotImage: string;
  mascotDescription: Required<LocalizedText>;
  mascotFacts: Required<LocalizedText>[];
}

const FEATURE_KEYS: FeatureKey[] = ['member_wall', 'member_area', 'symbol', 'timeline', 'sponsors', 'call_for_papers'];

const loc = (v?: LocalizedText | null): Required<LocalizedText> => ({ pt: v?.pt ?? '', en: v?.en ?? '', es: v?.es ?? '' });

const toForm = (g: Group): Form => ({
  name: g.name,
  short_name: g.short_name,
  institution: g.institution ?? '',
  city: g.city ?? '',
  country: g.country ?? '',
  founded_year: g.founded_year ? String(g.founded_year) : '',
  default_lang: g.default_lang,
  tagline: loc(g.tagline),
  about: loc(g.about),
  socials: Object.fromEntries(SOCIAL_KEYS.map((k) => [k, g.socials?.[k] ?? ''])) as Record<SocialKey, string>,
  urls: Object.fromEntries(URL_KEYS.map((k) => [k, g.urls?.[k] ?? ''])) as Record<UrlKey, string>,
  features: Object.fromEntries(FEATURE_KEYS.map((k) => [k, featureOn(g, k)])) as Record<FeatureKey, boolean>,
  logoUrl: g.logo_url ?? '',
  accent: asAccent(g.accent),
  mascotName: g.mascot?.name ?? '',
  mascotImage: g.mascot?.image ?? '',
  mascotDescription: loc(g.mascot?.description),
  mascotFacts: (g.mascot?.facts ?? []).map(loc),
});

/** Só os idiomas preenchidos; tudo vazio vira null */
const cleanLoc = (v: Required<LocalizedText>): LocalizedText | null => {
  const out: LocalizedText = {};
  for (const l of LANGS) if (v[l].trim()) out[l] = v[l].trim();
  return Object.keys(out).length ? out : null;
};

const compact = <T extends string>(map: Record<T, string>) =>
  Object.fromEntries((Object.keys(map) as T[]).map((k) => [k, normalizeUrl(map[k])]).filter(([, v]) => v)) as Partial<Record<T, string>>;

const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <section className="space-y-4">
    <div>
      <h4 className="eyebrow text-primary-strong">{title}</h4>
      {hint && <p className="text-xs text-muted mt-1.5">{hint}</p>}
    </div>
    {children}
  </section>
);

// Painel do líder: tudo que é do grupo em um formulário só, dividido em seções.
const GroupSettings = () => {
  const { group, reload } = useGroup();
  const s = useGroupsText().settings;
  const [form, setForm] = useState<Form>(() => toForm(group));
  const [mascotFile, setMascotFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => setForm(toForm(group)), [group]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const year = form.founded_year.trim() ? Number(form.founded_year) : null;
    if (year !== null && (!Number.isInteger(year) || year < 2000 || year > 2100)) {
      toast.error(s.yearInvalid);
      return;
    }
    setSaving(true);
    try {
      const logo_url = logoFile ? await uploadGroupLogo(group.id, logoFile) : form.logoUrl || null;
      let image = form.mascotImage;
      if (mascotFile) image = await uploadMascotImage(group.id, mascotFile);
      const facts = form.mascotFacts.map(cleanLoc).filter((f): f is LocalizedText => !!f);
      const mascotDescription = cleanLoc(form.mascotDescription);
      const hasMascot = !!(form.mascotName.trim() || image);
      await saveGroup(group.id, {
        name: form.name.trim(),
        short_name: form.short_name.trim(),
        institution: form.institution.trim() || null,
        city: form.city.trim() || null,
        country: form.country.trim() || null,
        founded_year: year,
        default_lang: form.default_lang,
        tagline: cleanLoc(form.tagline),
        about: cleanLoc(form.about),
        socials: compact(form.socials),
        urls: compact(form.urls),
        features: form.features,
        logo_url,
        accent: form.accent,
        mascot: hasMascot ? { name: form.mascotName.trim() || undefined, image: image || undefined, description: mascotDescription ?? undefined, facts } : null,
      });
      // Imagens trocadas ou removidas: apaga as antigas do armazenamento
      if (group.logo_url && group.logo_url !== logo_url) await removePublicFile('team', group.logo_url);
      const oldMascot = group.mascot?.image;
      if (oldMascot && oldMascot !== (hasMascot ? image : '')) await removePublicFile('team', oldMascot);
      setMascotFile(null);
      setLogoFile(null);
      await reload();
      toast.success(s.saved);
    } catch (err) {
      toast.error(s.error + (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const text = (key: 'name' | 'short_name' | 'institution' | 'city' | 'country' | 'founded_year', label: string, opts: { required?: boolean; max?: number; ph?: string; type?: string } = {}) => (
    <div>
      <label htmlFor={`gs-${key}`} className="field-label">{label}</label>
      <input
        id={`gs-${key}`} className="field" required={opts.required} maxLength={opts.max ?? 120} placeholder={opts.ph} type={opts.type ?? 'text'}
        value={form[key]} onChange={(e) => set(key, e.target.value)}
      />
    </div>
  );

  const preview = useMemo(() => (mascotFile ? URL.createObjectURL(mascotFile) : form.mascotImage), [mascotFile, form.mascotImage]);
  const logoPreview = useMemo(() => (logoFile ? URL.createObjectURL(logoFile) : form.logoUrl), [logoFile, form.logoUrl]);
  const setFeature = (key: FeatureKey, on: boolean) => setForm((f) => ({ ...f, features: { ...f.features, [key]: on } }));
  const featureRows: { key: FeatureKey; label: string; hint: string }[] = [
    { key: 'member_wall', label: s.featWall, hint: s.featWallHint },
    { key: 'member_area', label: s.featArea, hint: s.featAreaHint },
    { key: 'symbol', label: s.featSymbol, hint: s.featSymbolHint },
    { key: 'timeline', label: s.featTimeline, hint: s.featTimelineHint },
    { key: 'sponsors', label: s.featSponsors, hint: s.featSponsorsHint },
    { key: 'call_for_papers', label: s.featCfp, hint: s.featCfpHint },
  ];

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel reveal={0}>
      <div className="flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Settings2 size={18} /></span>
        <h3 className="title flex-1">{s.title}</h3>
      </div>

      <form onSubmit={save}>
        <SnapBox className="p-[calc(var(--cell)*0.3)] space-y-8">
          <p className="text-xs text-muted">{s.hint}</p>

          <Section title={s.secIdentity} hint={s.secIdentityHint}>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="md:col-span-2">{text('name', s.fieldName, { required: true, max: 100, ph: 'AWS Student Builder Group Minha Universidade' })}</div>
              {text('short_name', s.fieldShort, { required: true, max: 40, ph: 'Minha Universidade' })}
              {text('institution', s.fieldInstitution, { ph: 'Universidade Exemplo' })}
              {text('city', s.fieldCity, { max: 80 })}
              {text('country', s.fieldCountry, { max: 60 })}
              {text('founded_year', s.fieldFounded, { type: 'number', ph: '2025' })}
              <div>
                <label htmlFor="gs-lang" className="field-label">{s.fieldLang}</label>
                <select id="gs-lang" className="field" value={form.default_lang} onChange={(e) => set('default_lang', e.target.value as Lang)}>
                  <option value="pt">Português</option>
                  <option value="en">English</option>
                  <option value="es">Español</option>
                </select>
              </div>
            </div>
          </Section>

          <Section title={s.secVisual} hint={s.secVisualHint}>
            <div className="grid md:grid-cols-[auto_1fr] gap-6">
              <div>
                <span className="field-label"><ImageIcon size={12} /> {s.logo}</span>
                <div className="w-[calc(var(--cell)*2)] h-[calc(var(--cell)*2)] bg-mist overflow-hidden mb-2 flex items-center justify-center">
                  {logoPreview && <img src={logoPreview} alt="" className="w-full h-full object-contain" />}
                </div>
                <input
                  type="file" accept="image/png,image/jpeg,image/webp" aria-label={s.logo}
                  onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
                  className="text-xs max-w-[calc(var(--cell)*3.5)] file:mr-2 file:border-0 file:bg-ink file:text-white file:px-2 file:py-1 file:font-mono file:text-xs file:cursor-pointer"
                />
                <p className="text-xs text-muted mt-1">{s.logoHint}</p>
                {(form.logoUrl || logoFile) && (
                  <button type="button" onClick={() => { setLogoFile(null); set('logoUrl', ''); }} className="block mt-1 text-xs text-muted hover:text-magenta-strong">{s.logoRemove}</button>
                )}
              </div>
              <div>
                <span className="field-label">{s.accent}</span>
                <div role="radiogroup" aria-label={s.accent} className="flex flex-wrap gap-3">
                  {ACCENT_KEYS.map((k) => {
                    const on = form.accent === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => set('accent', k)}
                        className={`flex items-center gap-2 pr-3 h-[var(--cell)] shadow-[inset_0_0_0_1px_var(--line)] transition-colors ${on ? 'bg-ink text-white' : 'hover:bg-[var(--bg-hover)]'}`}
                      >
                        <span className="w-[var(--cell)] h-full flex items-center justify-center" style={{ background: ACCENTS[k].hex }}>{on && <Check size={18} className="text-ink" />}</span>
                        <span className="label !text-xs">{s.accentNames[k]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Section>

          <Section title={s.secTexts} hint={s.secTextsHint}>
            <LocalizedField label={s.fieldTagline} value={form.tagline} onChange={(v) => set('tagline', v)} max={300} />
            <LocalizedField label={s.fieldAbout} value={form.about} onChange={(v) => set('about', v)} rows={5} max={1500} />
          </Section>

          <Section title={s.secSocials} hint={s.secSocialsHint}>
            <div className="grid md:grid-cols-2 gap-4">
              {SOCIAL_KEYS.map((k) => (
                <div key={k}>
                  <label htmlFor={`gs-soc-${k}`} className="field-label">{s.socials[k]}</label>
                  <input id={`gs-soc-${k}`} inputMode="url" className="field" maxLength={300} placeholder="https://…" value={form.socials[k]} onChange={(e) => set('socials', { ...form.socials, [k]: e.target.value })} />
                </div>
              ))}
            </div>
          </Section>

          <Section title={s.secLinks} hint={s.secLinksHint}>
            <div className="grid md:grid-cols-2 gap-4">
              {URL_KEYS.map((k) => (
                <div key={k}>
                  <label htmlFor={`gs-url-${k}`} className="field-label">{s.urls[k].label}</label>
                  <input id={`gs-url-${k}`} inputMode="url" className="field" maxLength={300} placeholder="https://…" value={form.urls[k]} onChange={(e) => set('urls', { ...form.urls, [k]: e.target.value })} />
                  <p className="text-xs text-muted mt-1">{s.urls[k].hint}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section title={s.secFeatures} hint={s.secFeaturesHint}>
            <div className="grid md:grid-cols-2 gap-3">
              {featureRows.map((f) => (
                <label key={f.key} className="flex items-start gap-3 cursor-pointer p-3 border border-[var(--line)]">
                  <input type="checkbox" checked={form.features[f.key]} onChange={(e) => setFeature(f.key, e.target.checked)} className="mt-0.5 accent-[var(--primary)]" />
                  <span className="text-sm">{f.label}<span className="block text-xs text-muted">{f.hint}</span></span>
                </label>
              ))}
            </div>
          </Section>

          {form.features.symbol && (
          <Section title={s.secMascot} hint={s.secMascotHint}>
            <div className="grid md:grid-cols-[auto_1fr] gap-6">
              <div>
                <span className="field-label"><ImageIcon size={12} /> {s.mascotImage}</span>
                <div className="w-[calc(var(--cell)*3)] h-[calc(var(--cell)*3)] bg-mist overflow-hidden mb-2 flex items-center justify-center">
                  {preview && <img src={preview} alt="" className="w-full h-full object-contain" />}
                </div>
                <input
                  type="file" accept="image/png,image/jpeg,image/webp" aria-label={s.mascotImage}
                  onChange={(e) => setMascotFile(e.target.files?.[0] ?? null)}
                  className="text-xs max-w-[calc(var(--cell)*3.5)] file:mr-2 file:border-0 file:bg-ink file:text-white file:px-2 file:py-1 file:font-mono file:text-xs file:cursor-pointer"
                />
                {(form.mascotImage || mascotFile) && (
                  <button type="button" onClick={() => { setMascotFile(null); set('mascotImage', ''); }} className="block mt-2 text-xs text-muted hover:text-magenta-strong">{s.mascotRemove}</button>
                )}
              </div>
              <div className="space-y-4 min-w-0">
                <div>
                  <label htmlFor="gs-mascot-name" className="field-label">{s.mascotName}</label>
                  <input id="gs-mascot-name" className="field" maxLength={60} value={form.mascotName} onChange={(e) => set('mascotName', e.target.value)} />
                </div>
                <LocalizedField label={s.mascotDescription} value={form.mascotDescription} onChange={(v) => set('mascotDescription', v)} rows={3} max={400} />
                <div>
                  <span className="field-label">{s.mascotFacts}</span>
                  <div className="space-y-3">
                    {form.mascotFacts.map((fact, i) => (
                      <div key={i} className="flex gap-2 items-start">
                        <div className="flex-1 min-w-0">
                          <LocalizedField label={`${s.mascotFact} ${i + 1}`} value={fact} max={300} onChange={(v) => set('mascotFacts', form.mascotFacts.map((f, j) => (j === i ? v : f)))} />
                        </div>
                        <button type="button" onClick={() => set('mascotFacts', form.mascotFacts.filter((_, j) => j !== i))} aria-label={s.mascotFactRemove} className="mt-6 w-[var(--cell)] h-[var(--cell)] shrink-0 flex items-center justify-center text-muted hover:text-magenta-strong shadow-[inset_0_0_0_1px_var(--line)]">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                  {form.mascotFacts.length < 5 && (
                    <button type="button" onClick={() => set('mascotFacts', [...form.mascotFacts, loc()])} className="gbtn gbtn-line mt-3 !justify-center"><Plus size={16} /> {s.mascotFactAdd}</button>
                  )}
                </div>
              </div>
            </div>
          </Section>
          )}
        </SnapBox>
        <button type="submit" disabled={saving} className="gbtn gbtn-primary w-full">
          {saving ? <Loader2 className="animate-spin mx-auto" size={18} /> : <>{s.save} <Save size={16} /></>}
        </button>
      </form>
      <p className={`${px} py-3 text-xs text-muted shadow-[inset_0_1px_0_var(--line)]`}>{s.slugNote.replace('{slug}', group.slug)}</p>
    </Cell>
  );
};

export default GroupSettings;
