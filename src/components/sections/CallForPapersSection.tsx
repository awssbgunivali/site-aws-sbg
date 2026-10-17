import { Mic } from 'lucide-react';
import { Block, Cell, GridSection, SnapBox } from '../grid/Grid';
import LinkButton from '../LinkButton';
import { useI18n } from '../../i18n/context';
import { useGroup } from '../../groups/context';
import { featureOn } from '../../groups/config';

const px = 'px-[calc(var(--cell)*0.3)]';

// Chamada de palestras para os meetups (link do formulário configurado pelo líder em Dashboard > Grupo)
const CallForPapersSection = () => {
  const { t } = useI18n();
  const { group } = useGroup();
  const h = t.home;
  if (!featureOn(group, 'call_for_papers')) return null;

  return (
    <GridSection theme="pink" id="call-for-papers" className="overflow-hidden">
      <Cell c={[1, 2, 3]} s={[8, 14, 14]} panel reveal={0} className="t-dark">
        <div className="flex items-stretch min-h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
          <span className="w-[var(--cell)] shrink-0 flex items-center justify-center bg-magenta text-ink"><Mic size={18} /></span>
          <span className={`self-center ${px} eyebrow text-magenta`}>{h.cfpEyebrow}</span>
        </div>
        <SnapBox className="p-[calc(var(--cell)*0.3)]">
          <h2 className="display !text-[calc(var(--cell)*0.5)] !leading-tight mb-3">{h.cfpTitle}</h2>
          <p className="text-muted leading-relaxed max-w-2xl">{h.cfpText}</p>
          <ul className="flex flex-wrap gap-2 mt-4">
            {h.cfpTopics.map((topic) => (
              <li key={topic} className="badge border border-[var(--line)] text-white">{topic}</li>
            ))}
          </ul>
        </SnapBox>
      </Cell>
      <Cell c={[1, 2, 17]} s={[8, 8, 6]} rows={1} reveal={0.1}>
        <LinkButton href={group.urls.call_for_papers ?? ''} label={h.cfpButton} soon={h.soon} variant="gbtn-ink" icon={<Mic size={16} />} />
      </Cell>

      <Block x={[0, 14, 22]} y={1} w={2} h={2} fromBottom show={[false, true, true]} delay={0.1} className="bg-paper" />
      <Block x={[0, 13, 21]} y={0} w={1} h={1} fromBottom show={[false, true, true]} delay={0.25} className="bg-paper" />
    </GridSection>
  );
};

export default CallForPapersSection;
