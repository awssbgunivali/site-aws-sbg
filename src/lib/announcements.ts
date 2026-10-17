import { supabase } from './supabase';
import { eventDate, eventHasTime } from './eventDate';
import { eventTalks, type EventSpeakerRow } from './eventSpeakers';
import type { Lang } from '../i18n/context';

// Comunicados por e-mail para os membros: o envio de verdade é a Edge Function send-announcement
// (SMTP nos secrets do Supabase, só líder e core team do grupo). O histórico fica em public.announcements.

export interface Announcement {
  id: string;
  subject: string;
  recipients: number;
  created_at: string;
}

export interface AnnouncementDraft {
  subject: string;
  message: string;
  link: string;
}

/** Quantas pessoas do grupo recebem (quem não desligou "Receber novidades"). null = não deu para contar */
export async function countRecipients(groupId: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('count_group_recipients', { g: groupId });
  if (error) return null;
  const row = (data as { with_news: number; total: number }[] | null)?.[0];
  return row ? Number(row.with_news) : 0;
}

export async function listAnnouncements(groupId: string): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('id, subject, recipients, created_at')
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .limit(5);
  return error ? [] : (data as Announcement[]) ?? [];
}

/** Envia (ou manda só um teste para quem está logado). Devolve quantas pessoas receberam. */
export async function sendAnnouncement(groupId: string, draft: AnnouncementDraft, test: boolean): Promise<number> {
  const { data, error } = await supabase.functions.invoke('send-announcement', {
    body: { group_id: groupId, subject: draft.subject, message: draft.message, link: draft.link, test },
  });
  if (error) {
    // A mensagem da função (ex.: SMTP não configurado) vem no corpo da resposta
    let message = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) message = (await ctx.json()).error ?? message;
    } catch {
      /* mantém a mensagem padrão */
    }
    throw new Error(message);
  }
  return (data as { sent: number }).sent;
}

export interface AnnounceableEvent {
  id: string;
  title: string;
  description?: string | null;
  date: string;
  location?: string | null;
  meetup_url?: string | null;
  kind?: string | null;
  speakers?: EventSpeakerRow[] | null;
}

// Textos do rascunho no idioma escolhido (o comunicado sai no idioma em que o líder está usando o painel)
const DRAFT = {
  pt: { locale: 'pt-BR', at: 'às', hello: 'Olá!', scd: 'O AWS Student Community Day está chegando', news: 'Temos evento novo', when: 'Quando', where: 'Onde', talks: 'Palestras', scdCta: 'Garanta sua vaga pelo link abaixo.', cta: 'Confirme sua presença pelo link abaixo. Até lá!', subject: 'Novo evento' },
  en: { locale: 'en-US', at: 'at', hello: 'Hi!', scd: 'AWS Student Community Day is coming', news: 'We have a new event', when: 'When', where: 'Where', talks: 'Talks', scdCta: 'Get your spot at the link below.', cta: 'Confirm your attendance at the link below. See you there!', subject: 'New event' },
  es: { locale: 'es-ES', at: 'a las', hello: '¡Hola!', scd: 'Se acerca el AWS Student Community Day', news: 'Tenemos un evento nuevo', when: 'Cuándo', where: 'Dónde', talks: 'Charlas', scdCta: 'Asegura tu lugar en el enlace de abajo.', cta: 'Confirma tu asistencia en el enlace de abajo. ¡Nos vemos!', subject: 'Nuevo evento' },
} as const;

/** Rascunho pronto para divulgar um evento (a pessoa revisa antes de enviar). `siteUrl` = endereço do grupo no site */
export function draftForEvent(ev: AnnounceableEvent, lang: Lang, siteUrl: string): AnnouncementDraft {
  const d = DRAFT[lang] ?? DRAFT.pt;
  /** "A", "A e B", "A, B e C" */
  const names = (list: string[]) => new Intl.ListFormat(d.locale, { style: 'long', type: 'conjunction' }).format(list);
  const when = eventDate(ev.date);
  const day = when.toLocaleDateString(d.locale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = eventHasTime(ev.date) ? `, ${d.at} ${when.toLocaleTimeString(d.locale, { hour: '2-digit', minute: '2-digit' })}` : '';
  const talks = eventTalks({ date: ev.date, speakers: ev.speakers }, lang)
    .map((tk) => `- ${[tk.topic, names(tk.people.map((p) => p.name))].filter(Boolean).join(': ')}`);
  const scd = ev.kind === 'scd';
  const lines = [
    d.hello,
    '',
    `${scd ? d.scd : d.news}: ${ev.title}.`,
    '',
    `${d.when}: ${day}${time}`,
    ev.location ? `${d.where}: ${ev.location}` : '',
    '',
    ev.description?.trim() ?? '',
    talks.length ? `\n${d.talks}:\n${talks.join('\n')}` : '',
    '',
    scd ? d.scdCta : d.cta,
  ];
  return {
    subject: scd ? `AWS Student Community Day: ${ev.title}` : `${d.subject}: ${ev.title}`,
    message: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    link: ev.meetup_url?.trim() || `${siteUrl}/eventos`,
  };
}

// ---------------------------------------------------------------- servidor de e-mail do grupo
// Cada grupo envia pelo próprio SMTP. A senha vai direto para o cofre do banco e nunca volta para o navegador.

export interface EmailSettings {
  smtp_host: string | null;
  smtp_port: number;
  smtp_user: string | null;
  from_email: string | null;
  from_name: string | null;
  configured: boolean;
}

export async function getEmailSettings(groupId: string): Promise<EmailSettings> {
  const { data, error } = await supabase.rpc('get_group_email_settings', { g: groupId });
  if (error) throw error;
  return (data as EmailSettings[])[0];
}

export async function saveEmailSettings(groupId: string, s: { host: string; port: number; user: string; pass: string; fromEmail: string; fromName: string }) {
  const { error } = await supabase.rpc('set_group_email_settings', {
    g: groupId,
    p_host: s.host,
    p_port: s.port,
    p_user: s.user,
    p_pass: s.pass,
    p_from_email: s.fromEmail,
    p_from_name: s.fromName,
  });
  if (error) throw error;
}

export async function clearEmailSettings(groupId: string) {
  const { error } = await supabase.rpc('clear_group_email_settings', { g: groupId });
  if (error) throw error;
}
