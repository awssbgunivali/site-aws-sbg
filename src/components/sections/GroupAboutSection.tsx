import { ArrowRight, Building2, CalendarDays, MapPin } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { Block, Cell, GridSection, Spacer } from '../grid/Grid';
import { Link } from '../../groups/GroupLink';
import { Link as RouterLink } from 'react-router-dom';
import { useHostSlug } from '../../groups/host';
import { PLATFORM_URL } from '../../config/platform';
import { useGroup } from '../../groups/context';
import { groupAbout, groupTagline } from '../../groups/config';
import { useI18n } from '../../i18n/context';
import { useGroupsText } from '../../i18n/groups';

const px = 'px-[calc(var(--cell)*0.3)]';

// Apresentação do PRÓPRIO grupo: texto escrito pelo líder + dados básicos (instituição, local, desde quando).
// compact (Home do grupo): só o resumo e o link para /sobre. O texto do programa fica na página inicial da plataforma.
const GroupAboutSection = ({ compact = false }: { compact?: boolean }) => {
  const { lang } = useI18n();
  const g = useGroupsText().groupAbout;
  const { group } = useGroup();
  const hostSlug = useHostSlug();
  const about = groupAbout(group, lang) || groupTagline(group, lang);
  const place = [group.city, group.country].filter(Boolean).join(', ');
  const facts = [
    { icon: <Building2 size={16} />, label: g.factInstitution, value: group.institution },
    { icon: <MapPin size={16} />, label: g.factPlace, value: place },
    { icon: <CalendarDays size={16} />, label: g.factSince, value: group.founded_year ? String(group.founded_year) : '' },
  ].filter((f) => f.value);

  return (
    <GridSection theme="light" id="o-grupo" className="overflow-hidden">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 13]} eyebrow={g.eyebrow} eyebrowClass="text-primary-strong" title={compact ? group.name : g.title} />
      <Spacer />
      <Cell c={[1, 2, 3]} s={[8, 14, 12]} panel reveal={0} innerClassName="p-[calc(var(--cell)*0.5)] text-base md:text-[1.05rem] leading-relaxed">
        <p className="whitespace-pre-line">{about || <span className="text-muted">{g.empty}</span>}</p>
      </Cell>
      {facts.map((f, i) => (
        <Cell key={f.label} c={[1, 2 + (i % 2) * 7, 15]} s={[8, 7, 8]} panel reveal={0.1 + i * 0.06}>
          <div className="flex items-stretch min-h-[var(--cell)]">
            <span className="w-[var(--cell)] shrink-0 flex items-center justify-center bg-ink text-primary">{f.icon}</span>
            <span className={`self-center py-2 ${px} min-w-0`}>
              <span className="block label text-muted">{f.label}</span>
              <span className="block text-sm font-medium break-words">{f.value}</span>
            </span>
          </div>
        </Cell>
      ))}
      <Spacer />
      <Cell c={[1, 2, 3]} s={[8, 8, 6]} rows={1} reveal={0.2}>
        {compact ? (
          <Link to="/sobre" className="gbtn gbtn-ink w-full"><span className="truncate">{g.more}</span> <ArrowRight size={18} className="shrink-0" /></Link>
        ) : (
          hostSlug ? (
            PLATFORM_URL && <a href={PLATFORM_URL} className="gbtn gbtn-ink w-full"><span className="truncate">{g.program}</span> <ArrowRight size={18} className="shrink-0" /></a>
          ) : (
            <RouterLink to="/" className="gbtn gbtn-ink w-full"><span className="truncate">{g.program}</span> <ArrowRight size={18} className="shrink-0" /></RouterLink>
          )
        )}
      </Cell>
      <Block x={[0, 14, 21]} y={[0, 1, 1]} w={[0, 2, 2]} h={[0, 2, 2]} show={[false, true, true]} delay={0.2} className="bg-magenta" />
    </GridSection>
  );
};

export default GroupAboutSection;
