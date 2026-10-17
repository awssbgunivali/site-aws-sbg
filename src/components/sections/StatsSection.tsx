import SectionIntro from '../grid/SectionIntro';
import { Cell, GridSection, Spacer } from '../grid/Grid';
import CountUp from '../anim/CountUp';
import { useI18n } from '../../i18n/context';
import { useProgramContent } from '../../platform/content';

const px = 'px-[calc(var(--cell)*0.3)]';

// Números do programa no mundo
const StatsSection = () => {
  const { t } = useI18n();
  const h = t.home;
  const { stats } = useProgramContent();

  return (
    <GridSection theme="sky" id="numeros">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={h.statsEyebrow} eyebrowClass="text-ink" title={h.statsTitle} subtitle={h.statsNote} />
      <Spacer />
      {stats.map((stat, i) => (
        <Cell key={stat.label} c={[1 + (i % 2) * 4, 2 + (i % 2) * 7, 3 + i * 5]} s={[4, 7, 5]} panel reveal={i * 0.08} innerClassName={`${px} pb-[calc(var(--cell)*0.3)]`}>
          <p className="display-xl !text-[calc(var(--cell)*0.8)] md:!text-[calc(var(--cell)*1.05)] whitespace-nowrap">
            <CountUp value={stat.value} prefix={stat.prefix} suffix={stat.suffix.startsWith(' ') ? '' : stat.suffix} />
            {stat.suffix.startsWith(' ') && <span className="text-[0.4em] ml-1">{stat.suffix.trim()}</span>}
          </p>
          <p className="text-sm text-muted leading-snug">{stat.label}</p>
        </Cell>
      ))}
    </GridSection>
  );
};

export default StatsSection;
