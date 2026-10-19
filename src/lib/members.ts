import { supabase } from './supabase';
import { parseCerts, type Cert } from '../data/awsCerts';

// Mural de membros de um grupo. Leitura pública pela função get_member_wall(grupo) (só quem optou por
// aparecer naquele grupo, sem e-mail). O perfil é global: cada usuário edita o próprio e envia a foto para
// avatars/<uid>/. Aparecer ou não no mural é por grupo (group_members.show_in_wall).

export const AVATAR_BUCKET = 'avatars';

export interface WallMember {
  id: string;
  full_name: string;
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  linkedin: string | null;
  github: string | null;
  instagram: string | null;
  website: string | null;
  builder_center?: string | null;
  role: string;
  joined_at: string;
  /** jsonb do banco; use parseCerts() para ler */
  certifications?: unknown;
  /** Só no mural do programa: os grupos em que a pessoa aparece */
  groups?: { slug: string; short_name: string; role: string }[];
}

export interface MyWallProfile {
  full_name: string;
  avatar_url: string;
  headline: string;
  bio: string;
  linkedin: string;
  github: string;
  instagram: string;
  website: string;
  /** Perfil no AWS Builder Center (https://builder.aws.com/...) */
  builder_center: string;
  /** Receber comunicados por e-mail dos grupos de que participa */
  email_news: boolean;
  /** Certificações AWS (catálogo em data/awsCerts.ts) com o link da credencial */
  certifications: Cert[];
}

export async function fetchWall(groupId: string) {
  const { data, error } = await supabase.rpc('get_member_wall', { g: groupId });
  if (error) throw error;
  return (data ?? []) as WallMember[];
}

/** Mural de todos os grupos: uma linha por pessoa, com os grupos em que ela aparece */
export async function fetchProgramWall() {
  const { data, error } = await supabase.rpc('get_program_wall');
  if (error) throw error;
  return ((data ?? []) as (Omit<WallMember, 'role'> & { groups: NonNullable<WallMember['groups']> })[]).map((m) => ({
    ...m,
    role: m.groups[0]?.role ?? 'member',
  })) as WallMember[];
}

export async function fetchMyWallProfile(userId: string): Promise<MyWallProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, avatar_url, headline, bio, linkedin, github, instagram, website, builder_center, email_news, certifications')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return {
    full_name: data.full_name ?? '',
    avatar_url: data.avatar_url ?? '',
    headline: data.headline ?? '',
    bio: data.bio ?? '',
    linkedin: data.linkedin ?? '',
    github: data.github ?? '',
    instagram: data.instagram ?? '',
    website: data.website ?? '',
    builder_center: data.builder_center ?? '',
    email_news: data.email_news ?? true,
    certifications: parseCerts(data.certifications),
  };
}

const orNull = (v: string) => v.trim() || null;

/** Aceita "@usuario" ou só "usuario" no Instagram e completa a URL */
const instagramUrl = (v: string) => {
  const t = v.trim();
  if (!t) return null;
  if (/^https?:\/\//.test(t)) return t;
  return `https://www.instagram.com/${t.replace(/^@/, '')}`;
};

/** Completa "https://" quando a pessoa cola só o domínio */
const url = (v: string) => {
  const t = v.trim();
  if (!t) return null;
  return /^https?:\/\//.test(t) ? t : `https://${t}`;
};

/** Só certificações escolhidas; o link, quando existe, ganha "https://" se a pessoa colou só o domínio */
export function cleanCerts(certs: Cert[]): Cert[] {
  const seen = new Set<string>();
  const out: Cert[] = [];
  for (const c of certs) {
    if (!c.id || seen.has(c.id)) continue;
    seen.add(c.id);
    const link = url(c.url ?? '');
    out.push({ id: c.id, ...(link ? { url: link } : {}) });
  }
  return out;
}

export async function saveMyWallProfile(userId: string, p: MyWallProfile) {
  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: p.full_name.trim(),
      avatar_url: orNull(p.avatar_url),
      headline: orNull(p.headline),
      bio: orNull(p.bio),
      linkedin: url(p.linkedin),
      github: url(p.github),
      instagram: instagramUrl(p.instagram),
      website: url(p.website),
      builder_center: url(p.builder_center),
      email_news: p.email_news,
      certifications: cleanCerts(p.certifications),
    })
    .eq('id', userId);
  if (error) throw error;
}

/** Recorta em quadrado (centro), reduz para 400px, envia como WebP e devolve a URL pública */
export async function uploadAvatar(userId: string, file: File) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(400, side);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d')!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao converter a imagem'))), 'image/webp', 0.88),
  );
  const path = `${userId}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Líder liga/desliga o mural de outra pessoa no grupo (função set_member_wall no banco) */
export async function setMemberWall(groupId: string, target: string, visible: boolean) {
  const { error } = await supabase.rpc('set_member_wall', { g: groupId, target, visible });
  if (error) throw error;
}

/** Grupos de que a pessoa participa, com o cargo e se aparece no mural de cada um */
export interface MyGroup {
  group_id: string;
  role: string;
  show_in_wall: boolean;
  group: { id: string; slug: string; name: string; short_name: string; status: string };
}

export async function fetchMyGroups(userId: string): Promise<MyGroup[]> {
  const { data, error } = await supabase
    .from('group_members')
    .select('group_id, role, show_in_wall, group:groups(id, slug, name, short_name, status)')
    .eq('user_id', userId)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as MyGroup[];
}

/** A própria pessoa liga/desliga a aparição dela no mural de um grupo */
export async function setMyWall(groupId: string, userId: string, visible: boolean) {
  const { error } = await supabase.from('group_members').update({ show_in_wall: visible }).eq('group_id', groupId).eq('user_id', userId);
  if (error) throw error;
}

export async function leaveGroup(groupId: string, userId: string) {
  const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId);
  if (error) throw error;
}

export async function joinGroup(groupId: string) {
  const { error } = await supabase.rpc('join_group', { g: groupId });
  if (error) throw error;
}
