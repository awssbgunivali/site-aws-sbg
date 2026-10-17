import type { ReactNode } from 'react';
import { Cell, SnapBox, type R } from './Grid';

interface SectionIntroProps {
  c: R;
  s: R;
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Classe da cor do rótulo (padrão: roxo) */
  eyebrowClass?: string;
  as?: 'h1' | 'h2';
  xl?: boolean;
}

// Painel só do tamanho do texto (a grade some atrás dele). Rótulo numa linha da grade, título com line-height = 1 célula e subtítulo arredondado
const SectionIntro = ({ c, s, eyebrow, title, subtitle, eyebrowClass = 'text-primary', as: Tag = 'h2', xl }: SectionIntroProps) => (
  <Cell c={c} s={s} textPanel="roomy" innerClassName="px-[calc(var(--cell)*0.3)]">
    {eyebrow && (
      <div className="h-[var(--cell)] flex items-center">
        <span className={`eyebrow ${eyebrowClass}`}>{eyebrow}</span>
      </div>
    )}
    <SnapBox>
      <Tag className={xl ? 'display-xl' : 'display'}>{title}</Tag>
    </SnapBox>
    {subtitle && (
      <SnapBox className="pt-3">
        <p className="text-muted text-base md:text-lg leading-relaxed max-w-2xl">{subtitle}</p>
      </SnapBox>
    )}
  </Cell>
);

export default SectionIntro;
