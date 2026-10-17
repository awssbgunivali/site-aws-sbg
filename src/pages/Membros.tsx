import { useEffect, useMemo, useState } from 'react';
import { Link } from '../groups/GroupLink';
import { useGroupBase, useGroupOptional } from '../groups/context';
import { Navigate } from 'react-router-dom';
import { featureOn } from '../groups/config';
import { useGroupsText } from '../i18n/groups';
import { Loader2, Search, UserPlus } from 'lucide-react';

import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import { Cell, GridSection, SnapBox, Spacer } from '../components/grid/Grid';
import MemberWallCard from '../components/MemberWallCard';
import { fmt, useI18n } from '../i18n/context';
import { toast } from 'sonner';
import { useMyProfile } from '../lib/useMyProfile';
import { fetchProgramWall, fetchWall, type WallMember } from '../lib/members';

const px = 'px-[calc(var(--cell)*0.3)]';

// Normaliza para buscar sem diferenciar acentos/maiúsculas
const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

const Membros = () => {
  const { t } = useI18n();
  const group = useGroupOptional();
  const loadError = t.agenda.toastLoadError;
  const base = useGroupBase() ?? '';
  const pm = useGroupsText().program.members;
  // Sem grupo na rota (/membros): o mural de todos os grupos, com o selo do grupo de cada pessoa
  const m = group ? t.members : { ...t.members, eyebrow: pm.eyebrow, title: pm.title, subtitle: pm.subtitle };
  const [members, setMembers] = useState<WallMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const { role, loggedIn } = useMyProfile();

  useEffect(() => {
    (group ? fetchWall(group.id) : fetchProgramWall())
      .then(setMembers)
      .catch((err) => toast.error(loadError, { description: err.message }))
      .finally(() => setLoading(false));
  }, [group, loadError]);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return members;
    return members.filter((x) => norm(`${x.full_name} ${x.headline ?? ''} ${x.bio ?? ''} ${(x.groups ?? []).map((g) => g.short_name).join(' ')}`).includes(q));
  }, [members, query]);

  // Grupo com o mural desligado nas configurações: volta para o início do grupo
  if (group && !featureOn(group, 'member_wall')) return <Navigate to={base || '/'} replace />;

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />

      <PageHero eyebrow={m.eyebrow} title={m.title} subtitle={m.subtitle} accent="bg-primary" />

      <GridSection theme="light">
        {/* Busca + contador + entrar no mural */}
        <Cell c={[1, 2, 3]} s={[8, 8, 10]} rows={1} panel>
          <label className="absolute inset-0 flex items-center gap-3 px-[calc(var(--cell)*0.3)]">
            <Search size={16} className="text-muted shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={m.search}
              aria-label={m.search}
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-[var(--muted)]"
            />
          </label>
        </Cell>
        <Cell c={[1, 10, 13]} s={[4, 7, 4]} rows={1} show={[false, true, true]} panel>
          <div className={`h-full flex items-center ${px} label text-muted`}>{fmt(m.count, { n: String(members.length) })}</div>
        </Cell>
        <Cell c={[1, 2, 17]} s={[8, 7, 6]} rows={1}>
          <Link to={group ? (role ? '/perfil#grupos' : `/login?join=${group.slug}&next=${base}/membros`) : loggedIn ? '/perfil#grupos' : '/grupos'} className="gbtn gbtn-primary w-full">
            <span className="truncate">{group ? (role ? t.home.wallEdit : t.home.wallJoin) : loggedIn ? t.home.wallEdit : pm.join}</span> <UserPlus size={16} className="shrink-0" />
          </Link>
        </Cell>
        <Spacer />

        {loading && (
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} rows={3}>
            <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="animate-spin text-primary-strong" /></div>
          </Cell>
        )}

        {filtered.map((member, i) => (
          <MemberWallCard key={member.id} member={member} index={i} reveal={(i % 5) * 0.05} />
        ))}

        {!loading && filtered.length === 0 && (
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel innerClassName="p-[calc(var(--cell)*0.5)]">
            <SnapBox><p className="text-muted">{members.length === 0 ? t.home.wallEmpty : m.noResults}</p></SnapBox>
          </Cell>
        )}
      </GridSection>

      <Footer />
    </div>
  );
};

export default Membros;
