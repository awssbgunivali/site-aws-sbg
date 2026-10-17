import type { LocalizedText, SocialKey } from '../groups/types';

/** Textos do programa que o administrador pode trocar no /admin (vazio = os padrões do site) */
export interface ProgramContent {
  stats?: { value: number; prefix?: string; suffix?: string; label: LocalizedText }[];
  pillars?: { title: LocalizedText; desc: LocalizedText }[];
  offerings?: { title: LocalizedText; desc: LocalizedText }[];
  rewards?: { value: LocalizedText; title: LocalizedText; desc: LocalizedText }[];
  faq?: { q: LocalizedText; a: LocalizedText }[];
}
export type ProgramListKey = keyof ProgramContent;

/** Linha única da tabela public.platform_settings */
export interface PlatformSettings {
  name: string | null;
  region: string | null;
  tagline: LocalizedText | null;
  contact_email: string | null;
  socials: Partial<Record<SocialKey, string>>;
  content: ProgramContent;
}
