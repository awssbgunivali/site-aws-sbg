import { supabase } from './supabase';

// Galeria de fotos de um grupo: tabela public.gallery_photos (com group_id) + bucket público "gallery"
// (arquivos em <group_id>/...). show_on_site decide se a foto aparece na galeria pública ou fica só guardada.

export const GALLERY_BUCKET = 'gallery';
const MAX_SIDE = 1600;

export interface GalleryPhoto {
  id: string;
  storage_path: string;
  caption: string | null;
  taken_at: string | null;
  created_at: string;
  show_on_site: boolean;
  /** Só nas buscas de todos os grupos: de qual grupo é a foto */
  group?: { slug: string; short_name: string };
}

const COLUMNS = 'id, storage_path, caption, taken_at, created_at, show_on_site';

export const photoUrl = (path: string) => supabase.storage.from(GALLERY_BUCKET).getPublicUrl(path).data.publicUrl;

/**
 * Fotos mais recentes primeiro (pela data do evento, depois pela data de envio). Por padrão só as
 * que aparecem no site; `all` traz também as ocultas (painel da equipe). O filtro é
 * explícito porque, logada, a equipe enxerga tudo pela RLS.
 */
export async function fetchPhotos(groupId: string | null, from: number, count: number, { all = false } = {}) {
  // groupId nulo = fotos de todos os grupos ativos (galeria do programa), cada uma com o grupo de origem
  let query = groupId
    ? supabase.from('gallery_photos').select(COLUMNS, { count: 'exact' }).eq('group_id', groupId)
    : supabase.from('gallery_photos').select(`${COLUMNS}, group:groups!inner(slug, short_name)`, { count: 'exact' });
  if (!all) query = query.eq('show_on_site', true);
  const { data, error, count: total } = await query
    .order('taken_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .range(from, from + count - 1);
  if (error) throw error;
  return { photos: (data ?? []) as unknown as GalleryPhoto[], total: total ?? 0 };
}

/** Reduz para no máximo 1600px no maior lado e converte para WebP antes de enviar. */
async function toWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Falha ao converter a imagem'))), 'image/webp', 0.85),
  );
}

export async function uploadPhoto(groupId: string, file: File, caption: string, takenAt: string, showOnSite = true) {
  const blob = await toWebp(file);
  const folder = takenAt || new Date().toISOString().slice(0, 10);
  const path = `${groupId}/${folder}/${crypto.randomUUID()}.webp`;

  const { error: uploadError } = await supabase.storage
    .from(GALLERY_BUCKET)
    .upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
  if (uploadError) throw uploadError;

  const { error } = await supabase
    .from('gallery_photos')
    .insert({ group_id: groupId, storage_path: path, caption: caption.trim() || null, taken_at: takenAt || null, show_on_site: showOnSite });
  if (error) {
    // Não deixa arquivo órfão no bucket se o registro falhar
    await supabase.storage.from(GALLERY_BUCKET).remove([path]);
    throw error;
  }
}

/** Mostra ou oculta na galeria do site (a foto continua guardada). */
export async function setShowOnSite(id: string, showOnSite: boolean) {
  const { error } = await supabase.from('gallery_photos').update({ show_on_site: showOnSite }).eq('id', id);
  if (error) throw error;
}

export async function deletePhoto(photo: GalleryPhoto) {
  const { error } = await supabase.from('gallery_photos').delete().eq('id', photo.id);
  if (error) throw error;
  await supabase.storage.from(GALLERY_BUCKET).remove([photo.storage_path]);
}
