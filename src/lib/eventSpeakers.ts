import type { Lang } from '../i18n/context';
import { safeUrl } from './safeUrl';
import { supabase } from './supabase';

// Palestrantes de um evento, em um formato só. Fonte principal: o cadastro do evento no painel
// (events.speakers, com foto).
// Palestrante com `profile_id` foi puxado de uma conta do site: nome, título, foto e LinkedIn vêm
// do perfil atual (get_event_speaker_profiles); os campos copiados no evento são a reserva.

export interface EventSpeakerRow {
  /** Número da palestra no evento (palestrantes da mesma palestra têm o mesmo número) */
  talk?: number;
  profile_id?: string;
  name: string;
  role?: string;
  topic?: string;
  linkedin?: string;
  github?: string;
  instagram?: string;
  website?: string;
  photo?: string;
}

/** Redes de quem palestra (só as que existem, já validadas como http/https) */
export interface SpeakerLinks {
  linkedin?: string;
  github?: string;
  instagram?: string;
  website?: string;
}

export interface EventPerson {
  name: string;
  role: string;
  photo?: string;
  links: SpeakerLinks;
}

export interface EventTalk {
  topic: string;
  people: EventPerson[];
}

export interface SpeakerProfile {
  id: string;
  full_name: string | null;
  headline: string | null;
  avatar_url: string | null;
  linkedin: string | null;
  /** Cargo da conta (só no painel: palestrante, core team ou líder podem palestrar) */
  role?: string | null;
  // Vêm na versão nova da função get_event_speaker_profiles (redes do perfil)
  github?: string | null;
  instagram?: string | null;
  website?: string | null;
}

/** Perfis atuais de quem está vinculado a algum evento (vazio se a função falhar) */
export async function fetchSpeakerProfiles(groupId: string | null): Promise<Map<string, SpeakerProfile>> {
  const { data, error } = await supabase.rpc('get_event_speaker_profiles', { g: groupId });
  if (error) return new Map();
  return new Map(((data ?? []) as SpeakerProfile[]).map((p) => [p.id, p]));
}

/** Aplica os dados atuais do perfil vinculado por cima do que foi copiado no evento */
export function withProfile(s: EventSpeakerRow, profiles?: Map<string, SpeakerProfile>): EventSpeakerRow {
  const p = s.profile_id ? profiles?.get(s.profile_id) : undefined;
  if (!p) return s;
  return {
    ...s,
    name: p.full_name?.trim() || s.name,
    role: p.headline?.trim() || s.role,
    photo: p.avatar_url || s.photo,
    linkedin: p.linkedin || s.linkedin,
    github: p.github || s.github,
    instagram: p.instagram || s.instagram,
    website: p.website || s.website,
  };
}

const linksOf = (s: { linkedin?: string | null; github?: string | null; instagram?: string | null; website?: string | null }): SpeakerLinks => {
  const links: SpeakerLinks = {};
  for (const key of ['linkedin', 'github', 'instagram', 'website'] as const) {
    const url = safeUrl(s[key]);
    if (url) links[key] = url;
  }
  return links;
};

export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function eventTalks(
  event: { date: string; speakers?: EventSpeakerRow[] | null },
  _lang?: Lang,
  profiles?: Map<string, SpeakerProfile>,
): EventTalk[] {
  const rows = (event.speakers ?? []).map((s) => withProfile(s, profiles)).filter((s) => s?.name?.trim());
  if (rows.length) {
    // Quem divide a mesma palestra aparece junto (pelo número da palestra; nos antigos, pelo tema)
    const talks = new Map<string, EventTalk>();
    for (const s of rows) {
      const key = s.talk != null ? `#${s.talk}` : s.topic?.trim() || `__${s.name}`;
      const talk = talks.get(key) ?? { topic: s.topic?.trim() || '', people: [] };
      talk.people.push({ name: s.name.trim(), role: s.role?.trim() || '', photo: safeUrl(s.photo), links: linksOf(s) });
      talks.set(key, talk);
    }
    return [...talks.values()];
  }

  return [];
}

