import { supabase } from './supabase';
import { asset } from '../i18n/localized';
import { safeUrl } from './safeUrl';
import type { Sponsor } from '../data/community';

// Apoiadores e patrocinadores: tabela public.sponsors + bucket público "sponsors" (logos, em <group_id>/...).
// Cada grupo tem os seus; os do PROGRAMA (group_id nulo, como a própria AWS) aparecem em todos.
// Leitura pública dos ativos; a equipe do grupo cadastra pelo Dashboard (RLS).

export const SPONSORS_BUCKET = 'sponsors';

export interface SponsorRow {
  id: string;
  /** Nulo = apoiador do programa (todos os grupos) */
  group_id: string | null;
  name: string;
  logo: string;
  logo_bg: string | null;
  url: string | null;
  tier: 'principal' | 'apoio';
  description: { pt?: string; en?: string; es?: string } | null;
  sort_order: number;
  active: boolean;
}

export type SponsorInput = Omit<SponsorRow, 'id'>;

const COLUMNS = 'id, group_id, name, logo, logo_bg, url, tier, description, sort_order, active';

/** URL de exibição da logo: completa, caminho do site (/sponsors/x.svg) ou caminho no bucket */
export const sponsorLogoUrl = (logo: string) =>
  /^https?:\/\//.test(logo) ? logo : logo.startsWith('/') ? asset(logo) : supabase.storage.from(SPONSORS_BUCKET).getPublicUrl(logo).data.publicUrl;

export const toSponsor = (row: SponsorRow): Sponsor & { id: string } => ({
  id: row.id,
  name: row.name,
  logo: sponsorLogoUrl(row.logo),
  logoBg: row.logo_bg ?? undefined,
  url: safeUrl(row.url) ?? undefined,
  tier: row.tier,
  description: row.description?.pt ? { pt: row.description.pt, en: row.description.en || undefined, es: row.description.es || undefined } : undefined,
});

/** Ativos para o site (a equipe logada vê todos pela RLS, então o filtro é explícito); `all` traz também os ocultos */
export async function fetchSponsorRows(groupId: string | null, { all = false } = {}) {
  // groupId nulo = apoiadores de todos os grupos (página de eventos do programa)
  let query = supabase.from('sponsors').select(COLUMNS);
  if (groupId) query = query.or(`group_id.eq.${groupId},group_id.is.null`);
  if (!all) query = query.eq('active', true);
  const { data, error } = await query.order('sort_order', { ascending: true }).order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as SponsorRow[];
}

export async function saveSponsor(input: SponsorInput, id?: string) {
  const payload = { ...input, updated_at: new Date().toISOString() };
  const query = id ? supabase.from('sponsors').update(payload).eq('id', id) : supabase.from('sponsors').insert(payload);
  const { error } = await query;
  if (error) throw error;
}

export async function deleteSponsor(row: SponsorRow) {
  const { error } = await supabase.from('sponsors').delete().eq('id', row.id);
  if (error) throw error;
  await removeSponsorLogo(row.logo);
}

/** Apaga a logo do bucket (as do site em /sponsors e as URLs externas não são nossas para apagar) */
export async function removeSponsorLogo(logo: string) {
  if (!logo.startsWith('/') && !/^https?:\/\//.test(logo)) await supabase.storage.from(SPONSORS_BUCKET).remove([logo]).catch(() => undefined);
}

export async function swapOrder(a: SponsorRow, b: SponsorRow) {
  const [x, y] = await Promise.all([
    supabase.from('sponsors').update({ sort_order: b.sort_order }).eq('id', a.id),
    supabase.from('sponsors').update({ sort_order: a.sort_order }).eq('id', b.id),
  ]);
  if (x.error || y.error) throw x.error ?? y.error;
}

/** Envia a logo. SVG vai como está; PNG/JPG/WebP são reduzidos para até 800px (WebP, mantém a transparência). Devolve o caminho no bucket. */
export async function uploadSponsorLogo(groupId: string, file: File) {
  let blob: Blob = file;
  let ext = 'svg';
  let type = 'image/svg+xml';
  if (file.type !== 'image/svg+xml') {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao converter a imagem'))), 'image/webp', 0.9));
    ext = 'webp';
    type = 'image/webp';
  }
  const path = `${groupId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(SPONSORS_BUCKET).upload(path, blob, { contentType: type, cacheControl: '31536000' });
  if (error) throw error;
  return path;
}
