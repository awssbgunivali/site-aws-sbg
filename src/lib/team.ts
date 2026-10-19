import { supabase } from './supabase';
import type { Localized } from '../i18n/localized';
import type { TeamMember, TeamYear } from '../data/community';
import { safeUrl } from './safeUrl';
import type { AssignableRole } from './roles';
import { parseCerts } from '../data/awsCerts';

// Equipe do site de um grupo: tabela public.team_members (com group_id) + bucket público "team" (fotos,
// em <group_id>/...). Leitura pública; escrita só do líder do grupo (RLS).

export const TEAM_BUCKET = 'team';

export interface TeamRow {
  id: string;
  group_id: string;
  year: number;
  is_leader: boolean;
  name: string;
  role: { pt?: string; en?: string; es?: string };
  bio: { pt?: string; en?: string; es?: string } | null;
  photo_url: string | null;
  certifications: string[];
  linkedin: string | null;
  github: string | null;
  builder_center: string | null;
  sort_order: number;
  /** Perfil do membro: com vínculo, a página mostra os dados atuais dele (foto, bio, redes, certificações) */
  profile_id: string | null;
}

/** Dados públicos do perfil de quem está na Equipe com vínculo (função get_team_profiles) */
export interface TeamProfile {
  id: string;
  full_name: string | null;
  headline: string | null;
  bio: string | null;
  avatar_url: string | null;
  linkedin: string | null;
  github: string | null;
  instagram: string | null;
  website: string | null;
  builder_center?: string | null;
  certifications: unknown;
}

export type TeamProfiles = Map<string, TeamProfile>;

export type TeamRowInput = Omit<TeamRow, 'id'>;

const toLocalized = (value: { pt?: string; en?: string; es?: string } | null | undefined): Localized | undefined =>
  value && value.pt ? { pt: value.pt, en: value.en || undefined, es: value.es || undefined } : undefined;

const filled = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);

/**
 * Um membro da Equipe. Com perfil vinculado, o perfil manda: nome, foto, bio, redes e certificações são
 * os atuais dele; o cargo vem da gestão (líder / core team), traduzido. Assim uma nova liderança só edita o próprio perfil.
 * O título do perfil é um texto só (vale para os 3 idiomas); se o perfil não tiver título, usa o
 * cargo cadastrado na Equipe. Campos que o perfil não tem caem nos da Equipe.
 */
export const toMember = (row: TeamRow, profile?: TeamProfile): TeamMember => {
  const certBadges = parseCerts(profile?.certifications);
  const bioFromProfile = filled(profile?.bio);
  // Links do banco: só http(s) chega ao href/src (ver lib/safeUrl)
  return {
    name: filled(profile?.full_name) ?? row.name,
    // O cargo da gestão (escolhido no painel, traduzido) vale; sem ele, o título do perfil
    role: toLocalized(row.role) ?? (filled(profile?.headline) ? { pt: profile!.headline!.trim() } : ''),
    bio: bioFromProfile ? { pt: bioFromProfile } : toLocalized(row.bio),
    photo: safeUrl(filled(profile?.avatar_url) ?? row.photo_url),
    // Com badges no perfil, elas substituem a lista de texto (que seria a mesma coisa repetida)
    certifications: certBadges.length === 0 && row.certifications?.length ? row.certifications : undefined,
    certBadges: certBadges.length ? certBadges : undefined,
    linkedin: safeUrl(filled(profile?.linkedin) ?? row.linkedin),
    github: safeUrl(filled(profile?.github) ?? row.github),
    instagram: safeUrl(profile?.instagram),
    website: safeUrl(profile?.website),
    // Builder Center: o do perfil (a pessoa edita) vale mais que o digitado na Equipe
    builderCenter: safeUrl(filled(profile?.builder_center) ?? row.builder_center),
  };
};

/** Perfis vinculados à Equipe; se a função não existir ou falhar, a Equipe usa só os dados dela */
/** Cargos prontos da Equipe, nos 3 idiomas */
export const ROLE_PRESETS = {
  leader: { pt: 'Líder do grupo', en: 'Group Leader', es: 'Líder del grupo' },
  core: { pt: 'Core team', en: 'Core team', es: 'Core team' },
} as const;

