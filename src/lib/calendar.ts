import { eventDate, eventHasTime } from './eventDate';

// "Adicionar ao calendário": arquivo .ics (Apple, Outlook, Google, qualquer app) e link direto do Google Agenda.
// Evento sem horário cadastrado vira evento de dia inteiro; com horário, dura 2 horas.

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string | null;
  date: string;
  location?: string | null;
  url?: string | null;
  /** Quem organiza (nome do grupo): aparece no identificador do calendário */
  organizer?: string;
  /** Domínio do site, usado no identificador único do evento (padrão: o do navegador) */
  domain?: string;
}

const DEFAULT_HOURS = 2;
const pad = (n: number) => String(n).padStart(2, '0');

/** 20261015T220000Z */
const utc = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
/** 20261015 (dia inteiro, no fuso local) */
const day = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;

/** Início e fim do evento; `allDay` quando não há horário (o fim de dia inteiro é o dia seguinte, como o formato exige) */
export function eventSpan(iso: string) {
  const start = eventDate(iso);
  if (!eventHasTime(iso)) return { start, end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1), allDay: true };
  return { start, end: new Date(start.getTime() + DEFAULT_HOURS * 3600_000), allDay: false };
}

/** Texto de um campo do .ics: barra, vírgula, ponto e vírgula e quebras de linha precisam de escape */
const esc = (text: string) => text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Linhas com mais de 75 bytes continuam na seguinte, começando com um espaço (RFC 5545) */
function fold(line: string) {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  for (const ch of line) {
    if (bytes.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ch; } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function buildIcs(event: CalendarEvent, now = new Date()) {
  const { start, end, allDay } = eventSpan(event.date);
  const description = [event.description?.trim(), event.url].filter(Boolean).join('\n\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${(event.organizer ?? 'AWS Student Builder Groups').replace(/[\r\n/]+/g, ' ')}//Eventos//PT`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@${event.domain ?? (typeof location !== 'undefined' ? location.hostname : 'localhost')}`,
    `DTSTAMP:${utc(now)}`,
    allDay ? `DTSTART;VALUE=DATE:${day(start)}` : `DTSTART:${utc(start)}`,
    allDay ? `DTEND;VALUE=DATE:${day(end)}` : `DTEND:${utc(end)}`,
    `SUMMARY:${esc(event.title)}`,
    description && `DESCRIPTION:${esc(description)}`,
    event.location && `LOCATION:${esc(event.location)}`,
    event.url && `URL:${event.url}`,
    // Lembrete 1 hora antes (só para evento com horário)
    ...(allDay ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(event.title)}`, 'TRIGGER:-PT1H', 'END:VALARM']),
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean) as string[];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

export function googleCalendarUrl(event: CalendarEvent) {
  const { start, end, allDay } = eventSpan(event.date);
  const dates = allDay ? `${day(start)}/${day(end)}` : `${utc(start)}/${utc(end)}`;
  const params = new URLSearchParams({ action: 'TEMPLATE', text: event.title, dates });
  const details = [event.description?.trim(), event.url].filter(Boolean).join('\n\n');
  if (details) params.set('details', details);
  if (event.location) params.set('location', event.location);
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Baixa o .ics no navegador */
export function downloadIcs(event: CalendarEvent) {
  const blob = new Blob([buildIcs(event)], { type: 'text/calendar;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = `${event.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'evento'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
