import { supabase } from './supabase';
import type { Group } from '../groups/types';

// Configurações do grupo (tabela public.groups). Só o líder do grupo grava (RLS + permissões de coluna).

export type GroupPatch = Partial<
  Pick<Group, 'name' | 'short_name' | 'institution' | 'city' | 'country' | 'founded_year' | 'default_lang' | 'tagline' | 'about' | 'mascot' | 'socials' | 'urls' | 'features' | 'logo_url' | 'accent'>
>;

export async function saveGroup(groupId: string, patch: GroupPatch) {
  const { error } = await supabase.from('groups').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', groupId);
  if (error) throw error;
}

/** Completa "https://" quando a pessoa cola só o domínio; vazio vira null */
export const normalizeUrl = (value: string) => {
  const v = value.trim();
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
};

/** Reduz para no máximo 800px no maior lado e envia como WebP (mantém a transparência). Devolve a URL pública. */
export async function uploadMascotImage(groupId: string, file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao converter a imagem'))), 'image/webp', 0.9),
  );
  const path = `${groupId}/mascot-${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from('team').upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('team').getPublicUrl(path).data.publicUrl;
}

/** Logo do grupo: reduz para no máximo 600px no maior lado e envia como WebP (mantém a transparência). Devolve a URL pública. */
export async function uploadGroupLogo(groupId: string, file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao converter a imagem'))), 'image/webp', 0.92),
  );
  const path = `${groupId}/logo-${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from('team').upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('team').getPublicUrl(path).data.publicUrl;
}
