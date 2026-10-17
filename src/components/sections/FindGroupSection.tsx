import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import GroupLogo from '../GroupLogo';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import { supabase } from '../../lib/supabase';
import { SBG_COMMUNITY_URL } from '../../data/site';
import { GROUP_COLUMNS, type Group } from '../../groups/types';
import { useGroupsText } from '../../i18n/groups';

const px = 'px-[calc(var(--cell)*0.3)]';
const PREVIEW = 6;

// Fecho da página do programa: os grupos publicados (prévia) e como abrir um novo
const FindGroupSection = () => {
  const gt = useGroupsText();
  const f = gt.program.find;
  const rq = gt.requests;
  const [groups, setGroups] = useState<Group[]>([]);

  useEffect(() => {
    supabase
      .from('groups')
      .select(GROUP_COLUMNS)
      .eq('status', 'active')
      .order('created_at')
      .limit(PREVIEW)
      .then(({ data }) => setGroups((data as unknown as Group[]) ?? []));
  }, []);

  return (
    <GridSection theme="green" id="grupos">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={f.eyebrow} eyebrowClass="text-ink" title={f.title} subtitle={f.subtitle} />
      <Spacer />

      {groups.map((g, i) => {
        const place = [g.city, g.country].filter(Boolean).join(', ');
        return (
          <Cell key={g.id} c={[1, 2 + (i % 2) * 7, 3 + (i % 3) * 7]} s={[8, 7, 6]} panel reveal={(i % 3) * 0.08} className="panel-hover">
            <Link to={`/${g.slug}`} className="block group h-full">
              <div className="flex h-[var(--cell)]">
                <span className={`w-[var(--cell)] shrink-0 flex items-center justify-center ${g.logo_url ? 'bg-paper' : 'bg-ink text-primary'}`}><GroupLogo logoUrl={g.logo_url} className="w-[60%] h-[60%]" /></span>
                <span className="title !text-base self-center flex-1 px-[calc(var(--cell)*0.3)] truncate">{g.short_name}</span>
                <span className="w-[var(--cell)] shrink-0 flex items-center justify-center"><ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
              </div>
              <SnapBox className={`${px} pb-[calc(var(--cell)*0.3)] pt-[calc(var(--cell)*0.3)]`}>
                <p className="text-sm font-medium leading-snug">{g.name}</p>
                {place && <p className="flex items-center gap-1.5 text-xs text-muted mt-2"><MapPin size={12} /> {place}</p>}
              </SnapBox>
            </Link>
          </Cell>
        );
      })}
      {groups.length === 0 && (
        <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel innerClassName="p-[calc(var(--cell)*0.5)]">
          <SnapBox><p className="text-muted">{f.empty}</p></SnapBox>
        </Cell>
      )}

      <Cell c={[1, 2, 3]} s={[8, 7, 8]} rows={1} reveal={0.1}>
        <Link to="/grupos" className="gbtn gbtn-ink w-full"><span className="truncate">{f.all}</span> <ArrowRight size={18} className="shrink-0" /></Link>
      </Cell>
      <Spacer />

      <Cell c={[1, 2, 3]} s={[8, 14, 14]} panel reveal={0} className="t-dark">
        <SnapBox className="p-[calc(var(--cell)*0.3)]">
          <h3 className="display !text-[calc(var(--cell)*0.5)] !leading-tight mb-2">{f.startTitle}</h3>
          <p className="text-muted">{f.startText}</p>
        </SnapBox>
      </Cell>
      <Cell c={[1, 2, 17]} s={[8, 8, 6]} rows={1} reveal={0.1}>
        <Link to="/grupos/novo" className="gbtn gbtn-primary w-full"><span className="truncate">{rq.cta}</span> <ArrowRight size={18} className="shrink-0" /></Link>
      </Cell>
      <Cell c={[1, 2, 17]} s={[8, 8, 6]} rows={1} reveal={0.15}>
        <a href={SBG_COMMUNITY_URL} target="_blank" rel="noreferrer" className="gbtn gbtn-line w-full"><span className="truncate">{f.startCta}</span> <ArrowUpRight size={18} className="shrink-0" /></a>
      </Cell>
    </GridSection>
  );
};

export default FindGroupSection;
