import type { EventSpeakerRow, SpeakerProfile } from './eventSpeakers';

// Cadastro de eventos por PALESTRA (tema + um ou mais palestrantes: pode ser uma equipe). No banco continua a lista
// events.speakers de sempre, uma linha por palestrante, com o tema e o número da palestra
// (`talk`): assim os eventos antigos continuam abrindo certo.

/** Por palestra (uma equipe). O teto de verdade é o total do evento, logo abaixo. */
export const MAX_SPEAKERS_PER_TALK = 6;
/** Limite do banco (events_speakers_shape): no máximo 12 linhas no total */
export const MAX_SPEAKERS_TOTAL = 12;

// profile_id: palestrante puxado de uma conta do site (nome, título, foto e LinkedIn vêm do perfil)
export interface SpeakerForm { profile_id: string; name: string; role: string; linkedin: string; github: string; instagram: string; website: string; photo: string }
export interface TalkForm { topic: string; speakers: SpeakerForm[] }

export const emptySpeaker = (): SpeakerForm => ({ profile_id: '', name: '', role: '', linkedin: '', github: '', instagram: '', website: '', photo: '' });
export const emptyTalk = (): TalkForm => ({ topic: '', speakers: [] });

/** Copia os dados atuais do perfil para o palestrante vinculado (a cópia fica de reserva no evento) */
export const fromAccount = (sp: SpeakerForm, a: SpeakerProfile): SpeakerForm => ({
  ...sp,
  profile_id: a.id,
  name: a.full_name ?? '',
  role: a.headline ?? '',
  photo: a.avatar_url ?? '',
  linkedin: a.linkedin ?? '',
  github: a.github ?? '',
  instagram: a.instagram ?? '',
  website: a.website ?? '',
});

/** Linhas do banco -> palestras. Sem número de palestra (eventos antigos), agrupa pelo tema. */
export function toTalks(rows: EventSpeakerRow[] | null | undefined, accounts: SpeakerProfile[] = []): TalkForm[] {
  const talks = new Map<string, TalkForm>();
  (rows ?? []).forEach((row, i) => {
    if (!row) return;
    const key = row.talk != null ? `#${row.talk}` : row.topic?.trim() || `__${i}`;
    const talk = talks.get(key) ?? { topic: row.topic?.trim() ?? '', speakers: [] };
    const sp: SpeakerForm = {
      profile_id: row.profile_id ?? '',
      name: row.name ?? '',
      role: row.role ?? '',
      linkedin: row.linkedin ?? '',
      github: row.github ?? '',
      instagram: row.instagram ?? '',
      website: row.website ?? '',
      photo: row.photo ?? '',
    };
    const account = sp.profile_id ? accounts.find((a) => a.id === sp.profile_id) : undefined;
    talk.speakers.push(account ? fromAccount(sp, account) : sp);
    talks.set(key, talk);
  });
  return [...talks.values()];
}

/** Completa "https://" quando colam só o domínio */
const httpUrl = (v: string) => (/^https?:\/\//i.test(v.trim()) ? v.trim() : `https://${v.trim()}`);
/** Aceita "@usuario" no Instagram */
const instagramUrl = (v: string) => (/^https?:\/\//i.test(v.trim()) ? v.trim() : `https://www.instagram.com/${v.trim().replace(/^@/, '')}`);

/** Palestras -> linhas do banco (só palestrantes com nome; campos vazios não vão) */
export function fromTalks(talks: TalkForm[]): EventSpeakerRow[] {
  const rows: EventSpeakerRow[] = [];
  let n = 0;
  for (const t of talks) {
    const people = t.speakers.filter((sp) => sp.name.trim());
    if (!people.length) continue;
    n += 1;
    for (const sp of people) {
      const row: EventSpeakerRow = { talk: n, name: sp.name.trim() };
      const topic = t.topic.trim();
      if (topic) row.topic = topic;
      if (sp.profile_id) row.profile_id = sp.profile_id;
      if (sp.role.trim()) row.role = sp.role.trim();
      if (sp.linkedin.trim()) row.linkedin = httpUrl(sp.linkedin);
      if (sp.github.trim()) row.github = httpUrl(sp.github);
      if (sp.instagram.trim()) row.instagram = instagramUrl(sp.instagram);
      if (sp.website.trim()) row.website = httpUrl(sp.website);
      if (sp.photo.trim()) row.photo = sp.photo.trim();
      rows.push(row);
    }
  }
  return rows;
}

/** Problema que impede salvar: palestra com tema e sem ninguém, ou gente demais no total */
export function talksProblem(talks: TalkForm[]): 'needSpeaker' | 'tooMany' | null {
  if (talks.some((t) => t.topic.trim() && !t.speakers.some((sp) => sp.name.trim()))) return 'needSpeaker';
  if (talks.reduce((n, t) => n + t.speakers.filter((sp) => sp.name.trim()).length, 0) > MAX_SPEAKERS_TOTAL) return 'tooMany';
  return null;
}

export const countSpeakers = (talks: TalkForm[]) => talks.reduce((n, t) => n + t.speakers.length, 0);
