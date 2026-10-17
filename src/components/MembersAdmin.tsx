import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Download, LayoutGrid, Loader2, Mail, Search, UserMinus, UserPlus, Users } from 'lucide-react';
import { Cell, SnapBox } from './grid/Grid';
import UserAvatar from './UserAvatar';
import { fmt, useI18n } from '../i18n/context';
import { ASSIGNABLE_ROLES, asRole, isStaff, type AssignableRole, type Role } from '../lib/roles';
import { addMemberByEmail, fetchProfiles, removeMember, setMemberRole, type ProfileRow } from '../lib/team';
import { useGroup } from '../groups/context';
import { useGroupsText } from '../i18n/groups';
import { downloadCsv } from '../lib/csv';
import { setMemberWall } from '../lib/members';

const px = 'px-[calc(var(--cell)*0.3)]';
/** Quantas pessoas por página (a lista toda continua valendo para busca e exportação) */
const PAGE_SIZE = 10;

// Normaliza para buscar sem diferenciar acentos/maiúsculas
const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** "Maria da Silva Souza" -> ["Maria", "da Silva Souza"] */
const splitName = (full: string) => {
  const [first = '', ...rest] = full.trim().split(/\s+/);
  return [first, rest.join(' ')];
};

// Painel do líder: membros do grupo, convite por e-mail, exportação em CSV (sorteios, comunicados) e cargos.
// A regra de cargos de verdade está na função set_member_role do banco.
const MembersAdmin = ({ selfId, onAddToTeam }: { selfId: string; onAddToTeam: (p: ProfileRow) => void }) => {
  const { t } = useI18n();
  const d = t.dashboard;
  const ra = d.rolesAdmin;
  const gm = useGroupsText().members;
  const { group } = useGroup();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AssignableRole>('member');
  const [inviting, setInviting] = useState(false);
  const [profiles, setProfiles] = useState<ProfileRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>('all');
  const [page, setPage] = useState(0);

  const reload = () =>
    fetchProfiles(group.id).then(setProfiles).catch((err) => {
      setProfiles([]);
      toast.error(ra.error + err.message);
    });

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.id]);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    try {
      const result = await addMemberByEmail(group.id, inviteEmail, inviteRole);
      toast.success(result === 'added' ? gm.added : gm.invited);
      setInviteEmail('');
      await reload();
    } catch (err) {
      toast.error(ra.error + (err as Error).message);
    } finally {
      setInviting(false);
    }
  };

  const remove = async (p: ProfileRow) => {
    if (!window.confirm(gm.removeConfirm.replace('{name}', p.full_name || p.email || ''))) return;
    setBusy(`rm-${p.id}`);
    try {
      await removeMember(group.id, p.id);
      toast.success(gm.removed);
      setProfiles((list) => (list ?? []).filter((x) => x.id !== p.id));
    } catch (err) {
      toast.error(ra.error + (err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return (profiles ?? []).filter(
      (p) => (roleFilter === 'all' || asRole(p.role) === roleFilter) && (!q || norm(`${p.full_name ?? ''} ${p.email ?? ''}`).includes(q)),
    );
  }, [profiles, query, roleFilter]);

  // Página atual dentro dos limites (a lista pode encolher ao filtrar ou ao mudar um cargo)
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  const change = async (p: ProfileRow, role: AssignableRole) => {
    setBusy(p.id);
    try {
      await setMemberRole(group.id, p.id, role);
      toast.success(ra.updated);
      setProfiles((list) => (list ?? []).map((x) => (x.id === p.id ? { ...x, role } : x)));
    } catch (err) {
      toast.error(ra.error + (err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const toggleWall = async (p: ProfileRow) => {
    const visible = !p.show_in_wall;
    setBusy(`wall-${p.id}`);
    try {
      await setMemberWall(group.id, p.id, visible);
      toast.success(ra.wallUpdated);
      setProfiles((list) => (list ?? []).map((x) => (x.id === p.id ? { ...x, show_in_wall: visible } : x)));
    } catch (err) {
      toast.error(ra.wallError + (err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const dateLabel = (iso: string) => new Date(iso).toLocaleDateString(t.locale);

  // Exporta o que está filtrado na tela (ex.: só "Membro" para um sorteio)
  const exportCsv = () => {
    const c = ra.csv;
    const rows = filtered.map((p) => {
      const full = p.full_name?.trim() ?? '';
      const [first, last] = splitName(full);
      return [first, last, full, p.email ?? '', d.roleLabels[asRole(p.role)], p.show_in_wall ? c.yes : c.no, p.linkedin ?? '', dateLabel(p.created_at)];
    });
    const today = new Date().toISOString().slice(0, 10);
    const suffix = roleFilter === 'all' ? '' : `-${norm(d.roleLabels[roleFilter]).replace(/\s+/g, '-')}`;
    downloadCsv(`${c.file}-${group.slug}${suffix}-${today}.csv`, [
      [c.firstName, c.lastName, c.fullName, c.email, c.role, c.wall, c.linkedin, c.joined],
      ...rows,
    ]);
    toast.success(ra.exported);
  };

  const filters: (Role | 'all')[] = ['all', 'member', 'speaker', 'core', 'leader'];

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      {/* Título + exportar */}
      <div className="flex items-stretch min-h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Users size={18} /></span>
        <div className={`flex-1 min-w-0 self-center ${px}`}>
          <h3 className="title truncate">{ra.title}</h3>
          {profiles && <p className="label text-muted">{fmt(ra.count, { n: String(profiles.length) })}</p>}
        </div>
        <button
          onClick={exportCsv}
          disabled={!filtered.length}
          aria-label={ra.export}
          className="gbtn gbtn-primary shrink-0 !px-[calc(var(--cell)*0.3)] sm:!px-[calc(var(--cell)*0.35)]"
        >
          <span className="hidden sm:inline">{ra.export}</span> <Download size={16} />
        </button>
      </div>
      <SnapBox className={`${px} py-3`}><p className="text-xs text-muted">{ra.hint}</p></SnapBox>

      {/* Adicionar alguém pelo e-mail: entra na hora se a conta existe; senão fica convidado */}
      <form onSubmit={invite} className="flex flex-col md:flex-row shadow-[inset_0_1px_0_var(--line)]">
        <label className={`flex-1 min-w-0 h-[var(--cell)] flex items-center gap-3 ${px}`}>
          <Mail size={16} className="text-muted shrink-0" />
          <input
            type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
            placeholder={gm.addPlaceholder} aria-label={gm.addPlaceholder}
            className="flex-1 min-w-0 bg-transparent outline-none text-sm placeholder:text-[var(--muted)]"
          />
        </label>
        <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as AssignableRole)} aria-label={gm.addRole} className="h-[var(--cell)] px-3 bg-transparent label !text-xs shadow-[inset_1px_0_0_var(--line)]">
          {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{d.roleLabels[r]}</option>)}
        </select>
        <button type="submit" disabled={inviting} className="gbtn gbtn-primary shrink-0">
          {inviting ? <Loader2 size={16} className="animate-spin" /> : <>{gm.addButton} <UserPlus size={16} /></>}
        </button>
      </form>

      {/* Busca + filtro por cargo */}
      <div className="flex flex-col md:flex-row shadow-[inset_0_1px_0_var(--line)]">
        <label className={`flex-1 min-w-0 h-[var(--cell)] flex items-center gap-3 ${px}`}>
          <Search size={16} className="text-muted shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
            placeholder={ra.search}
            aria-label={ra.search}
            className="flex-1 min-w-0 bg-transparent outline-none text-sm placeholder:text-[var(--muted)]"
          />
        </label>
        <div role="group" className="flex flex-wrap md:flex-nowrap shrink-0">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => { setRoleFilter(f); setPage(0); }}
              aria-pressed={roleFilter === f}
              className={`flex-1 md:flex-none h-[var(--cell)] px-3 sm:px-4 label !text-xs shadow-[inset_1px_1px_0_var(--line)] transition-colors ${
                roleFilter === f ? 'bg-ink text-white' : 'hover:bg-[var(--bg-hover)]'
              }`}
            >
              {f === 'all' ? ra.all : d.roleLabels[f]}
            </button>
          ))}
        </div>
      </div>

      {!profiles && (
        <div className="h-[calc(var(--cell)*2)] flex items-center justify-center shadow-[inset_0_1px_0_var(--line)]"><Loader2 className="animate-spin text-primary-strong" /></div>
      )}
      {profiles && filtered.length === 0 && (
        <p className={`${px} min-h-[var(--cell)] flex items-center text-sm text-muted shadow-[inset_0_1px_0_var(--line)]`}>{ra.empty}</p>
      )}

      {visible.map((p) => {
        const role = asRole(p.role);
        const locked = role === 'leader' || p.id === selfId || !!p.pending;
        return (
          <div key={p.id} className="flex flex-col md:flex-row md:items-stretch shadow-[inset_0_1px_0_var(--line)]">
           <div className="flex items-stretch flex-1 min-w-0 min-h-[var(--cell)]">
            {/* Foto na célula da grade, como na Equipe do site (sem foto, a inicial do nome) */}
            <div className="w-[var(--cell)] h-[var(--cell)] shrink-0 self-start shadow-[inset_-1px_0_0_var(--line)]">
              <UserAvatar url={p.avatar_url} name={p.full_name || p.email || '?'} className="w-full h-full" textClass="text-sm" />
            </div>
            <div className={`flex-1 min-w-0 self-center ${px} py-2`}>
              <p className="text-sm font-medium truncate">
                {p.full_name || p.email} {p.id === selfId && <span className="text-muted">({ra.you})</span>}
              </p>
              <p className="text-xs text-muted break-words sm:truncate">
                {p.full_name && <>{p.email} · </>}
                {fmt(ra.since, { date: dateLabel(p.created_at) })}
                {p.show_in_wall && <span className="inline-flex items-center gap-1 ml-2 text-primary-strong"><LayoutGrid size={11} /> {ra.wall}</span>}
              </p>
            </div>
            {p.pending && <span className="self-center mx-[calc(var(--cell)*0.3)] badge bg-ink text-white">{gm.pending}</span>}
            {/* Mural: o líder pode ligar para quem criou a conta e esqueceu de marcar */}
            {!p.pending && <button
              onClick={() => toggleWall(p)}
              disabled={busy === `wall-${p.id}` || (!p.show_in_wall && !p.full_name?.trim())}
              aria-pressed={!!p.show_in_wall}
              aria-label={`${p.show_in_wall ? ra.wallOn : ra.wallOff}: ${p.full_name || p.email}`}
              title={p.show_in_wall ? ra.wallOnHint : ra.wallOffHint}
              className={`shrink-0 w-[var(--cell)] flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] transition-colors disabled:opacity-40 ${
                p.show_in_wall ? 'bg-primary/15 text-primary-strong hover:bg-primary/25' : 'text-muted hover:bg-[var(--bg-hover)] hover:text-primary-strong'
              }`}
            >
              {busy === `wall-${p.id}` ? <Loader2 size={16} className="animate-spin" /> : <LayoutGrid size={16} />}
            </button>}
            {!p.pending && isStaff(role) && (
              <button
                onClick={() => onAddToTeam(p)}
                title={ra.addToTeam}
                aria-label={ra.addToTeam}
                className="shrink-0 w-[var(--cell)] flex items-center justify-center text-primary-strong shadow-[inset_1px_0_0_var(--line)] hover:bg-[var(--bg-hover)] transition-colors"
              >
                <UserPlus size={16} />
              </button>
            )}
            {locked && !p.pending && (
              <span className="self-center mx-[calc(var(--cell)*0.3)] badge bg-primary text-ink">{d.roleLabels[role]}</span>
            )}
            {!locked && (
              <button
                onClick={() => remove(p)}
                disabled={busy === `rm-${p.id}`}
                title={gm.remove}
                aria-label={`${gm.remove}: ${p.full_name || p.email}`}
                className="shrink-0 w-[var(--cell)] flex items-center justify-center text-muted shadow-[inset_1px_0_0_var(--line)] hover:bg-[var(--bg-hover)] hover:text-magenta-strong transition-colors"
              >
                {busy === `rm-${p.id}` ? <Loader2 size={16} className="animate-spin" /> : <UserMinus size={16} />}
              </button>
            )}
           </div>
            {!locked && (
              <div className="grid grid-cols-3 md:flex shrink-0 shadow-[inset_0_1px_0_var(--line)] md:shadow-none">
                {ASSIGNABLE_ROLES.map((r) => (
                  <button
                    key={r}
                    onClick={() => role !== r && change(p, r)}
                    disabled={busy === p.id}
                    aria-pressed={role === r}
                    className={`h-[var(--cell)] px-2 md:px-4 label !text-xs shadow-[inset_1px_0_0_var(--line)] first:shadow-none md:first:shadow-[inset_1px_0_0_var(--line)] transition-colors ${
                      role === r ? 'bg-ink text-white' : 'hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {busy === p.id && role !== r ? <Loader2 size={14} className="animate-spin" /> : d.roleLabels[r]}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {filtered.length > PAGE_SIZE && (
        <nav aria-label={ra.pagination} className="flex items-stretch h-[var(--cell)] shadow-[inset_0_1px_0_var(--line)]">
          <button
            onClick={() => setPage(current - 1)}
            disabled={current === 0}
            aria-label={ra.prev}
            title={ra.prev}
            className="w-[var(--cell)] shrink-0 flex items-center justify-center shadow-[inset_-1px_0_0_var(--line)] hover:bg-[var(--bg-hover)] disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <p className={`flex-1 min-w-0 flex items-center justify-center gap-x-4 gap-y-0 flex-wrap text-center ${px} label !text-xs`} aria-live="polite">
            <span>{fmt(ra.page, { page: String(current + 1), pages: String(pages) })}</span>
            <span className="text-muted hidden sm:inline">
              {fmt(ra.showing, { from: String(current * PAGE_SIZE + 1), to: String(current * PAGE_SIZE + visible.length), total: String(filtered.length) })}
            </span>
          </p>
          <button
            onClick={() => setPage(current + 1)}
            disabled={current >= pages - 1}
            aria-label={ra.next}
            title={ra.next}
            className="w-[var(--cell)] shrink-0 flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] hover:bg-[var(--bg-hover)] disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </nav>
      )}
    </Cell>
  );
};

export default MembersAdmin;
