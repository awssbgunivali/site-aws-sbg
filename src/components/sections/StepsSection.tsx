import { ArrowRight } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import { useGroupsText } from '../../i18n/groups';
import { quad } from '../grid/layouts';

const px = 'px-[calc(var(--cell)*0.3)]';

// Os quatro passos para começar a participar (página do programa, igual para todos os grupos)
const StepsSection = () => {
  const s = useGroupsText().program.steps;

  return (
    <GridSection theme="light" id="passos">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={s.eyebrow} eyebrowClass="text-primary-strong" title={s.title} />
      <Spacer />
      {s.items.map((step, i) => (
        <Cell key={step.title} {...quad(i)} panel reveal={i * 0.1} className="panel-hover">
          <div className="flex h-[var(--cell)]">
            <span className="w-[var(--cell)] bg-primary text-ink flex items-center justify-center font-mono text-sm">{String(i + 1).padStart(2, '0')}</span>
            {i < s.items.length - 1 && <ArrowRight size={16} className="self-center ml-auto mr-[calc(var(--cell)*0.3)] text-muted hidden xl:block" />}
          </div>
          <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}>
            <h3 className="title mb-2">{step.title}</h3>
            <p className="text-sm text-muted leading-relaxed">{step.desc}</p>
          </SnapBox>
        </Cell>
      ))}
    </GridSection>
  );
};

export default StepsSection;
