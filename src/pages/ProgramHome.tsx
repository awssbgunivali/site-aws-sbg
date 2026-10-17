import { lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

import Header from '../components/Header';
import SbgIcon from '../components/SbgIcon';
import BelowFold from '../components/BelowFold';
import { Block, Cell, GridSection, Spacer } from '../components/grid/Grid';
import Typewriter from '../components/anim/Typewriter';
import CellFlashes from '../components/anim/CellFlashes';
import Marquee from '../components/anim/Marquee';
import { useI18n } from '../i18n/context';
import { usePlatform } from '../platform/context';
import { pickText } from '../groups/types';
import { useGroupsText } from '../i18n/groups';

const AboutSection = lazy(() => import('../components/sections/AboutSection'));
const StatsSection = lazy(() => import('../components/sections/StatsSection'));
const PillarsSection = lazy(() => import('../components/sections/PillarsSection'));
const RewardsSection = lazy(() => import('../components/sections/RewardsSection'));
const StepsSection = lazy(() => import('../components/sections/StepsSection'));
const FaqSection = lazy(() => import('../components/sections/FaqSection'));
const FindGroupSection = lazy(() => import('../components/sections/FindGroupSection'));
const Footer = lazy(() => import('../components/Footer'));

const px = 'px-[calc(var(--cell)*0.3)]';

// Página inicial da plataforma: o que é o programa AWS Student Builder Groups (igual para todos os grupos),
// os benefícios, os eventos do ecossistema AWS e a porta de entrada para cada grupo. O que é de um grupo
// (equipe, eventos, galeria, membros) fica em /<grupo>.
const ProgramHome = () => {
  const { t, lang } = useI18n();
  const p = useGroupsText().program;
  const platform = usePlatform();
  const tagline = pickText(platform.settings?.tagline, lang) || p.hero.tagline;

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />

      {/* HERO */}
      <GridSection theme="dark" pt={1} pb={[3, 2, 2]} className="overflow-hidden">
        <CellFlashes />
        <Spacer rows={[1, 2, 2]} />

        <Cell c={[1, 2, 3]} s={[8, 12, 12]} reveal={0} textPanel>
          <div className={`h-[var(--cell)] flex items-center gap-3 ${px}`}>
            <SbgIcon className="w-5 h-5 text-primary shrink-0" />
            <span className="eyebrow text-muted truncate">{p.hero.eyebrow}</span>
          </div>
        </Cell>

        <Cell c={[1, 2, 3]} s={[8, 12, 13]} textPanel="roomy" innerClassName={px}>
          <h1 className="display-xl">
            <Typewriter text={p.hero.title} speed={32} startDelay={100} />
          </h1>
        </Cell>

        {platform.region && (
          <Cell c={[1, 2, 3]} s={[4, 4, 4]} rows={1} reveal={0.3} className="bg-primary text-ink">
            <div className={`h-full flex items-center ${px} display !text-[calc(var(--cell)*0.5)] truncate`}>{platform.region}</div>
          </Cell>
        )}

        <Cell c={[1, 2, 3]} s={[8, 10, 10]} reveal={0.35} textPanel innerClassName={`${px} py-4`}>
          <p className="text-muted text-base md:text-lg leading-relaxed">{tagline}</p>
        </Cell>

        <Spacer />

        <Cell c={[1, 2, 3]} s={[8, 6, 5]} rows={1} reveal={0.45}>
          <Link to="/grupos" className="gbtn gbtn-primary w-full">{p.hero.cta} <ArrowRight size={18} /></Link>
        </Cell>
        <Cell c={[1, 8, 8]} s={[8, 6, 5]} rows={1} reveal={0.5}>
          <a href="#o-que-e" className="gbtn gbtn-line w-full">{p.hero.ctaMore} <ArrowRight size={18} className="rotate-90" /></a>
        </Cell>

        {/* Escadinha de blocos, como nos criativos do kit */}
        <Block x={[0, 13, 18]} y={[0, 1, 2]} w={[0, 3, 4]} h={[0, 3, 4]} show={[false, true, true]} delay={0.3} className="bg-magenta" />
        <Block x={[0, 12, 17]} y={[0, 4, 6]} w={1} h={1} show={[false, true, true]} delay={0.45} className="bg-magenta" />
        <Block x={[0, 0, 16]} y={[0, 0, 7]} w={1} h={1} show={[false, false, true]} delay={0.6} className="bg-magenta" />
        <Block x={[0, 0, 22]} y={[0, 0, 1]} w={2} h={2} show={[false, false, true]} delay={0.2} className="shimmer" style={{ backgroundImage: 'linear-gradient(135deg, #AD5CFF, #42B4FF 50%, #ffffff)' }} />
        <Block x={[6, 14, 0]} y={[1, 1, 0]} w={[2, 1, 0]} h={[2, 1, 0]} show={[true, true, false]} fromBottom delay={0.3} className="bg-magenta" />
        <Block x={[5, 15, 0]} y={0} w={1} h={1} show={[true, true, false]} fromBottom delay={0.45} className="bg-magenta" />

        <a href="#o-que-e" aria-label={t.home.scrollDown} className="absolute bottom-[calc(var(--cell)*0.3)] left-1/2 -translate-x-1/2 text-muted hover:text-primary animate-bounce hidden md:block">
          <ArrowRight size={20} className="rotate-90" />
        </a>
      </GridSection>

      <Marquee items={t.home.marquee} />
      <BelowFold>
        <AboutSection />
        <StatsSection />
        <PillarsSection />
        <RewardsSection />
        <StepsSection />
        <FaqSection />
        <FindGroupSection />
        <Footer />
      </BelowFold>
    </div>
  );
};

export default ProgramHome;
