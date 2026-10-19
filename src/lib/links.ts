import { supabase } from './supabase';

// Página de links do grupo: o banco (get_public_links) já filtra o que está no ar e esconde a URL dos links
// agendados. Gerenciados no Estúdio (repositório studio-aws-sbg). Tabelas em supabase-aws-sbg (…_studio.sql).
export interface PublicLink {
  id: string;
  title: string;
  description: string | null;
  group_label: string | null;
  position: number;
  highlight: boolean;
  starts_at: string | null;
  ends_at: string | null;
  url: string | null;
  live: boolean;
}

/** Aparência da página (tabela link_page, uma linha por grupo): foto de fundo e foto abaixo do nome */
export interface LinkPage {
  background_url: string | null;
  hero_url: string | null;
}

export async function fetchLinkPage(groupId: string): Promise<LinkPage> {
  const { data, error } = await supabase.from('link_page').select('background_url, hero_url').eq('group_id', groupId).maybeSingle();
  if (error) throw error;
  return data ?? { background_url: null, hero_url: null };
}

export async function fetchPublicLinks(groupId: string): Promise<PublicLink[]> {
  const { data, error } = await supabase.rpc('get_public_links', { g: groupId });
  if (error) throw error;
  return (data ?? []) as PublicLink[];
}

/** Próximo instante em que a lista muda (um link abre ou fecha), para buscar de novo na hora */
export function nextChange(links: PublicLink[], now = Date.now()): number | null {
  const times = links
    .flatMap((l) => [l.starts_at, l.ends_at])
    .map((t) => (t ? Date.parse(t) : NaN))
    .filter((t) => t > now);
  return times.length ? Math.min(...times) : null;
}

/** "2d 4h", "3h 05min", "12:04" (menos de 1 hora) */
export function countdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}min`;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/** Agrupa mantendo a ordem de posição; links sem grupo ficam num grupo sem título */
export function groupLinks(links: PublicLink[]): { label: string | null; items: PublicLink[] }[] {
  const groups: { label: string | null; items: PublicLink[] }[] = [];
  for (const l of links) {
    const label = l.group_label?.trim() || null;
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(l);
    else groups.push({ label, items: [l] });
  }
  return groups;
}

export type LinkKind = 'instagram' | 'linkedin' | 'youtube' | 'whatsapp' | 'meetup' | 'github' | 'discord' | 'form' | 'web';

/** Ícone pelo endereço (não precisa escolher ícone ao cadastrar) */
export function linkKind(url: string | null): LinkKind {
  if (!url) return 'web';
  let host = '';
  let path = '';
  try {
    const u = new URL(url);
    host = u.hostname.replace(/^www\./, '');
    path = u.pathname;
  } catch {
    return 'web';
  }
  if (host.endsWith('instagram.com')) return 'instagram';
  if (host.endsWith('linkedin.com')) return 'linkedin';
  if (host.endsWith('youtube.com') || host === 'youtu.be') return 'youtube';
  if (host.endsWith('whatsapp.com') || host === 'wa.me') return 'whatsapp';
  if (host.endsWith('meetup.com')) return 'meetup';
  if (host.endsWith('github.com')) return 'github';
  if (host.endsWith('discord.gg') || host.endsWith('discord.com')) return 'discord';
  if (host === 'forms.gle' || (host === 'docs.google.com' && path.startsWith('/forms')) || host.endsWith('typeform.com') || host === 'forms.office.com') return 'form';
  return 'web';
}
