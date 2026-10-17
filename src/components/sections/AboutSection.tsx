import { ArrowUpRight } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { Block, Cell, GridSection, Spacer } from '../grid/Grid';
import { useI18n } from '../../i18n/context';
import { useGroupsText } from '../../i18n/groups';
import { SBG_COMMUNITY_URL } from '../../data/site';

// O que é o programa AWS Student Builder Groups (igual para todos os grupos: vive na página inicial da plataforma)
const AboutSection = () => {
  const { t } = useI18n();
  const h = t.home;
  const p = useGroupsText().program;

  return (
    <GridSection theme="light" id="o-que-e" className="overflow-hidden">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 13]} eyebrow={h.whatEyebrow} eyebrowClass="text-primary-strong" title={h.whatTitle} />
      <Spacer />
      <Cell c={[1, 2, 11]} s={[8, 14, 13]} panel reveal={0} innerClassName="p-[calc(var(--cell)*0.5)] space-y-4 text-base md:text-[1.05rem] leading-relaxed">
        <p>{h.whatP1}</p>
        <p className="text-muted">{h.whatP2}</p>
        <p className="text-muted">{p.whatP3}</p>
      </Cell>
      <Cell c={[1, 2, 11]} s={[8, 8, 6]} rows={1} reveal={0.2}>
        <a href={SBG_COMMUNITY_URL} target="_blank" rel="noreferrer" className="gbtn gbtn-ink w-full">
          <span className="truncate">{h.whatCta}</span> <ArrowUpRight size={18} className="shrink-0" />
        </a>
      </Cell>

      <Block x={3} y={5} w={4} h={4} fromBottom show={[false, false, true]} delay={0.1} className="bg-magenta" />
      <Block x={[6, 14, 7]} y={[1, 1, 4]} w={1} h={1} fromBottom delay={0.3} className="bg-magenta" />
    </GridSection>
  );
};

export default AboutSection;
