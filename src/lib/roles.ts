// Cargos por grupo, definidos no Supabase (group_members.role). Ver supabase/migrations/*groups_and_members.sql
export type Role = 'member' | 'speaker' | 'core' | 'leader';

/** Cargos que o líder pode atribuir (ver set_member_role no banco) */
export const ASSIGNABLE_ROLES = ['member', 'speaker', 'core'] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

/** Core team e líder: gerenciam eventos, inscritos e galeria */
export const isStaff = (role?: string | null) => role === 'core' || role === 'leader';

/** Só o líder: edita a equipe do site e define quem é core */
export const isLeader = (role?: string | null) => role === 'leader';

/** Palestrante: pode ser vinculado aos eventos; no site é como um membro */
export const isSpeaker = (role?: string | null) => role === 'speaker';

export const asRole = (role?: string | null): Role =>
  role === 'core' || role === 'leader' || role === 'speaker' ? role : 'member';
