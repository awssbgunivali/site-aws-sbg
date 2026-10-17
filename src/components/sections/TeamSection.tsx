import { useEffect, useState } from 'react';
import { ArrowUpRight, Award, Globe } from 'lucide-react';
import { FontAwesomeIcon, faGithub, faInstagram, faLinkedinIn } from '../../lib/brandIcons';

import SectionIntro from '../grid/SectionIntro';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import Placeholder from './Placeholder';
import { fmt, useI18n } from '../../i18n/context';
import { asset, pick } from '../../i18n/localized';
import { type TeamMember, type TeamYear } from '../../data/community';
import { useGroup } from '../../groups/context';
import { fetchGroupLeader, fetchHiddenTeamYears, fetchTeamProfiles, fetchTeamRows, rowsToYears, withGroupLeader } from '../../lib/team';
import CertBadges from '../CertBadges';
import { SHOW_PLACEHOLDERS } from '../../data/community';

const px = 'px-[calc(var(--cell)*0.3)]';

/** Quadrados de link (LinkedIn/GitHub) + botão do Builder Center, na base do card */
const hasLinks = (m: TeamMember) => !!(m.linkedin || m.github || m.instagram || m.website || m.builderCenter);

/** Fica preso na base do card, então fica alinhado mesmo com textos de tamanhos diferentes */
const MemberLinks = ({ member }: { member: TeamMember }) => {
  if (!hasLinks(member)) return null;
  const square = 'w-[var(--cell)] h-[var(--cell)] shrink-0 flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] hover:bg-primary hover:text-ink transition-colors';
  return (
    <div className="absolute bottom-0 inset-x-0 flex shadow-[inset_0_1px_0_var(--line)]">
      {member.linkedin && (
        <a href={member.linkedin} target="_blank" rel="noreferrer" aria-label={`LinkedIn · ${member.name}`} className={square}>
          <FontAwesomeIcon icon={faLinkedinIn} />
        </a>
      )}
      {member.github && (
        <a href={member.github} target="_blank" rel="noreferrer" aria-label={`GitHub · ${member.name}`} className={square}>
          <FontAwesomeIcon icon={faGithub} />
        </a>
      )}
      {member.instagram && (
        <a href={member.instagram} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Instagram · ${member.name}`} className={square}>
          <FontAwesomeIcon icon={faInstagram} />
        </a>
      )}
      {member.website && (
        <a href={member.website} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Site · ${member.name}`} className={square}>
          <Globe size={15} />
        </a>
      )}
      {member.builderCenter && (
        <a href={member.builderCenter} target="_blank" rel="noreferrer" className={`${square} !w-auto flex-1 justify-between gap-2 ${px} label !text-xs`}>
          <span className="truncate">Builder Center</span> <ArrowUpRight size={14} className="shrink-0" />
        </a>
      )}
    </div>
  );
};

// Sem foto: iniciais num bloco colorido, alternando a paleta do kit
const FALLBACK_COLORS = ['bg-primary', 'bg-magenta', 'bg-sky', 'bg-mint', 'bg-orange'];

