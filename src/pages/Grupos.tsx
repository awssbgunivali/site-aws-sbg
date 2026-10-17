import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, MapPin, Search } from 'lucide-react';

import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import { Cell, GridSection, SnapBox, Spacer } from '../components/grid/Grid';
import GroupLogo from '../components/GroupLogo';
import { supabase } from '../lib/supabase';
import { useGroupsText } from '../i18n/groups';
import { useI18n } from '../i18n/context';
import { GROUP_COLUMNS, pickText, type Group } from '../groups/types';
import JoinGroupButton from '../components/JoinGroupButton';
import { useMyProfile } from '../lib/useMyProfile';
import { fetchMyGroups } from '../lib/members';

const px = 'px-[calc(var(--cell)*0.3)]';
const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

// Lista de todos os grupos (/grupos): a pessoa escolhe o grupo que quer ver. Cada grupo tem o seu próprio
// site (sobre, equipe, eventos, galeria e membros) em /<grupo>.
const Grupos = () => {
  const { lang } = useI18n();
  const gt = useGroupsText();
  const l = gt.landing;
  const j = gt.join;
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const { userId, ready, loggedIn } = useMyProfile();
  // Grupos de que a pessoa já participa (para mostrar "Você participa" no lugar do botão)
  const [mine, setMine] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!userId) return;
    fetchMyGroups(userId).then((list) => setMine(new Set(list.map((m) => m.group_id)))).catch(() => {});
  }, [userId]);

  useEffect(() => {
    supabase
      .from('groups')
      .select(GROUP_COLUMNS)
      .eq('status', 'active')
      .order('name')
      .then(({ data }) => setGroups((data as unknown as Group[]) ?? []))
      .then(() => setLoading(false), () => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return groups;
    return groups.filter((g) => norm(`${g.name} ${g.short_name} ${g.institution ?? ''} ${g.city ?? ''} ${g.country ?? ''}`).includes(q));
  }, [groups, query]);

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <PageHero eyebrow={l.eyebrow} title={l.title} subtitle={l.subtitle} accent="bg-primary" />

      <GridSection theme="light" id="grupos">
        <Cell c={[1, 2, 3]} s={[8, 14, 14]} rows={1} panel>
          <label className="absolute inset-0 flex items-center gap-3 px-[calc(var(--cell)*0.3)]">
            <Search size={16} className="text-muted shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={l.search}
              aria-label={l.search}
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-[var(--muted)]"
            />
          </label>
        </Cell>
        {/* Não achou o seu? Pede um grupo novo */}
        <Cell c={[1, 2, 17]} s={[8, 14, 6]} rows={1}>
          <Link to="/grupos/novo" className="gbtn gbtn-primary w-full"><span className="truncate">{gt.requests.cta}</span> <ArrowRight size={16} className="shrink-0" /></Link>
        </Cell>
        <Spacer />

        {loading && (
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} rows={3}>
            <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="animate-spin text-primary-strong" /></div>
          </Cell>
        )}

        {filtered.map((g, i) => {
          const place = [g.city, g.country].filter(Boolean).join(', ');
          const tagline = pickText(g.tagline, lang);
          return (
            <Cell key={g.id} c={[1, 2 + (i % 2) * 7, 3 + (i % 3) * 7]} s={[8, 7, 6]} panel reveal={(i % 3) * 0.08} className="panel-hover">
              <Link to={`/${g.slug}`} className="block group h-full">
                <div className="flex h-[var(--cell)]">
                  <span className={`w-[var(--cell)] shrink-0 flex items-center justify-center ${g.logo_url ? 'bg-paper' : 'bg-ink text-primary'}`}><GroupLogo logoUrl={g.logo_url} className="w-[60%] h-[60%]" /></span>
                  <span className="title !text-base self-center flex-1 px-[calc(var(--cell)*0.3)] truncate">{g.short_name}</span>
                  <span className="w-[var(--cell)] shrink-0 flex items-center justify-center">
                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
                <SnapBox className={`${px} pb-[calc(var(--cell)*0.3)] pt-[calc(var(--cell)*0.3)]`}>
                  <p className="text-sm font-medium leading-snug">{g.name}</p>
                  {g.institution && <p className="text-sm text-muted mt-1">{g.institution}</p>}
                  {place && <p className="flex items-center gap-1.5 text-xs text-muted mt-2"><MapPin size={12} /> {place}</p>}
                  {tagline && <p className="text-sm text-muted leading-relaxed mt-3 line-clamp-3">{tagline}</p>}
                </SnapBox>
              </Link>
              {/* Entrar sem sair da lista: o botão fica preso na base do cartão */}
              <div className="h-[var(--cell)]" />
              <div className="absolute bottom-0 inset-x-0 shadow-[inset_0_1px_0_var(--line)]">
                <JoinGroupButton
                  groupId={g.id}
                  slug={g.slug}
                  loggedIn={ready ? loggedIn : null}
                  isMember={mine.has(g.id)}
                  onJoined={() => setMine((s) => new Set(s).add(g.id))}
                  className="gbtn gbtn-line w-full !text-xs sm:!text-sm"
                >
                  {j.action} <ArrowRight size={16} />
                </JoinGroupButton>
              </div>
            </Cell>
          );
        })}

        {!loading && filtered.length === 0 && (
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel innerClassName="p-[calc(var(--cell)*0.5)]">
            <SnapBox><p className="text-muted">{groups.length === 0 ? l.empty : l.noResults}</p></SnapBox>
          </Cell>
        )}
      </GridSection>

      <Footer />
    </div>
  );
};

export default Grupos;
