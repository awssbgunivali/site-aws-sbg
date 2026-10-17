import type { Lang } from '../i18n/context';
import { eventDate } from './eventDate';
import { eventTalks, ymd, type EventSpeakerRow, type EventTalk, type SpeakerProfile } from './eventSpeakers';

// Linha do tempo do "Sobre": o marco de fundação do grupo (ano cadastrado nas configurações) + os
// eventos cadastrados no painel do grupo. Assim ela acompanha a tela de Eventos sozinha.

export interface SiteEvent {
  id: string;
  title: string;
  description: string | null;
  date: string;
  location: string | null;
  meetup_url?: string | null;
  speakers?: EventSpeakerRow[] | null;
}

export interface TimelineItem {
  key: string;
  /** 'AAAA-MM' (só o mês) ou 'AAAA-MM-DD' */
  date: string;
  title: string;
  desc: string;
  mode?: 'online' | 'hybrid' | 'inPerson';
  place?: string;
  url?: string;
  talks: EventTalk[];
}

/** Descrição curta para o card: até ~180 caracteres, cortando numa palavra */
function short(text: string, max = 180) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, t.lastIndexOf(' ', max))}…`;
}

export function buildTimeline(
  events: SiteEvent[],
  lang: Lang,
  founded: { year: number | null; title: string; desc: string },
  profiles?: Map<string, SpeakerProfile>,
): TimelineItem[] {
  const list: TimelineItem[] = [];
  if (founded.year) {
    list.push({ key: 'founded', date: String(founded.year), title: founded.title, desc: founded.desc, talks: [] });
  }
  for (const ev of events) {
    list.push({
      key: `ev-${ev.id}`,
      date: ymd(eventDate(ev.date)),
      title: ev.title?.trim() ?? '',
      desc: ev.description?.trim() ? short(ev.description) : '',
      place: ev.location?.trim() || undefined,
      url: ev.meetup_url?.trim() || undefined,
      talks: eventTalks({ date: ev.date, speakers: ev.speakers }, lang, profiles),
    });
  }
  // 'AAAA' (só o ano) vem antes dos eventos do mesmo ano
  return list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