/** Perfil público de quem é o líder do grupo agora (null se o grupo ainda não tem líder com conta) */
export async function fetchGroupLeader(groupId: string): Promise<TeamProfile | null> {
  const { data, error } = await supabase.rpc('get_group_leader', { g: groupId });
  if (error) return null;
  return ((data ?? []) as TeamProfile[])[0] ?? null;
}

/**
 * A gestão do ano atual sempre mostra como líder quem é o líder do grupo (cargo no grupo), sem cadastro manual.
 * Gestões passadas continuam como foram registradas (histórico).
 */
export function withGroupLeader(years: TeamYear[], leader: TeamProfile | null, groupId: string, currentYear: number): TeamYear[] {
  if (!leader) return years;
  const row: TeamRow = {
    id: `leader-${leader.id}`, group_id: groupId, year: currentYear, is_leader: true, name: leader.full_name ?? '',
    role: { ...ROLE_PRESETS.leader }, bio: null, photo_url: null, certifications: [], linkedin: null, github: null,
    builder_center: null, sort_order: 0, profile_id: leader.id,
  };
  const member = toMember(row, leader);
  const current = years.find((y) => y.year === currentYear);
  const next = current
    ? years.map((y) => (y.year === currentYear ? { ...y, leader: member, core: y.core.filter((c) => c.name !== member.name) } : y))
    : [...years, { year: currentYear, leader: member, core: [] }];
  return next.sort((a, b) => b.year - a.year);
}

export async function fetchTeamProfiles(groupId: string): Promise<TeamProfiles> {
  const { data, error } = await supabase.rpc('get_team_profiles', { g: groupId });
  if (error) return new Map();
  return new Map(((data ?? []) as TeamProfile[]).map((p) => [p.id, p]));
}

export async function fetchTeamRows(groupId: string) {
  const { data, error } = await supabase
    .from('team_members')
    .select('*')
    .eq('group_id', groupId)
    .order('year', { ascending: false })
    .order('is_leader', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as TeamRow[];
}

/** Gestões ocultas (tabela team_years). Só a equipe lê; para o público, ou sem a tabela, volta vazio. */
export async function fetchHiddenTeamYears(groupId: string): Promise<Set<number>> {
  const { data, error } = await supabase.from('team_years').select('year').eq('group_id', groupId).eq('is_hidden', true);
  if (error) return new Set();
  return new Set((data ?? []).map((r: { year: number }) => r.year));
}

/** Oculta ou mostra uma gestão inteira na página da Equipe (só o líder) */
export async function setTeamYearHidden(groupId: string, year: number, hidden: boolean) {
  const { error } = await supabase
    .from('team_years')
    .upsert({ group_id: groupId, year, is_hidden: hidden, updated_at: new Date().toISOString() }, { onConflict: 'group_id,year' });
  if (error) throw error;
}

/** Agrupa as linhas por ano, no formato usado pela seção de equipe */
export function rowsToYears(rows: TeamRow[], profiles: TeamProfiles = new Map()): TeamYear[] {
  const byYear = new Map<number, TeamYear>();
  for (const row of rows) {
    const team = byYear.get(row.year) ?? { year: row.year, leader: null, core: [] };
    const member = toMember(row, row.profile_id ? profiles.get(row.profile_id) : undefined);
    if (row.is_leader && !team.leader) team.leader = member;
    else team.core.push(member);
    byYear.set(row.year, team);
  }
  return [...byYear.values()].sort((a, b) => b.year - a.year);
}

export async function saveTeamRow(input: TeamRowInput, id?: string) {
  const payload = { ...input, updated_at: new Date().toISOString() };
  const query = id
    ? supabase.from('team_members').update(payload).eq('id', id)
    : supabase.from('team_members').insert(payload);
  const { error } = await query;
  if (error) throw error;
}

export async function deleteTeamRow(id: string) {
  const { error } = await supabase.from('team_members').delete().eq('id', id);
  if (error) throw error;
}

/** Recorta a imagem em quadrado (centro) e reduz para `max` px, em WebP */
export async function toSquareWebp(file: File, max = 600) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(max, side);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d')!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao converter a imagem'))), 'image/webp', 0.88),
  );
}

