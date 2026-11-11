import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { ArrowUpRight, ClipboardList, Globe, Loader2, Lock, RotateCw } from 'lucide-react';
import SbgIcon from '../components/SbgIcon';
import SocialIcon from '../components/SocialIcon';
import CellFlashes from '../components/anim/CellFlashes';
import { Block, Cell, GridSection } from '../components/grid/Grid';
import { useGrid } from '../components/grid/gridContext';
import { useCellSnap } from '../components/grid/useCellSnap';
import { fmt, useI18n } from '../i18n/context';
import { useGroupsText } from '../i18n/groups';
import { useGroup } from '../groups/context';
import { pickText } from '../groups/types';
import { Link } from '../groups/GroupLink';
import { safeUrl } from '../lib/safeUrl';
import { countdown, fetchLinkPage, fetchPublicLinks, groupLinks, linkKind, nextChange, type LinkPage, type PublicLink } from '../lib/links';

const px = 'px-[calc(var(--cell)*0.3)]';
const DAY = 86_400_000;
const LINE = '#2f3742';
const INK = '#161d26';

/** URL segura dentro de url("...") no CSS */
const cssUrl = (u: string) => `url("${u.replace(/["\\\n\r]/g, (c) => encodeURIComponent(c))}")`;

function LinkIcon({ url, className }: { url: string | null; className?: string }) {
  const kind = linkKind(url);
  if (kind === 'form') return <ClipboardList className={className} size={18} />;
  if (kind === 'web') return <Globe className={className} size={18} />;
  return <SocialIcon icon={kind} className={`${className} text-[18px]`} />;
}

