// Datas de evento (events.date). O formulário antigo salvava só o dia, como meia-noite UTC —
// que no Brasil vira 21h do dia ANTERIOR. Aqui, meia-noite UTC ou meia-noite local contam como
// "só a data" (horário não informado) e voltam para o dia certo.

const isUtcMidnight = (d: Date) => d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0;
const isLocalMidnight = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0;

/** Data do evento no fuso local, corrigindo o formato antigo (só a data) */
export function eventDate(iso: string): Date {
  const d = new Date(iso);
  if (isUtcMidnight(d) && !isLocalMidnight(d)) return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return d;
}

/** O evento tem horário cadastrado? */
export const eventHasTime = (iso: string) => !isLocalMidnight(eventDate(iso));

/** Já passou? Sem horário, o evento vale até o fim do dia */
export function isPastEvent(iso: string, now = new Date()) {
  const d = eventDate(iso);
  if (eventHasTime(iso)) return d < now;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59) < now;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Valores para os campos <input type="date"> e <input type="time"> do formulário */
export function toFormFields(iso?: string | null) {
  if (!iso) return { date: '', time: '' };
  const d = eventDate(iso);
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: eventHasTime(iso) ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '',
  };
}

/** Campos do formulário -> ISO. Sem horário, salva meia-noite local ("só a data") */
export function fromFormFields(date: string, time: string) {
  return new Date(`${date}T${time || '00:00'}:00`).toISOString();
}
