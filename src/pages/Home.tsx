import React, { lazy } from 'react';
import BelowFold from '../components/BelowFold';
import { Link } from '../groups/GroupLink';
import { ArrowRight } from 'lucide-react';

import Header from '../components/Header';
import GroupLogo from '../components/GroupLogo';
import { Block, Cell, GridSection, Spacer } from '../components/grid/Grid';
import Typewriter from '../components/anim/Typewriter';
import CellFlashes from '../components/anim/CellFlashes';
import Marquee from '../components/anim/Marquee';
import { useI18n } from '../i18n/context';
import { useGroup } from '../groups/context';
import { groupTagline } from '../groups/config';
import { useMyProfile } from '../lib/useMyProfile';
import JoinGroupButton from '../components/JoinGroupButton';
import StudentDaySection from '../components/sections/StudentDaySection';
import { useStudentDay } from '../lib/studentDay';
import { CalendarDays } from 'lucide-react';

// Tudo abaixo da dobra sai do bundle inicial e só é montado depois do carregamento (ou na primeira interação): o hero pinta primeiro.
const GroupAboutSection = lazy(() => import('../components/sections/GroupAboutSection'));
const EventsHighlightSection = lazy(() => import('../components/sections/EventsHighlightSection'));
const ExploreSection = lazy(() => import('../components/sections/ExploreSection'));
const SponsorsSection = lazy(() => import('../components/sections/SponsorsSection'));
const CommunitySection = lazy(() => import('../components/sections/CommunitySection'));
const Footer = lazy(() => import('../components/Footer'));

const px = 'px-[calc(var(--cell)*0.3)]';

// Home enxuta: destaque, resumo e atalhos; o conteúdo completo fica nas páginas (Sobre, Eventos, Comece aqui...)
const Home: React.FC = () => {
  const { t, lang } = useI18n();
  const h = t.home;
  const { group } = useGroup();
  const { role, loggedIn, ready } = useMyProfile();
  // Student Community Day do grupo (próximo, já cadastrado no painel): destaque logo abaixo da abertura
  const scd = useStudentDay(group.id);
  const tagline = groupTagline(group, lang) || h.heroTagline;

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />

      {/* HERO */}
      <GridSection theme="dark" pt={1} pb={[3, 2, 2]} className="overflow-hidden">
        <CellFlashes />
        <Spacer rows={[1, 2, 2]} />

        <Cell c={[1, 2, 3]} s={[8, 12, 12]} reveal={0} textPanel>
          <div className={`h-[var(--cell)] flex items-center gap-3 ${px}`}>
            <GroupLogo logoUrl={group.logo_url} className="w-5 h-5 text-primary shrink-0" />
            <span className="eyebrow text-muted truncate">{h.heroEyebrow}</span>
          </div>
        </Cell>

        <Cell c={[1, 2, 3]} s={[8, 12, 13]} textPanel="roomy" innerClassName={px}>
          <h1 className="display-xl">
            <Typewriter text={'AWS Student\nBuilder Group'} speed={32} startDelay={100} />
          </h1>
        </Cell>

        <Cell c={[1, 2, 3]} s={[4, 4, 4]} rows={1} reveal={0.3} className="bg-primary text-ink">
          <div className={`h-full flex items-center ${px} display !text-[calc(var(--cell)*0.5)]`}>{group.short_name}</div>
        </Cell>

        <Cell c={[1, 2, 3]} s={[8, 10, 10]} reveal={0.35} textPanel innerClassName={`${px} py-4`}>
          <p className="text-muted text-base md:text-lg leading-relaxed">{tagline}</p>
        </Cell>

        <Spacer />

        <Cell c={[1, 2, 3]} s={[8, 6, 5]} rows={1} reveal={0.45}>
          <JoinGroupButton groupId={group.id} slug={group.slug} loggedIn={ready ? loggedIn : null} isMember={!!role} className="gbtn gbtn-primary w-full">
            {h.heroJoin} <ArrowRight size={18} />
          </JoinGroupButton>
        </Cell>
        <Cell c={[1, 8, 8]} s={[8, 6, 5]} rows={1} reveal={0.5}>
          <Link to="/eventos" className="gbtn gbtn-line w-full">{h.heroEvents} <ArrowRight size={18} /></Link>
        </Cell>

        {/* Aviso do Student Community Day já no topo, levando ao destaque completo logo abaixo */}
        {scd && (
          <>
            <Spacer />
            <Cell c={[1, 2, 3]} s={[8, 12, 10]} rows={1} reveal={0.55}>
              <a href="#student-community-day" className="gbtn w-full !justify-start gap-3 bg-magenta text-ink hover:brightness-110">
                <CalendarDays size={18} className="shrink-0" />
                <span className="truncate">
                  {h.scdTitle} · {new Intl.DateTimeFormat(t.locale, { day: '2-digit', month: 'short' }).format(scd.when)}
                  {scd.daysLeft > 0 && <span className="opacity-75"> · {h.scdCountdown} {scd.daysLeft} {h.scdDays}</span>}
                </span>
                <ArrowRight size={18} className="shrink-0 ml-auto rotate-90" />
              </a>
            </Cell>
          </>
        )}

        {/* Escadinha de blocos, como nos criativos do kit */}
        <Block x={[0, 13, 18]} y={[0, 1, 2]} w={[0, 3, 4]} h={[0, 3, 4]} show={[false, true, true]} delay={0.3} className="bg-magenta" />
        <Block x={[0, 12, 17]} y={[0, 4, 6]} w={1} h={1} show={[false, true, true]} delay={0.45} className="bg-magenta" />
        <Block x={[0, 0, 16]} y={[0, 0, 7]} w={1} h={1} show={[false, false, true]} delay={0.6} className="bg-magenta" />
        <Block x={[0, 0, 22]} y={[0, 0, 1]} w={2} h={2} show={[false, false, true]} delay={0.2} className="shimmer" style={{ backgroundImage: 'linear-gradient(135deg, #AD5CFF, #42B4FF 50%, #ffffff)' }} />
        <Block x={[6, 14, 0]} y={[1, 1, 0]} w={[2, 1, 0]} h={[2, 1, 0]} show={[true, true, false]} fromBottom delay={0.3} className="bg-magenta" />
        <Block x={[5, 15, 0]} y={0} w={1} h={1} show={[true, true, false]} fromBottom delay={0.45} className="bg-magenta" />

        <a href={scd ? '#student-community-day' : '#o-grupo'} aria-label={h.scrollDown} className="absolute bottom-[calc(var(--cell)*0.3)] left-1/2 -translate-x-1/2 text-muted hover:text-primary animate-bounce hidden md:block">
          <ArrowRight size={20} className="rotate-90" />
        </a>
      </GridSection>

      <Marquee items={h.marquee} />
      <StudentDaySection scd={scd} />
      <BelowFold>
        <GroupAboutSection compact />
        <EventsHighlightSection />
        <ExploreSection />
        <SponsorsSection />
        <CommunitySection />
        <Footer />
      </BelowFold>
    </div>
  );
};

export default Home;
