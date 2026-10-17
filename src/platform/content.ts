import { useMemo } from 'react';
import { useI18n } from '../i18n/context';
import { pickText } from '../groups/types';
import { usePlatform } from './context';

/**
 * Textos do programa já no idioma da página: os que o administrador salvou no /admin ou, sem eles, os padrões
 * do site (src/i18n). Mesmo formato dos dicionários, então as seções não precisam saber a origem.
 */
export function useProgramContent() {
  const { t, lang } = useI18n();
  const content = usePlatform().settings?.content;
  return useMemo(() => {
    const h = t.home;
    const tx = (v: Parameters<typeof pickText>[0]) => pickText(v, lang);
    return {
      stats: content?.stats?.length
        ? content.stats.map((s) => ({ value: Number(s.value) || 0, prefix: s.prefix ?? '', suffix: s.suffix ?? '', label: tx(s.label) }))
        : h.stats,
      pillars: content?.pillars?.length ? content.pillars.map((p) => ({ title: tx(p.title), desc: tx(p.desc) })) : h.pillars,
      offerings: content?.offerings?.length ? content.offerings.map((p) => ({ title: tx(p.title), desc: tx(p.desc) })) : h.offerings,
      rewards: content?.rewards?.length ? content.rewards.map((r) => ({ value: tx(r.value), title: tx(r.title), desc: tx(r.desc) })) : h.rewards,
      faq: content?.faq?.length ? content.faq.map((f) => ({ q: tx(f.q), a: tx(f.a) })) : h.faq,
    };
  }, [t, lang, content]);
}
