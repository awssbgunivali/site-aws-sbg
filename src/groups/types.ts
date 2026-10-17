import type { Lang } from '../i18n/context';

/** Texto por idioma; qualquer idioma pode faltar (cai no primeiro que existir) */
export type LocalizedText = { pt?: string; en?: string; es?: string };

export interface GroupMascot {
  name?: string;
  /** URL pública da imagem */
  image?: string;
  description?: LocalizedText;
  facts?: LocalizedText[];
}

export type SocialKey = 'instagram' | 'linkedin' | 'meetup' | 'youtube' | 'whatsapp' | 'github' | 'discord';
export const SOCIAL_KEYS: SocialKey[] = ['instagram', 'linkedin', 'meetup', 'youtube', 'whatsapp', 'github', 'discord'];

export type UrlKey = 'call_for_papers' | 'sponsor_contact';
export const URL_KEYS: UrlKey[] = ['call_for_papers', 'sponsor_contact'];

export interface GroupFeatures {
  /** Mural público de membros */
  member_wall?: boolean;
  /** Inscrição em eventos pelo site (em vez de confirmar no Meetup) */
  member_area?: boolean;
  /** Seção do símbolo do grupo (mascote, personagem...) na página Sobre */
  symbol?: boolean;
  /** Linha do tempo na página Sobre */
  timeline?: boolean;
  /** Seção de apoiadores na Home */
  sponsors?: boolean;
  /** Chamada de palestrantes na página de eventos */
  call_for_papers?: boolean;
}
export type FeatureKey = keyof GroupFeatures;

/** Linha da tabela public.groups */
export interface Group {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  institution: string | null;
  city: string | null;
  country: string | null;
  founded_year: number | null;
  default_lang: Lang;
  tagline: LocalizedText | null;
  about: LocalizedText | null;
  mascot: GroupMascot | null;
  socials: Partial<Record<SocialKey, string>>;
  urls: Partial<Record<UrlKey, string>>;
  features: GroupFeatures;
  logo_url: string | null;
  accent: string;
  status: 'active' | 'hidden';
}

export const GROUP_COLUMNS =
  'id, slug, name, short_name, institution, city, country, founded_year, default_lang, tagline, about, mascot, socials, urls, features, logo_url, accent, status';

/** Escolhe o texto do idioma atual; se faltar, usa o primeiro idioma preenchido */
export const pickText = (value: LocalizedText | null | undefined, lang: Lang): string =>
  (value?.[lang] || value?.pt || value?.en || value?.es || '').trim();
