import type { CSSProperties } from 'react';
import SectionIntro from '../grid/SectionIntro';
import { type PixelIconName } from '../grid/PixelIcon';
import BrandIcon from '../BrandIcon';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import { useI18n } from '../../i18n/context';
import { useProgramContent } from '../../platform/content';
import { quad } from '../grid/layouts';

const px = 'px-[calc(var(--cell)*0.3)]';

// Ícone/cor por posição; os textos vêm do dicionário
const pillarStyle: { icon: PixelIconName; color: string }[] = [
  { icon: 'key', color: '#00E582' },
  { icon: 'people', color: '#FF57E9' },
  { icon: 'wrench', color: '#42B4FF' },
  { icon: 'bolt', color: '#FF9900' },
];

const offeringStyle: { icon: PixelIconName; color: string }[] = [
  { icon: 'terminal', color: '#AD5CFF' },
  { icon: 'clock', color: '#00E582' },
  { icon: 'trophy', color: '#FF9900' },
  { icon: 'wrench', color: '#FF57E9' },
  { icon: 'speaker', color: '#42B4FF' },
  { icon: 'bolt', color: '#AD5CFF' },
];

// Os quatro pilares + o que o Grupo oferece
const PillarsSection = () => {
  const { t } = useI18n();
  const h = t.home;
  const { pillars, offerings } = useProgramContent();

  return (
    <GridSection theme="dark" id="pilares">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={h.pillarsEyebrow} title={h.pillarsTitle} />
      <Spacer />
      {pillars.slice(0, 4).map((p, i) => (
        <Cell
          key={p.title}
          {...quad(i)}
          panel
          reveal={i * 0.08}
          className="accent-hover"
          style={{ '--accent': pillarStyle[i % 4].color } as CSSProperties}
        >
          {/* Ícone e título lado a lado, como em "O que oferecemos": o título não fica colado no quadrado */}
          <div className="flex min-h-[var(--cell)]">
            <div className="w-[var(--cell)] h-[var(--cell)] shrink-0 flex items-center justify-center accent-icon">
              <BrandIcon name={pillarStyle[i % 4].icon} color={pillarStyle[i % 4].color} className="w-[55%] h-[55%]" />
            </div>
            <h3 className="title self-center px-[calc(var(--cell)*0.3)]">{p.title}</h3>
          </div>
          <SnapBox className={`${px} pb-[calc(var(--cell)*0.3)] pt-1`}>
            <p className="text-sm text-muted leading-relaxed">{p.desc}</p>
          </SnapBox>
        </Cell>
      ))}

      <Spacer rows={2} />

      <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={h.offerEyebrow} title={h.offerTitle} subtitle={h.offerSubtitle} />
      <Spacer />
      {offerings.slice(0, 6).map((o, i) => (
        <Cell
          key={o.title}
          c={[1, 2 + (i % 2) * 7, 3 + (i % 3) * 7]}
          s={[8, 7, 6]}
          panel
          reveal={(i % 3) * 0.08}
          className="accent-hover"
          style={{ '--accent': offeringStyle[i % 6].color } as CSSProperties}
        >
          <div className="flex min-h-[var(--cell)]">
            <div className="w-[var(--cell)] h-[var(--cell)] shrink-0 flex items-center justify-center accent-icon">
              <BrandIcon name={offeringStyle[i % 6].icon} color={offeringStyle[i % 6].color} className="w-[55%] h-[55%]" />
            </div>
            <h3 className="title !text-base self-center px-[calc(var(--cell)*0.3)]">{o.title}</h3>
          </div>
          <SnapBox className={`${px} pb-[calc(var(--cell)*0.3)] pt-1`}>
            <p className="text-sm text-muted leading-relaxed">{o.desc}</p>
          </SnapBox>
        </Cell>
      ))}
    </GridSection>
  );
};

export default PillarsSection;
