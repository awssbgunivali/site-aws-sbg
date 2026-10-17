import { pt } from '../i18n/pt';
import { en } from '../i18n/en';
import { es } from '../i18n/es';
import type { ProgramContent, ProgramListKey } from './types';

const trio = <T,>(pick: (d: typeof pt) => T[], field: (item: T) => string) =>
  pick(pt).map((_, i) => ({ pt: field(pick(pt)[i]), en: field(pick(en)[i]), es: field(pick(es)[i]) }));

/** Os textos padrão do site (src/i18n) no formato editável do /admin, nos 3 idiomas */
export function defaultProgramList<K extends ProgramListKey>(key: K): NonNullable<ProgramContent[K]> {
  const h = (d: typeof pt) => d.home;
  switch (key) {
    case 'stats': {
      const labels = trio((d) => h(d).stats, (s) => s.label);
      return pt.home.stats.map((s, i) => ({ value: s.value, prefix: s.prefix, suffix: s.suffix, label: labels[i] })) as NonNullable<ProgramContent[K]>;
    }
    case 'pillars':
    case 'offerings': {
      const list = (d: typeof pt) => (key === 'pillars' ? h(d).pillars : h(d).offerings);
      const titles = trio(list, (x) => x.title);
      const descs = trio(list, (x) => x.desc);
      return titles.map((title, i) => ({ title, desc: descs[i] })) as NonNullable<ProgramContent[K]>;
    }
    case 'rewards': {
      const values = trio((d) => h(d).rewards, (x) => x.value);
      const titles = trio((d) => h(d).rewards, (x) => x.title);
      const descs = trio((d) => h(d).rewards, (x) => x.desc);
      return titles.map((title, i) => ({ value: values[i], title, desc: descs[i] })) as NonNullable<ProgramContent[K]>;
    }
    default: {
      const qs = trio((d) => h(d).faq, (x) => x.q);
      const as = trio((d) => h(d).faq, (x) => x.a);
      return qs.map((q, i) => ({ q, a: as[i] })) as NonNullable<ProgramContent[K]>;
    }
  }
}
