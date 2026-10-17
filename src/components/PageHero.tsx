import type { ReactNode } from 'react';
import SectionIntro from './grid/SectionIntro';
import { Block, GridSection, Spacer, type R } from './grid/Grid';
import CellFlashes from './anim/CellFlashes';

interface PageHeroProps {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Cor dos blocos decorativos (classe de fundo) */
  accent?: string;
  pb?: R;
  /** Células extras abaixo do título (botões, filtros) */
  children?: ReactNode;
}

// Abertura padrão das páginas internas: título grande no fundo escuro e a "escadinha" de blocos
const PageHero = ({ eyebrow, title, subtitle, accent = 'bg-primary', pb = 2, children }: PageHeroProps) => (
  <GridSection theme="dark" pt={1} pb={pb} className="overflow-hidden">
    <CellFlashes />
    <Spacer rows={[1, 2, 2]} />
    <SectionIntro as="h1" xl c={[1, 2, 3]} s={[8, 12, 14]} eyebrow={eyebrow} title={title} subtitle={subtitle} />
    {children}
    <Block x={[0, 14, 20]} y={[0, 1, 1]} w={2} h={2} show={[false, true, true]} delay={0.1} className={accent} />
    <Block x={[0, 13, 19]} y={3} w={1} h={1} show={[false, true, true]} delay={0.25} className={accent} />
    <Block x={[7, 0, 0]} y={0} w={1} h={1} fromBottom show={[true, false, false]} delay={0.25} className={accent} />
  </GridSection>
);

export default PageHero;