// Cada linha ocupa um número inteiro de células: uma descrição longa faz a linha crescer de uma
// célula inteira, e a próxima continua em cima da grade.
function LinkRow({ link, now }: { link: PublicLink; now: number }) {
  const { t } = useI18n();
  const l = useGroupsText().links;
  const [textRef, height] = useCellSnap();
  const href = link.live ? safeUrl(link.url) : undefined;
  const startsIn = link.starts_at ? Date.parse(link.starts_at) - now : 0;
  const endsIn = link.ends_at ? Date.parse(link.ends_at) - now : Infinity;
  const rowStyle = { minHeight: height ?? 'var(--cell)' };

  const icon = (
    <span className={`w-[var(--cell)] shrink-0 flex items-center justify-center ${link.highlight && href ? 'bg-primary text-ink' : 'text-primary shadow-[inset_-1px_0_0_var(--line)]'}`}>
      {href ? <LinkIcon url={link.url} /> : <Lock size={18} />}
    </span>
  );
  const text = (
    <div ref={textRef} className={`flex-1 min-w-0 self-center ${px} py-2`}>
      <p className="font-medium leading-snug">{link.title}</p>
      {link.description && <p className="text-sm text-muted leading-snug mt-0.5 text-pretty">{link.description}</p>}
    </div>
  );

  if (!href) {
    const when = startsIn > DAY
      ? fmt(l.opensAt, { date: new Date(link.starts_at!).toLocaleString(t.locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) })
      : startsIn > 0 ? fmt(l.opensIn, { time: countdown(startsIn) }) : l.soon;
    return (
      <div className="flex items-stretch text-muted" style={rowStyle} aria-disabled="true">
        {icon}
        {text}
        <span className="shrink-0 self-center pr-[calc(var(--cell)*0.3)] label !text-xs tabular-nums text-right">{when}</span>
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={rowStyle}
      className={`group flex items-stretch transition-colors ${link.highlight ? 'hover:bg-primary/10' : 'hover:bg-[var(--bg-hover)]'}`}
    >
      {icon}
      {text}
      {endsIn < DAY && (
        <span className="hidden sm:block shrink-0 self-center label !text-xs text-magenta tabular-nums">{fmt(l.closesIn, { time: countdown(endsIn) })}</span>
      )}
      <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-muted group-hover:text-primary transition-colors">
        <ArrowUpRight size={18} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
      </span>
    </a>
  );
}

/** Nome do grupo: painel de 2 células (ou mais, se o texto quebrar em telas estreitas) */
function Brand({ name, tagline }: { name: string; tagline: string }) {
  const [ref, height] = useCellSnap();
  return (
    <div className="panel flex items-stretch" style={{ minHeight: height ?? 'calc(var(--cell) * 2)' }}>
      <span className="w-[calc(var(--cell)*2)] shrink-0 flex items-center justify-center bg-primary text-ink">
        <SbgIcon className="w-[calc(var(--cell)*1.1)] h-[calc(var(--cell)*1.1)]" />
      </span>
      <div className="flex-1 min-w-0 self-center">
        <div ref={ref} className={`${px} py-2 min-h-[calc(var(--cell)*2)] flex flex-col justify-center`}>
          <h1 className="title text-balance">{name}</h1>
          {tagline && <p className="text-sm text-muted leading-snug mt-1 text-pretty">{tagline}</p>}
        </div>
      </div>
    </div>
  );
}

function VisitSite({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div className={`mt-[var(--cell)] h-[var(--cell)] w-[calc(var(--cell)*5)] xl:w-[calc(var(--cell)*4)] panel ${className}`}>
      <Link to="/" className="cell-btn gap-2 label !text-sm whitespace-nowrap hover:bg-[var(--bg-hover)] hover:text-primary group">
        <SbgIcon className="w-4 h-4 shrink-0 text-primary" /> {label}
        <ArrowUpRight size={15} className="shrink-0 group-hover:translate-x-0.5 transition-transform" />
      </Link>
    </div>
  );
}

/** Espaço em cima (em células inteiras) para centralizar o conteúdo na tela quando ele cabe */
function useCenteredRows(contentRef: RefObject<HTMLDivElement | null>) {
  const { cell } = useGrid();
  const [rows, setRows] = useState({ pt: 2, pb: 2 });

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    // No celular a barra do navegador esconde/mostra ao rolar e muda innerHeight: usar a maior altura
    // (e nunca encolher) evita refazer o espaçamento a cada rolagem, o que fazia a página tremer.
    let tallest = 0;
    const fit = () => {
      tallest = Math.max(tallest, window.innerHeight);
      const screen = Math.floor(tallest / cell);
      const content = Math.round(el.offsetHeight / cell);
      const pt = Math.max(1, Math.floor((screen - content) / 2));
      setRows({ pt, pb: Math.max(1, screen - content - pt) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener('resize', fit);
    return () => { ro.disconnect(); window.removeEventListener('resize', fit); };
  }, [cell, contentRef]);

  return rows;
}

// Agregador de links do grupo (/<grupo>/links, ou /links no domínio do grupo). O que aparece e quando é
// decidido no banco; aqui só buscamos de novo quando algum link abre ou fecha. No computador, nome
// e foto ficam à esquerda e os links à direita, tudo centralizado na altura da tela e sempre em
// células inteiras da grade. Foto de fundo e foto abaixo do nome vêm de link_page (Studio → Links).
const Links = () => {
  const { lang } = useI18n();
  const l = useGroupsText().links;
  const { group } = useGroup();
  const [links, setLinks] = useState<PublicLink[] | null>(null);
  const [page, setPage] = useState<LinkPage | null>(null);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const contentRef = useRef<HTMLDivElement>(null);
  const { pt, pb } = useCenteredRows(contentRef);

  const load = useCallback(() => {
    fetchPublicLinks(group.id)
      .then((data) => { setLinks(data); setError(false); setNow(Date.now()); })
      .catch(() => { setError(true); setLinks((prev) => prev ?? []); });
  }, [group.id]);

  useEffect(() => {
    document.title = fmt(l.docTitle, { group: group.name });
  }, [l.docTitle, group.name]);

  useEffect(() => {
    // Sem aparência configurada (ou falha ao buscar): página só com a grade
    fetchLinkPage(group.id).then(setPage).catch(() => setPage(null));
  }, [group.id]);

  useEffect(() => {
    load();
    const every = window.setInterval(load, 60_000);
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(every); document.removeEventListener('visibilitychange', onVisible); };
  }, [load]);

  // Busca de novo no segundo em que um link abre ou fecha (o banco devolve a URL só nessa hora)
  useEffect(() => {
    const at = links && nextChange(links);
    if (!at) return;
    const id = window.setTimeout(load, Math.min(at - Date.now() + 800, 2 ** 31 - 1));
    return () => window.clearTimeout(id);
  }, [links, load]);

  // Relógio da contagem regressiva: só roda se houver algo para contar
  const ticking = !!links?.some((x) => !x.live || (x.ends_at && Date.parse(x.ends_at) - now < DAY));
  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [ticking]);

  const groups = groupLinks(links ?? []);
  const background = safeUrl(page?.background_url ?? undefined);
  const hero = safeUrl(page?.hero_url ?? undefined);

  // Grade desenhada no fundo da página inteira, por cima da foto (escurecida para o texto ler bem)
  const lines = `linear-gradient(to right, ${LINE} 1px, transparent 1px), linear-gradient(to bottom, ${LINE} 1px, transparent 1px)`;
  const pageStyle: CSSProperties = background
    ? {
        backgroundColor: INK,
        backgroundImage: `${lines}, linear-gradient(rgb(22 29 38 / 0.82), rgb(22 29 38 / 0.82)), ${cssUrl(background)}`,
        backgroundSize: 'var(--cell) var(--cell), var(--cell) var(--cell), cover, cover',
        backgroundPosition: '0 0, 0 0, center, center',
        // 'fixed' treme/dá zoom no celular (iOS ignora, Android redesenha a cada rolagem)
        backgroundAttachment: 'scroll',
      }
    : { backgroundColor: INK, backgroundImage: lines, backgroundSize: 'var(--cell) var(--cell)' };

  return (
    <div className="t-dark min-h-screen text-white" style={pageStyle}>
      <GridSection theme="dark" pt={pt} pb={pb} className="overflow-hidden !bg-transparent ![background-image:none]">
        <CellFlashes />

        <Cell c={[1, 3, 3]} s={[8, 12, 20]}>
          <div ref={contentRef} className="flex flex-col xl:flex-row xl:items-start">
            {/* Esquerda (computador) / topo (celular): nome, foto do grupo e "Visitar o site" */}
            <div className="xl:w-[calc(var(--cell)*9)] shrink-0">
              <Brand name={group.name} tagline={pickText(group.tagline, lang) || l.tagline} />
              {hero && (
                <div className="panel h-[calc(var(--cell)*4)] md:h-[calc(var(--cell)*6)] xl:h-[calc(var(--cell)*5)] overflow-hidden">
                  <img src={hero} alt={fmt(l.heroAlt, { group: group.name })} className="w-full h-full object-cover" />
                </div>
              )}
              <VisitSite label={l.visitSite} className="hidden xl:block" />
            </div>

            {/* Direita (computador) / abaixo (celular): os grupos de links */}
            <div className="xl:w-[calc(var(--cell)*10)] xl:ml-[var(--cell)]">
              {links === null && (
                <div className="h-[calc(var(--cell)*2)] mt-[var(--cell)] xl:mt-0 flex items-center justify-center"><Loader2 className="animate-spin text-primary" aria-label="…" /></div>
              )}

              {error && links?.length === 0 && (
                <div className="panel mt-[var(--cell)] xl:mt-0 flex items-stretch min-h-[var(--cell)]">
                  <p className={`flex-1 self-center ${px} py-2 text-sm text-muted`} role="alert">{l.error}</p>
                  <button type="button" onClick={load} className="cell-btn !w-auto gap-2 px-4 label !text-xs hover:bg-[var(--bg-hover)] shadow-[inset_1px_0_0_var(--line)]">
                    <RotateCw size={14} /> {l.retry}
                  </button>
                </div>
              )}

              {!error && links?.length === 0 && (
                <div className={`panel mt-[var(--cell)] xl:mt-0 min-h-[var(--cell)] flex items-center ${px}`}>
                  <p className="text-sm text-muted">{l.empty}</p>
                </div>
              )}

              {groups.map((g) => (
                <section key={g.label ?? '_'} aria-label={g.label ?? l.others}>
                  <div className={`h-[var(--cell)] flex items-end pb-2 ${px}`}>
                    <span className="eyebrow text-primary">{g.label ?? l.others}</span>
                  </div>
                  <ul className="panel">
                    {g.items.map((link) => <li key={link.id} className="shadow-[inset_0_1px_0_var(--line)] first:shadow-none"><LinkRow link={link} now={now} /></li>)}
                  </ul>
                </section>
              ))}

              <VisitSite label={l.visitSite} className="xl:hidden" />
            </div>
          </div>
        </Cell>

        <Block x={[0, 0, 22]} y={1} w={2} h={2} show={[false, false, true]} className="bg-magenta" />
        <Block x={[0, 0, 22]} y={3} w={1} h={1} show={[false, false, true]} className="bg-magenta" />
        <Block x={[0, 0, 0]} y={1} w={1} h={1} fromBottom show={[false, true, true]} className="bg-primary" />
        <Block x={[0, 1, 1]} y={0} w={1} h={1} fromBottom show={[false, true, true]} className="bg-primary" />
        <Block x={[7, 15, 0]} y={0} w={1} h={1} fromBottom show={[true, true, false]} className="bg-magenta" />
      </GridSection>
    </div>
  );
};

export default Links;
