import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowUpRight, LayoutGrid, Loader2, LogOut, Users } from 'lucide-react';
import { Cell, SnapBox } from './grid/Grid';
import { useI18n } from '../i18n/context';
import { useGroupsText } from '../i18n/groups';
import { fetchMyGroups, leaveGroup, setMyWall, type MyGroup } from '../lib/members';
import { asRole } from '../lib/roles';
import { useHostSlug } from '../groups/host';
import { PLATFORM_URL } from '../config/platform';

const px = 'px-[calc(var(--cell)*0.3)]';

// Grupos de que a pessoa participa: aparecer (ou não) no mural de cada um e sair do grupo.
// O perfil em si (nome, foto, bio, redes) é um só e vale em todos os grupos.
const MyGroups = ({ userId }: { userId: string }) => {
  const { t } = useI18n();
  const g = useGroupsText().mine;
  const hostSlug = useHostSlug();
  // No domínio próprio de um grupo, os outros grupos ficam no endereço da plataforma
  const hrefOf = (slug: string) => (hostSlug ? (slug === hostSlug ? '/' : `${PLATFORM_URL}/${slug}`) : `/${slug}`);
  const ref = useRef<HTMLDivElement>(null);
  const [groups, setGroups] = useState<MyGroup[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    fetchMyGroups(userId).then(setGroups).catch((err) => { setGroups([]); toast.error(g.error + err.message); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    if (groups && window.location.hash === '#grupos') setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }, [groups]);

  const toggleWall = async (m: MyGroup) => {
    setBusy(`wall-${m.group_id}`);
    try {
      await setMyWall(m.group_id, userId, !m.show_in_wall);
      setGroups((list) => (list ?? []).map((x) => (x.group_id === m.group_id ? { ...x, show_in_wall: !m.show_in_wall } : x)));
    } catch (err) {
      toast.error(g.error + (err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const leave = async (m: MyGroup) => {
    if (!window.confirm(g.leaveConfirm.replace('{group}', m.group.name))) return;
    setBusy(`leave-${m.group_id}`);
    try {
      await leaveGroup(m.group_id, userId);
      setGroups((list) => (list ?? []).filter((x) => x.group_id !== m.group_id));
      toast.success(g.left);
    } catch (err) {
      toast.error(g.error + (err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel reveal={0}>
      <div ref={ref} id="grupos" className="scroll-mt-[calc(var(--cell)*1.5)] flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Users size={18} /></span>
        <h3 className="title flex-1">{g.title}</h3>
      </div>
      <SnapBox className={`${px} py-3`}><p className="text-xs text-muted">{g.hint}</p></SnapBox>

      {!groups && <div className="h-[calc(var(--cell)*2)] flex items-center justify-center shadow-[inset_0_1px_0_var(--line)]"><Loader2 className="animate-spin text-primary-strong" /></div>}
      {groups && groups.length === 0 && (
        <p className={`${px} min-h-[var(--cell)] flex items-center text-sm text-muted shadow-[inset_0_1px_0_var(--line)]`}>
          {g.none} <Link to="/grupos" className="ml-2 underline hover:text-primary-strong">{g.browse}</Link>
        </p>
      )}
      {(groups ?? []).map((m) => {
        const role = asRole(m.role);
        return (
          <div key={m.group_id} className="flex flex-col md:flex-row md:items-stretch shadow-[inset_0_1px_0_var(--line)]">
            <div className="flex items-stretch flex-1 min-w-0 min-h-[var(--cell)]">
              <a href={hrefOf(m.group.slug)} className={`flex-1 min-w-0 self-center ${px} py-2 hover:text-primary-strong`}>
                <p className="text-sm font-medium truncate flex items-center gap-1.5">{m.group.name} <ArrowUpRight size={13} /></p>
                <p className="text-xs text-muted">{t.dashboard.roleLabels[role]}</p>
              </a>
            </div>
            <div className="flex shrink-0 shadow-[inset_0_1px_0_var(--line)] md:shadow-none">
              <button
                onClick={() => toggleWall(m)}
                disabled={busy === `wall-${m.group_id}`}
                aria-pressed={m.show_in_wall}
                className={`flex-1 md:flex-none h-[var(--cell)] px-4 flex items-center justify-center gap-2 label !text-xs shadow-[inset_1px_0_0_var(--line)] transition-colors ${
                  m.show_in_wall ? 'bg-primary/15 text-primary-strong hover:bg-primary/25' : 'text-muted hover:bg-[var(--bg-hover)]'
                }`}
              >
                {busy === `wall-${m.group_id}` ? <Loader2 size={14} className="animate-spin" /> : <LayoutGrid size={14} />}
                {m.show_in_wall ? g.wallOn : g.wallOff}
              </button>
              {role !== 'leader' && (
                <button
                  onClick={() => leave(m)}
                  disabled={busy === `leave-${m.group_id}`}
                  aria-label={`${g.leave}: ${m.group.name}`}
                  title={g.leave}
                  className="w-[var(--cell)] h-[var(--cell)] flex items-center justify-center text-muted hover:text-magenta-strong shadow-[inset_1px_0_0_var(--line)] transition-colors"
                >
                  {busy === `leave-${m.group_id}` ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </Cell>
  );
};

export default MyGroups;
