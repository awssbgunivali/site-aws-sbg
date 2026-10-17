import { ArrowUpRight, Info } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import { useI18n } from '../../i18n/context';
import { useProgramContent } from '../../platform/content';
import { BUILDER_CENTER_URL } from '../../data/site';
import { quad } from '../grid/layouts';

const px = 'px-[calc(var(--cell)*0.3)]';
const rewardColors = ['#AD5CFF', '#00E582', '#42B4FF', '#FF9900'];

// Student Rewards do AWS Builder Center
const RewardsSection = () => {
  const { t } = useI18n();
  const h = t.home;
  const { rewards } = useProgramContent();

  return (
    <GridSection theme="dark" id="beneficios">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 16]} eyebrow={h.rewardsEyebrow} title={h.rewardsTitle} subtitle={h.rewardsSubtitle} />
      <Spacer />
      {rewards.slice(0, 4).map((r, i) => (
        <Cell key={r.title} {...quad(i)} panel reveal={i * 0.08} className="group">
          <div
            className="h-[calc(var(--cell)*2)] flex items-end px-[calc(var(--cell)*0.3)] pb-[calc(var(--cell)*0.25)] text-ink transition-[filter] group-hover:brightness-110"
            style={{ backgroundColor: rewardColors[i % 4] }}
          >
            <span className="display !text-[calc(var(--cell)*0.62)] whitespace-nowrap">{r.value}</span>
          </div>
          <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}>
            <h3 className="title mb-2">{r.title}</h3>
            <p className="text-sm text-muted leading-relaxed">{r.desc}</p>
          </SnapBox>
        </Cell>
      ))}
      <Cell c={[1, 2, 3]} s={[8, 14, 14]} textPanel innerClassName={`${px} py-3`}>
        <p className="text-xs md:text-sm text-muted flex gap-2 leading-relaxed"><Info size={15} className="shrink-0 mt-0.5" /> {h.rewardsNote}</p>
      </Cell>
      <Cell c={[1, 2, 17]} s={[8, 7, 6]} rows={1}>
        <a href={BUILDER_CENTER_URL} target="_blank" rel="noreferrer" className="gbtn gbtn-primary w-full">
          <span className="truncate">{h.rewardsCta}</span> <ArrowUpRight size={18} className="shrink-0" />
        </a>
      </Cell>
    </GridSection>
  );
};

export default RewardsSection;
