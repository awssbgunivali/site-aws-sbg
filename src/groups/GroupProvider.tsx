import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, Outlet, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { I18nContext, useI18n } from '../i18n/context';
import { GROUP_COLUMNS, type Group } from './types';
import { groupVars, interpolate } from './interpolate';
import { GroupContext } from './context';
import { ACCENTS, asAccent } from './palette';
import PageHero from '../components/PageHero';
import Header from '../components/Header';
import { Cell, Spacer } from '../components/grid/Grid';

const NOT_FOUND = {
  pt: { title: 'Grupo não encontrado', subtitle: 'Esse endereço não corresponde a nenhum grupo.', back: 'Ver todos os grupos' },
  en: { title: 'Group not found', subtitle: 'This address does not match any group.', back: 'See all groups' },
  es: { title: 'Grupo no encontrado', subtitle: 'Esta dirección no corresponde a ningún grupo.', back: 'Ver todos los grupos' },
};

/** Troca os marcadores {group}/{short}/{school} dos textos pelo nome do grupo */
function GroupI18n({ group, children }: { group: Group; children: React.ReactNode }) {
  const parent = useI18n();
  const value = useMemo(() => ({ ...parent, t: interpolate(parent.raw, groupVars(group)) }), [parent, group]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Elemento da rota /:slug: carrega o grupo e entrega às páginas filhas */
/** fixedSlug: grupo do domínio próprio (os endereços não têm o "/<slug>") */
export function GroupLayout({ fixedSlug }: { fixedSlug?: string }) {
  const params = useParams();
  const slug = fixedSlug ?? params.slug ?? '';
  const base = fixedSlug ? '' : `/${slug}`;
  const { lang, setLang, chosen } = useI18n();
  // O resultado guarda de qual endereço veio: ao trocar de grupo, vale "carregando" até chegar o novo
  const [result, setResult] = useState<{ slug: string; group: Group | null } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('groups').select(GROUP_COLUMNS).eq('slug', slug).maybeSingle();
    setResult({ slug, group: error || !data ? null : (data as unknown as Group) });
  }, [slug]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const current = result?.slug === slug ? result : null;
  // Quem não escolheu idioma no menu vê o grupo no idioma padrão dele (configurado pelo líder)
  const defaultLang = current?.group?.default_lang;
  useEffect(() => {
    if (defaultLang && !chosen) setLang(defaultLang, false);
  }, [defaultLang, chosen, setLang]);
  const group = current?.group ?? null;
  const state = !current ? 'loading' : group ? 'ready' : 'missing';
  const value = useMemo(() => (group ? { group, reload: load, base } : null), [group, load, base]);

  // Cor de destaque escolhida pelo líder (da paleta do projeto): troca --color-primary na página toda e
  // volta ao roxo padrão ao sair do grupo
  const accent = group ? asAccent(group.accent) : null;
  useEffect(() => {
    if (!accent) return undefined;
    const root = document.documentElement.style;
    root.setProperty('--color-primary', ACCENTS[accent].hex);
    root.setProperty('--color-primary-strong', ACCENTS[accent].strong);
    return () => {
      root.removeProperty('--color-primary');
      root.removeProperty('--color-primary-strong');
    };
  }, [accent]);

  if (state === 'loading') return <div className="min-h-screen bg-ink grid-lines t-dark" aria-busy="true" />;

  if (state === 'missing' || !value || !group) {
    const t = NOT_FOUND[lang] ?? NOT_FOUND.pt;
    return (
      <div className="min-h-screen bg-ink text-white">
        <Header />
        <PageHero eyebrow="404" title={t.title} subtitle={t.subtitle} accent="bg-magenta" pb={3}>
          <Spacer />
          <Cell c={[1, 2, 3]} s={[8, 6, 5]} rows={1} reveal={0.2}>
            <RouterLink to="/grupos" className="gbtn gbtn-primary w-full">{t.back} <ArrowRight size={18} /></RouterLink>
          </Cell>
        </PageHero>
      </div>
    );
  }

  return (
    <GroupContext.Provider value={value}>
      <GroupI18n group={group}>
        <Outlet />
      </GroupI18n>
    </GroupContext.Provider>
  );
}