const Photo = ({ member, className = '', index = 0 }: { member: TeamMember; className?: string; index?: number }) =>
  member.photo ? (
    <img src={asset(member.photo)} alt={member.name} loading="lazy" className={`absolute inset-0 w-full h-full object-cover ${className}`} />
  ) : (
    <div aria-hidden="true" className={`absolute inset-0 ${FALLBACK_COLORS[index % FALLBACK_COLORS.length]} text-ink flex items-center justify-center display-xl`}>
      {member.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
    </div>
  );

/** intro=false: a página própria já mostra o título no topo (PageHero) */
const TeamSection = ({ intro = true }: { intro?: boolean }) => {
  const { t, lang } = useI18n();
  const h = t.home;
  const { group } = useGroup();
  // Equipe vem do Supabase (editável pelo líder no Dashboard)
  const [years, setYears] = useState<TeamYear[]>([]);
  useEffect(() => {
    // A Equipe e os perfis vinculados (foto, bio, redes e certificações atuais) chegam juntos
    // Gestão oculta: o banco já esconde do público; a equipe logada também não a vê aqui (só no painel)
    // O líder da gestão atual é o líder do grupo (cargo no grupo), sem cadastro manual
    Promise.all([fetchTeamRows(group.id), fetchTeamProfiles(group.id), fetchHiddenTeamYears(group.id), fetchGroupLeader(group.id)])
      .then(([rows, profiles, hidden, leader]) => {
        const thisYear = new Date().getFullYear();
        const fromDb = rowsToYears(rows.filter((r) => !hidden.has(r.year)), profiles);
        setYears(hidden.has(thisYear) ? fromDb : withGroupLeader(fromDb, leader, group.id, thisYear));
      })
      .catch(() => { /* sem banco: a seção fica vazia */ });
  }, [group.id]);

  // Abre na gestão mais recente; os anos anteriores ficam no seletor
  const [year, setYear] = useState<number | undefined>(undefined);
  const team = years.find((y) => y.year === year) ?? years[0];
  const selectedYear = team?.year;
  const leader = team?.leader ?? null;
  const coreTeam = team?.core ?? [];

  const showLeaderSlot = !leader && SHOW_PLACEHOLDERS;
  const coreSlots = coreTeam.length === 0 && SHOW_PLACEHOLDERS ? 4 : 0;
  if (years.length === 0 && !SHOW_PLACEHOLDERS) return null;

  return (
    <GridSection theme="dark" id="equipe" className="overflow-hidden">
      {intro && (
        <>
          <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={h.teamEyebrow} title={h.teamTitle} subtitle={h.teamSubtitle} />
          <Spacer />
        </>
      )}

      {/* SELETOR DE GESTÃO: uma célula por ano */}
      {years.length > 0 && (
        <>
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} rows={1}>
            <div role="tablist" aria-label={h.teamPickYear} className="absolute inset-0 flex overflow-x-auto">
              {years.map((y, i) => {
                const active = y.year === selectedYear;
                return (
                  <button
                    key={y.year}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setYear(y.year)}
                    className={`shrink-0 min-w-[calc(var(--cell)*4)] h-full flex items-center justify-between gap-3 ${px} label !text-sm transition-colors shadow-[inset_1px_1px_0_var(--line)] ${
                      active ? 'bg-primary text-ink' : 'hover:bg-[var(--bg-hover)] hover:text-primary'
                    }`}
                  >
                    {fmt(h.teamYear, { year: String(y.year) })}
                    {i === 0 && (
                      <span className={`badge !text-[0.6rem] ${active ? 'bg-ink text-white' : 'bg-mint text-ink'}`}>{h.teamCurrent}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </Cell>
          <Spacer />
        </>
      )}

      {/* LÍDER */}
      {leader && (
        <>
          <Cell key={`leader-photo-${selectedYear}`} c={[1, 2, 3]} s={[8, 6, 5]} rows={[8, 6, 5]} reveal={0} className="overflow-hidden">
            <Photo member={leader} />
          </Cell>
          <Cell key={`leader-info-${selectedYear}`} c={[1, 8, 8]} s={[8, 8, 15]} panel reveal={0.12}>
            <div className={`h-[var(--cell)] flex items-center ${px} shadow-[inset_0_-1px_0_var(--line)]`}>
              <span className="badge bg-primary text-ink">{h.leaderBadge}</span>
            </div>
            <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}>
              <h3 className="display mb-1">{leader.name}</h3>
              <p className="text-primary mb-4">{pick(leader.role, lang)}</p>
              {leader.bio && <p className="text-muted leading-relaxed mb-5 max-w-2xl">{pick(leader.bio, lang)}</p>}
              {leader.certBadges && leader.certBadges.length > 0 && (
                <>
                  <p className="field-label"><Award size={13} /> {h.certifications}</p>
                  <CertBadges certs={leader.certBadges} size={1} name={leader.name} />
                </>
              )}
              {!leader.certBadges && leader.certifications && leader.certifications.length > 0 && (
                <>
                  <p className="field-label"><Award size={13} /> {h.certifications}</p>
                  <div className="flex flex-wrap gap-2">
                    {leader.certifications.map((cert) => (
                      <span key={cert} className="badge border border-[var(--line)] text-white">{cert}</span>
                    ))}
                  </div>
                </>
              )}
            </SnapBox>
            {hasLinks(leader) && <div className="h-[var(--cell)]" />}
            <MemberLinks member={leader} />
          </Cell>
        </>
      )}
      {showLeaderSlot && (
        <>
          <Cell c={[1, 2, 3]} s={[8, 6, 5]} rows={[6, 6, 5]}><Placeholder label={h.leaderBadge} /></Cell>
          <Cell c={[1, 8, 8]} s={[8, 8, 15]} rows={[3, 6, 5]}><Placeholder label={`${h.leaderBadge} · info`} /></Cell>
        </>
      )}

      {/* CORE TEAM */}
      {(coreTeam.length > 0 || coreSlots > 0) && (
        <>
          <Spacer rows={[1, 2, 2]} />
          <Cell c={[1, 2, 3]} s={[8, 14, 18]} textPanel="roomy" innerClassName={px}>
            <div className="h-[var(--cell)] flex items-center"><span className="eyebrow text-primary">{h.coreTitle}</span></div>
            <SnapBox><p className="text-muted">{h.coreSubtitle}</p></SnapBox>
          </Cell>
          <Spacer />
        </>
      )}
      {coreTeam.map((m, i) => (
        <Cell key={`${selectedYear}-${m.name}`} c={[1 + (i % 2) * 4, 2 + (i % 2) * 7, 3 + (i % 4) * 5]} s={[4, 7, 5]} panel reveal={(i % 4) * 0.08} className="group">
          <div className="relative aspect-square overflow-hidden">
            <Photo member={m} index={i} className="group-hover:scale-105 transition duration-500" />
          </div>
          <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}>
            <h4 className="title !text-base">{m.name}</h4>
            <p className="text-sm text-primary mt-1">{pick(m.role, lang)}</p>
            {m.certBadges && (
              <>
                <p className="label !text-xs text-muted mt-4 mb-2 flex items-center gap-1.5"><Award size={13} className="shrink-0" /> {h.certifications}</p>
                <CertBadges certs={m.certBadges} size={0.8} name={m.name} />
              </>
            )}
            {!m.certBadges && m.certifications?.map((cert) => (
              <p key={cert} className="label text-muted mt-2 flex items-center gap-1.5"><Award size={12} className="shrink-0" /> {cert}</p>
            ))}
          </SnapBox>
          {hasLinks(m) && <div className="h-[var(--cell)]" />}
          <MemberLinks member={m} />
        </Cell>
      ))}
      {Array.from({ length: coreSlots }, (_, i) => (
        <Cell key={`slot-${i}`} c={[1 + (i % 2) * 4, 2 + (i % 2) * 7, 3 + (i % 4) * 5]} s={[4, 7, 5]} rows={[5, 8, 6]}>
          <Placeholder label={`${h.coreTitle} ${i + 1}`} />
        </Cell>
      ))}
    </GridSection>
  );
};

export default TeamSection;
