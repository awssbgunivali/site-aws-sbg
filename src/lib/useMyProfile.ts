import { useEffect, useState } from 'react';
import { asRole, type Role } from './roles';
import { useGroupOptional } from '../groups/context';

// Foto do usuário logado (profiles.avatar_url) e o cargo dele no grupo da página (group_members.role),
// usados no menu, no Perfil e no Dashboard. Fora de um grupo (login, perfil) o cargo é null.
// Quem salva uma foto nova avisa pelo evento abaixo, e todos os lugares atualizam na hora.
const EVENT = 'sbg:avatar-changed';

export const notifyAvatarChanged = (url: string | null) => window.dispatchEvent(new CustomEvent(EVENT, { detail: url }));

// Entrou ou saiu de um grupo: quem usa o hook busca o cargo de novo
const MEMBERSHIP_EVENT = 'sbg:membership-changed';
export const notifyMembershipChanged = () => window.dispatchEvent(new Event(MEMBERSHIP_EVENT));

export function useMyProfile() {
  const groupId = useGroupOptional()?.id ?? null;
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  /** Administrador da plataforma: tem acesso de líder em qualquer grupo */
  const [platformAdmin, setPlatformAdmin] = useState(false);
  /** Já descobriu se há alguém logado (antes disso, tudo vale como "não logado") */
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    let onMembership: (() => void) | undefined;
    // O SDK do Supabase entra por import dinâmico: fica fora do JavaScript inicial das páginas públicas.
    import('./supabase').then(({ supabase }) => {
      if (!alive) return;
      const load = async (uid: string | undefined) => {
        if (!uid) {
          if (alive) { setAvatarUrl(null); setRole(null); setUserId(null); setPlatformAdmin(false); setReady(true); }
          return;
        }
        const [{ data: profile }, { data: admin }, member] = await Promise.all([
          supabase.from('profiles').select('avatar_url').eq('id', uid).maybeSingle(),
          supabase.rpc('is_platform_admin'),
          groupId
            ? supabase.from('group_members').select('role').eq('group_id', groupId).eq('user_id', uid).maybeSingle()
            : Promise.resolve({ data: null }),
        ]);
        if (!alive) return;
        setUserId(uid);
        setAvatarUrl(profile?.avatar_url ?? null);
        setPlatformAdmin(admin === true);
        setRole(member.data ? asRole(member.data.role) : admin === true && groupId ? 'leader' : null);
        setReady(true);
      };
      supabase.auth.getSession().then(({ data: { session } }) => load(session?.user.id));
      onMembership = () => supabase.auth.getSession().then(({ data: { session } }) => load(session?.user.id));
      window.addEventListener(MEMBERSHIP_EVENT, onMembership);
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { load(session?.user.id); });
      unsubscribe = () => subscription.unsubscribe();
    });
    const onChange = (e: Event) => setAvatarUrl((e as CustomEvent<string | null>).detail);
    window.addEventListener(EVENT, onChange);
    return () => {
      alive = false;
      unsubscribe?.();
      if (onMembership) window.removeEventListener(MEMBERSHIP_EVENT, onMembership);
      window.removeEventListener(EVENT, onChange);
    };
  }, [groupId]);

  return { avatarUrl, role, userId, platformAdmin, loggedIn: userId !== null, ready };
}
