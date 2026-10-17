import { describe, expect, it } from 'vitest';
import { buildIcs, eventSpan, googleCalendarUrl } from './calendar';

const base = { domain: 'exemplo.org', organizer: 'AWS SBG Exemplo', id: 'e1', title: 'Meetup, AWS; Exemplo', description: 'Linha 1\nLinha 2', location: 'Campus Exemplo' };
const now = new Date('2026-10-01T12:00:00Z');

describe('eventSpan', () => {
  it('com horário dura 2 horas', () => {
    const { start, end, allDay } = eventSpan('2026-10-15T22:00:00Z');
    expect(allDay).toBe(false);
    expect(end.getTime() - start.getTime()).toBe(2 * 3600_000);
  });

  it('só a data (meia-noite local) vira dia inteiro, terminando no dia seguinte', () => {
    const iso = new Date(2026, 9, 15).toISOString();
    const { start, end, allDay } = eventSpan(iso);
    expect(allDay).toBe(true);
    expect(end.getDate() - start.getDate()).toBe(1);
  });
});

describe('buildIcs', () => {
  const ics = buildIcs({ ...base, date: '2026-10-15T22:00:00Z', url: 'https://meetup.com/x' }, now);

  it('é um calendário válido, com quebras CRLF', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20261015T220000Z');
    expect(ics).toContain('DTEND:20261016T000000Z');
    expect(ics).toContain('UID:e1@exemplo.org');
  });

  it('escapa vírgula, ponto e vírgula e quebra de linha', () => {
    expect(ics).toContain('SUMMARY:Meetup\\, AWS\\; Exemplo');
    expect(ics).toContain('Linha 1\\nLinha 2');
  });

  it('nenhuma linha passa de 75 bytes', () => {
    const long = buildIcs({ ...base, title: 'x'.repeat(200), date: '2026-10-15T22:00:00Z' }, now);
    long.split('\r\n').forEach((l) => expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75));
  });

  it('tem lembrete só quando há horário', () => {
    expect(ics).toContain('BEGIN:VALARM');
    expect(buildIcs({ ...base, date: new Date(2026, 9, 15).toISOString() }, now)).not.toContain('VALARM');
  });
});

describe('googleCalendarUrl', () => {
  it('leva título, datas e local', () => {
    const u = new URL(googleCalendarUrl({ ...base, date: '2026-10-15T22:00:00Z' }));
    expect(u.hostname).toBe('calendar.google.com');
    expect(u.searchParams.get('dates')).toBe('20261015T220000Z/20261016T000000Z');
    expect(u.searchParams.get('text')).toBe(base.title);
    expect(u.searchParams.get('location')).toBe('Campus Exemplo');
  });
});
