import type { FeatureKey, Group, SocialKey } from './types';
import type { SocialLink } from '../data/site';
import type { Mascot } from '../data/community';
import { pickText } from './types';
import type { Lang } from '../i18n/context';

const SOCIAL_META: Record<SocialKey, { name: string; icon: SocialLink['icon'] }> = {
  instagram: { name: 'Instagram', icon: 'instagram' },
  linkedin: { name: 'LinkedIn', icon: 'linkedin' },
  meetup: { name: 'Meetup', icon: 'meetup' },
  youtube: { name: 'YouTube', icon: 'youtube' },
  whatsapp: { name: 'WhatsApp', icon: 'whatsapp' },
  github: { name: 'GitHub', icon: 'github' },
  discord: { name: 'Discord', icon: 'discord' },
};

/** Redes preenchidas pelo líder, na ordem de exibição (as vazias não aparecem) */
export function socialLinksOf(group: Pick<Group, 'socials'>): SocialLink[] {
  const out: SocialLink[] = [];
  for (const key of Object.keys(SOCIAL_META) as SocialKey[]) {
    const meta = SOCIAL_META[key];
    const href = group.socials?.[key]?.trim();
    if (href) out.push({ name: meta.name, key: key as SocialLink['key'], href, icon: meta.icon });
  }
  return out;
}

/** Recursos opcionais do grupo: tudo liga por padrão, menos a inscrição pelo site */
export const featureOn = (group: Pick<Group, 'features'>, key: FeatureKey) =>
  key === 'member_area' ? group.features?.member_area === true : group.features?.[key] !== false;

export const memberWallEnabled = (group: Group) => featureOn(group, 'member_wall');
export const memberAreaEnabled = (group: Pick<Group, 'features'>) => featureOn(group, 'member_area');

/** Mascote do grupo (só existe se o líder cadastrou nome ou imagem) */
export function mascotOf(group: Group): Mascot | null {
  const m = group.mascot;
  if (!featureOn(group, 'symbol') || !m || (!m.image && !m.name)) return null;
  return {
    name: m.name?.trim() ?? '',
    image: m.image ?? '',
    description: { pt: m.description?.pt ?? '', en: m.description?.en, es: m.description?.es },
    facts: (m.facts ?? []).filter((f) => f.pt?.trim()).map((f) => ({ pt: f.pt ?? '', en: f.en, es: f.es })),
  };
}

/** Link de contato/apoio: o do grupo, ou nenhum */
export const sponsorContactOf = (group: Group) => group.urls?.sponsor_contact?.trim() ?? '';

export const groupAbout = (group: Group, lang: Lang) => pickText(group.about, lang);
export const groupTagline = (group: Group, lang: Lang) => pickText(group.tagline, lang);
