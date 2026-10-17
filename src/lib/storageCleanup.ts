import { supabase } from './supabase';

/**
 * Apaga do Storage o arquivo de uma URL pública nossa ("…/storage/v1/object/public/<bucket>/<caminho>"), quando
 * uma imagem é trocada ou removida. URLs de fora (ou de outro bucket) são ignoradas. Falha não interrompe nada:
 * no pior caso o arquivo antigo fica guardado.
 */
export async function removePublicFile(bucket: string, url: string | null | undefined) {
  if (!url) return;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const at = url.indexOf(marker);
  if (at === -1) return;
  const path = decodeURIComponent(url.slice(at + marker.length).split('?')[0]);
  if (!path || path.includes('..')) return;
  await supabase.storage.from(bucket).remove([path]).catch(() => undefined);
}
