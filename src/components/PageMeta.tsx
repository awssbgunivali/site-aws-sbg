import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useI18n } from '../i18n/context';
import { useGroupOptional } from '../groups/context';
import { usePlatform } from '../platform/context';
import { useGroupsText } from '../i18n/groups';

const PAGES = { sobre: 'about', equipe: 'team', eventos: 'events', galeria: 'gallery', membros: 'members' } as const;

/** Título e descrição de cada página (aba do navegador, histórico, resultado de busca), no idioma escolhido */
const PageMeta = () => {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const platform = usePlatform();
  const group = useGroupOptional();
  const gt = useGroupsText();
  useEffect(() => {
    const site = group ? group.name : platform.fullName;
    if (!group) {
      const nav = gt.program.nav;
      const title = { '/grupos': nav.groups, '/eventos': nav.events, '/galeria': nav.gallery, '/membros': nav.members }[pathname.replace(/\/$/, '')];
      document.title = title ? `${title} · ${site}` : site;
      return;
    }
    // /<grupo>/<pagina>
    const page = group ? PAGES[pathname.replace(/\/$/, '').split('/')[2] as keyof typeof PAGES] : undefined;
    const info = page ? t.home.explore[page] : null;
    document.title = info ? `${info.title} · ${site}` : site;
    if (info) document.querySelector('meta[name="description"]')?.setAttribute('content', info.desc);
  }, [pathname, t, group, gt, platform.fullName]);
  return null;
};

export default PageMeta;
