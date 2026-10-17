import { describe, expect, it } from 'vitest';
import { eventDate, eventHasTime, fromFormFields, isPastEvent, toFormFields } from './eventDate';

describe('eventDate', () => {
  it('meia-noite UTC (formato antigo, só a data) volta para o dia certo no fuso local', () => {
    const d = eventDate('2026-10-15T00:00:00Z');
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 9, 15]);
    expect(eventHasTime('2026-10-15T00:00:00Z')).toBe(false);
  });

  it('formulário: sem hora salva só a data, e lê de volta igual', () => {
    const iso = fromFormFields('2026-10-15', '');
    expect(toFormFields(iso)).toEqual({ date: '2026-10-15', time: '' });
    const withTime = fromFormFields('2026-10-15', '19:30');
    expect(toFormFields(withTime)).toEqual({ date: '2026-10-15', time: '19:30' });
  });

  it('sem horário o evento vale até o fim do dia', () => {
    const iso = fromFormFields('2026-10-15', '');
    expect(isPastEvent(iso, new Date(2026, 9, 15, 20, 0))).toBe(false);
    expect(isPastEvent(iso, new Date(2026, 9, 16, 0, 1))).toBe(true);
  });
});
