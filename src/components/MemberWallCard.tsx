import type { CSSProperties } from 'react';
import { FontAwesomeIcon, faGithub, faInstagram, faLinkedinIn } from '../lib/brandIcons';
import { Award, Globe } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import { Cell, SnapBox, type R } from './grid/Grid';
import { useI18n } from '../i18n/context';
import { asRole } from '../lib/roles';
import type { WallMember } from '../lib/members';
import { safeUrl } from '../lib/safeUrl';
import { parseCerts } from '../data/awsCerts';
import CertBadges from './CertBadges';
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

// Card de um membro no mural (foto quadrada, nome, título, bio e redes)
const MemberWallCard = ({ member, index, reveal }: { member: WallMember; index: number; reveal?: number }) => {
  const { t } = useI18n();
  const role = asRole(member.role);
  const avatar = safeUrl(member.avatar_url);
  const certs = parseCerts(member.certifications);
  // Links digitados pelo próprio membro: só http(s) chega ao href
  const links = [
    { href: safeUrl(member.linkedin), label: 'LinkedIn', icon: <FontAwesomeIcon icon={faLinkedinIn} /> },
    { href: safeUrl(member.github), label: 'GitHub', icon: <FontAwesomeIcon icon={faGithub} /> },
    { href: safeUrl(member.instagram), label: 'Instagram', icon: <FontAwesomeIcon icon={faInstagram} /> },
    { href: safeUrl(member.website), label: 'Site', icon: <Globe size={15} /> },
  ].filter((l): l is typeof l & { href: string } => !!l.href);
  const spans = WALL_SPANS.map((cols) => socialSpans(links.length, cols));

  return (
    <Cell {...wallPosition(index)} panel reveal={reveal} className="group">
      <div className="relative aspect-square overflow-hidden">
        {avatar ? (
          <img src={avatar} alt={member.full_name} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        ) : (
          <div aria-hidden="true" className={`absolute inset-0 ${FALLBACK[index % FALLBACK.length]} text-ink flex items-center justify-center display-xl`}>
            {initials(member.full_name)}
          </div>
        )}
        {member.groups ? (
          // Mural do programa: um selo por grupo (leva ao site do grupo)
          <div className="absolute top-2 left-2 right-2 flex flex-wrap gap-1">
            {member.groups.slice(0, 3).map((g) => (
              <RouterLink
                key={g.slug}
                to={`/${g.slug}`}
                title={g.role === 'member' ? g.short_name : `${g.short_name} · ${t.dashboard.roleLabels[asRole(g.role)]}`}
                className="badge bg-ink text-white hover:bg-primary hover:text-ink transition-colors"
              >
                {g.short_name}
              </RouterLink>
            ))}
            {member.groups.length > 3 && <span className="badge bg-ink text-white">+{member.groups.length - 3}</span>}
          </div>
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
