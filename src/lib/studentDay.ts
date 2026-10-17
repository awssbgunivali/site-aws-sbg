import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { eventDate, eventHasTime, isPastEvent } from './eventDate';

// Destaque do AWS Student Community Day (Home e Eventos). Vem do próximo evento cadastrado no
// painel do grupo com o tipo "Student Community Day"; sem nenhum, o destaque não aparece.
// Assim, criar o evento no painel já liga o destaque, com data, local e links.

export type EventKind = 'meetup' | 'scd';

export interface StudentDay {
  /** Data/hora do evento (para o rótulo e a contagem regressiva) */
  when: Date;
  /** false = só o mês */
  hasDay: boolean;
  place: string;
  description: string;
  ticketsUrl: string;
  callForPapersUrl: string;
  provisional: boolean;
  year: number;
  /** Dias que faltam (calculado ao buscar) */
  daysLeft: number;
}

interface ScdRow {
  date: string;
  location: string | null;
  description: string | null;
  meetup_url: string | null;
  cfp_url: string | null;
}

/** groupId nulo = não busca (quem chama já tem o destaque em mãos) */
export function useStudentDay(groupId: string | null) {
  const [data, setData] = useState<StudentDay | null>(null);

  useEffect(() => {
    if (!groupId) return undefined;
    let cancelled = false;
    supabase
      .from('events')
      .select('date, location, description, meetup_url, cfp_url')
      .eq('group_id', groupId)
      .eq('kind', 'scd')
      .order('date', { ascending: true })
      .then(({ data: rows, error }) => {
        if (cancelled || error) return;
        const next = ((rows ?? []) as ScdRow[]).find((r) => !isPastEvent(r.date));
        if (!next) return;
        const hasTime = eventHasTime(next.date);
        const when = eventDate(next.date);
        if (!hasTime) when.setHours(9, 0, 0, 0);
        setData({
          when,
          hasDay: true,
          place: next.location ?? '',
          description: next.description ?? '',
          ticketsUrl: next.meetup_url ?? '',
          callForPapersUrl: next.cfp_url ?? '',
          provisional: false,
          year: when.getFullYear(),
          daysLeft: Math.max(0, Math.ceil((when.getTime() - Date.now()) / 86_400_000)),
        });
      });
    return () => { cancelled = true; };
  }, [groupId]);

  return data;
}
