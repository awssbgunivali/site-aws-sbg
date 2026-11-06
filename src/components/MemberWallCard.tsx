import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { FontAwesomeIcon, faGithub, faInstagram, faLinkedinIn } from '../lib/brandIcons';
import { Award, Globe, Hammer, Users } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import { Cell, SnapBox, type R } from './grid/Grid';
import { useI18n } from '../i18n/context';
import { asRole } from '../lib/roles';
import type { WallMember } from '../lib/members';
import { safeUrl } from '../lib/safeUrl';
import { parseCerts } from '../data/awsCerts';
import CertBadges from './CertBadges';
import { useGroupsText } from '../i18n/groups';
import { socialSpans } from '../lib/socialSpans';

const px = 'px-[calc(var(--cell)*0.3)]';
const FALLBACK = ['bg-primary', 'bg-magenta', 'bg-sky', 'bg-mint', 'bg-orange'];

/** Posição no mural: 5 por linha no desktop, 2 no tablet e no celular */
const WALL_SPANS = [4, 7, 4] as const;
const wallPosition = (i: number): { c: R; s: R } => ({
  c: [1 + (i % 2) * 4, 2 + (i % 2) * 7, 3 + (i % 5) * 4],
  s: [...WALL_SPANS],
});

const initials = (name: string) => name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

/**
 * Mural do programa: os grupos da pessoa numa linha só, sem cobrir a foto. Aparece o primeiro grupo e, se houver
 * mais, um "+N" que abre a lista completa (cada grupo leva ao site dele).
 */
const GroupBadges = ({ name, groups }: { name: string; groups: NonNullable<WallMember['groups']> }) => {
  const { t } = useI18n();
  const label = useGroupsText().members.allGroups.replace('{name}', name);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const roleOf = (role: string) => (role === 'member' ? '' : t.dashboard.roleLabels[asRole(role)]);

  // Fecha ao clicar fora ou com Esc
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const [first, ...rest] = groups;
  return (
    <div ref={ref} className="absolute top-2 left-2 right-2 z-10">
      <div className="flex items-center gap-1 min-w-0">
        <RouterLink
          to={`/${first.slug}`}
          title={roleOf(first.role) ? `${first.short_name} · ${roleOf(first.role)}` : first.short_name}
          className="badge bg-ink text-white hover:bg-primary hover:text-ink transition-colors min-w-0 max-w-[75%] truncate"
        >
          {first.short_name}
        </RouterLink>
        {rest.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={label}
            title={label}
            className={`badge shrink-0 transition-colors ${open ? 'bg-primary text-ink' : 'bg-ink text-white hover:bg-primary hover:text-ink'}`}
          >
            +{rest.length}
          </button>
        )}
      </div>
      {open && (
        <div role="dialog" aria-label={label} className="mt-1 max-h-[calc(var(--cell)*3)] overflow-y-auto bg-ink text-white shadow-2xl t-dark">
          <p className="flex items-center gap-1.5 px-2.5 py-1.5 label !text-[0.65rem] uppercase tracking-widest text-muted shadow-[inset_0_-1px_0_var(--line)]"><Users size={11} /> {label}</p>
          {groups.map((g) => (
            <RouterLink key={g.slug} to={`/${g.slug}`} className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-primary hover:text-ink transition-colors">
              <span className="truncate">{g.short_name}</span>
              {roleOf(g.role) && <span className="shrink-0 text-[0.65rem] opacity-70">{roleOf(g.role)}</span>}
            </RouterLink>
          ))}
        </div>
      )}
    </div>
  );
};

// Card de um membro no mural (foto quadrada, nome, título, bio e redes)
const MemberWallCard = ({ member, index, reveal }: { member: WallMember; index: number; reveal?: number }) => {
  const { t } = useI18n();
  const role = asRole(member.role);
  const [broken, setBroken] = useState<string | null>(null);
  const found = safeUrl(member.avatar_url);
  // Foto que não carrega (arquivo apagado) cai na inicial do nome
  const avatar = found && broken !== found ? found : undefined;
  const certs = parseCerts(member.certifications);
  // Links digitados pelo próprio membro: só http(s) chega ao href
  const links = [
    { href: safeUrl(member.linkedin), label: 'LinkedIn', icon: <FontAwesomeIcon icon={faLinkedinIn} /> },
    { href: safeUrl(member.github), label: 'GitHub', icon: <FontAwesomeIcon icon={faGithub} /> },
    { href: safeUrl(member.instagram), label: 'Instagram', icon: <FontAwesomeIcon icon={faInstagram} /> },
    { href: safeUrl(member.website), label: 'Site', icon: <Globe size={15} /> },
    { href: safeUrl(member.builder_center), label: 'AWS Builder Center', icon: <Hammer size={15} /> },
  ].filter((l): l is typeof l & { href: string } => !!l.href);
  const spans = WALL_SPANS.map((cols) => socialSpans(links.length, cols));

  return (
    <Cell {...wallPosition(index)} panel reveal={reveal} className="group">
      <div className="relative aspect-square overflow-hidden">
        {avatar ? (
          <img src={avatar} alt={member.full_name} loading="lazy" onError={() => setBroken(avatar)} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        ) : (
          <div aria-hidden="true" className={`absolute inset-0 ${FALLBACK[index % FALLBACK.length]} text-ink flex items-center justify-center display-xl`}>
            {initials(member.full_name)}
          </div>
        )}
        {member.groups ? (
          <GroupBadges name={member.full_name} groups={member.groups} />
        ) : role !== 'member' && (
          <span className="absolute top-2 left-2 badge bg-ink text-white">{t.dashboard.roleLabels[role]}</span>
        )}
      </div>
      <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}>
        <h3 className="title !text-sm sm:!text-base leading-snug">{member.full_name}</h3>
        {member.headline && <p className="wall-headline text-xs sm:text-sm mt-1 leading-snug">{member.headline}</p>}
        {/* Sem line-clamp: o card já cresce (SnapBox) até caber o texto inteiro. Justificado, com
            hifenização (usa o lang="pt-br" da página) para não abrir buracos entre as palavras. */}
        {member.bio && <p className="text-xs text-muted mt-2 leading-relaxed text-justify hyphens-auto">{member.bio}</p>}
        {certs.length > 0 && (
          <>
            {/* Rótulo com ícone: deixa claro que as badges são certificações AWS */}
            <p className="label !text-xs text-muted mt-4 mb-2 flex items-center gap-1.5"><Award size={13} className="shrink-0" /> {t.home.certifications}</p>
            <CertBadges certs={certs} size={0.75} name={member.full_name} />
          </>
        )}
      </SnapBox>
      {links.length > 0 && (
        <>
          <div className="h-[var(--cell)]" />
          {/* Uma coluna por célula do card; cada botão ocupa células inteiras e a linha fecha a largura toda */}
          <div className="absolute bottom-0 inset-x-0 grid grid-cols-[repeat(var(--s),minmax(0,1fr))] shadow-[inset_0_1px_0_var(--line)]">
            {links.map((l, i) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                aria-label={`${l.label} · ${member.full_name}`}
                style={{ '--span-sm': spans[0][i], '--span-md': spans[1][i], '--span-lg': spans[2][i] } as CSSProperties}
                className="gspan h-[var(--cell)] flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] hover:bg-primary hover:text-ink transition-colors"
              >
                {l.icon}
              </a>
            ))}
          </div>
        </>
      )}
    </Cell>
  );
};

export default MemberWallCard;