/** Recorta a foto em quadrado (centro), reduz para 600px e envia como WebP. Retorna a URL pública. */
export async function uploadTeamPhoto(groupId: string, file: File) {
  const blob = await toSquareWebp(file, 600);
  const path = `${groupId}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from(TEAM_BUCKET).upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from(TEAM_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Foto de palestrante de um evento (bucket público "speakers", pasta do grupo; core e líder enviam) */
export async function uploadSpeakerPhoto(groupId: string, file: File) {
  const blob = await toSquareWebp(file, 480);
  const path = `${groupId}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from('speakers').upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('speakers').getPublicUrl(path).data.publicUrl;
}

// ---------------------------------------------------------------- cargos

export interface ProfileRow {
  /** id da conta; convites pendentes (sem conta ainda) usam "invite:<e-mail>" */
  id: string;
  email: string | null;
  full_name: string | null;
  /** Cargo no grupo */
  role: string;
  created_at: string;
  show_in_wall: boolean | null;
  linkedin: string | null;
  github: string | null;
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  /** Convidado por e-mail que ainda não criou a conta */
  pending?: boolean;
}

/** Dados de um perfil prontos para abrir o formulário de "Equipe do site" (TeamAdmin) já
 * preenchidos, em vez de a pessoa ter que digitar tudo de novo. Usa o que já existe no
 * perfil do mural (nome, foto, título/headline como cargo, bio, LinkedIn, GitHub). */
export interface TeamPrefill {
  profile_id: string;
  name: string;
  rolePt: string;
  bioPt: string;
  photo_url: string;
  linkedin: string;
  github: string;
  is_leader: boolean;
}

export const profileToTeamPrefill = (p: ProfileRow): TeamPrefill => ({
  profile_id: p.id,
  name: p.full_name ?? '',
  rolePt: p.headline ?? '',
  bioPt: p.bio ?? '',
  photo_url: p.avatar_url ?? '',
  linkedin: p.linkedin ?? '',
  github: p.github ?? '',
  is_leader: p.role === 'leader',
});

interface MemberRpcRow {
  user_id: string | null;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  linkedin: string | null;
  github: string | null;
  role: string;
  show_in_wall: boolean;
  joined_at: string;
  pending: boolean;
}

/** Membros do grupo (e convites pendentes); só a equipe do grupo consegue ler */
export async function fetchProfiles(groupId: string) {
  const { data, error } = await supabase.rpc('list_group_members', { g: groupId });
  if (error) throw error;
  return ((data ?? []) as MemberRpcRow[])
    .map<ProfileRow>((r) => ({
      id: r.user_id ?? `invite:${r.email}`,
      email: r.email,
      full_name: r.full_name,
      role: r.role,
      created_at: r.joined_at,
      show_in_wall: r.show_in_wall,
      linkedin: r.linkedin,
      github: r.github,
      avatar_url: r.avatar_url,
      headline: r.headline,
      bio: r.bio,
      pending: r.pending,
    }))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function setMemberRole(groupId: string, target: string, role: AssignableRole) {
  const { error } = await supabase.rpc('set_member_role', { g: groupId, target, new_role: role });
  if (error) throw error;
}

/** Adiciona alguém pelo e-mail. 'added' = a conta já existia e entrou; 'invited' = entra quando criar a conta. */
export async function addMemberByEmail(groupId: string, email: string, role: AssignableRole): Promise<'added' | 'invited'> {
  const { data, error } = await supabase.rpc('add_member_by_email', { g: groupId, member_email: email, member_role: role });
  if (error) throw error;
  return data as 'added' | 'invited';
}

export async function removeMember(groupId: string, target: string) {
  const { error } = await supabase.rpc('remove_member', { g: groupId, target });
  if (error) throw error;
}
