import type { CSSProperties } from 'react';
import { Link } from '../../groups/GroupLink';
import { ArrowRight } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { type PixelIconName } from '../grid/PixelIcon';
import BrandIcon from '../BrandIcon';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import { useI18n } from '../../i18n/context';
import { useGroupOptional } from '../../groups/context';
import { featureOn } from '../../groups/config';

const px = 'px-[calc(var(--cell)*0.3)]';

type ExploreKey = 'about' | 'team' | 'events' | 'gallery' | 'members';

const pages: { key: ExploreKey; to: string; icon: PixelIconName; color: string }[] = [
  { key: 'about', to: '/sobre', icon: 'key', color: '#AD5CFF' },
  { key: 'team', to: '/equipe', icon: 'people', color: '#FF57E9' },
  { key: 'events', to: '/eventos', icon: 'speaker', color: '#42B4FF' },
  { key: 'gallery', to: '/galeria', icon: 'image', color: '#FF9900' },
  { key: 'members', to: '/membros', icon: 'terminal', color: '#00E582' },
];

// Atalhos da Home para as outras páginas do site
const ExploreSection = () => {
  const { t } = useI18n();
  const h = t.home;
  const group = useGroupOptional();
  const items = pages.filter((p) => p.key !== 'members' || !group || featureOn(group, 'member_wall'));

  return (
    <GridSection theme="dark" id="explore">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={h.exploreEyebrow} title={h.exploreTitle} />
      <Spacer />
      {items.map((p, i) => {
        const text = h.explore[p.key];
        return (
          <Cell
            key={p.key}
            c={[1, 2 + (i % 2) * 7, 3 + (i % 3) * 7]}
            s={[8, 7, 6]}
            panel
            reveal={(i % 3) * 0.08}
            className="accent-hover"
            style={{ '--accent': p.color } as CSSProperties}
          >
            <Link to={p.to} className="block group">
              <div className="flex h-[var(--cell)]">
                <span className="w-[var(--cell)] shrink-0 flex items-center justify-center accent-icon">
                  <BrandIcon name={p.icon} color={p.color} className="w-[55%] h-[55%]" />
                </span>
                <span className="title !text-base self-center flex-1 px-[calc(var(--cell)*0.3)]">{text.title}</span>
                <span className="w-[var(--cell)] shrink-0 flex items-center justify-center">
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
              <SnapBox className={`${px} pb-[calc(var(--cell)*0.3)] pt-1`}>
                <p className="text-sm text-muted leading-relaxed">{text.desc}</p>
              </SnapBox>
            </Link>
          </Cell>
        );
      })}
    </GridSection>
  );
};

export default ExploreSection;
