import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar as CalendarIcon, CalendarPlus, MapPin, Clock, CheckCircle, Loader2, Play, X, ArrowUpRight, User } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

import Header from '../components/Header';
import Footer from '../components/Footer';
import { eventTalks, fetchSpeakerProfiles, type EventSpeakerRow, type SpeakerProfile } from '../lib/eventSpeakers';
import PageHero from '../components/PageHero';
import SpeakerLinks from '../components/SpeakerLinks';
import SectionIntro from '../components/grid/SectionIntro';
import StudentDaySection from '../components/sections/StudentDaySection';
import CallForPapersSection from '../components/sections/CallForPapersSection';
import { useI18n, type Lang } from '../i18n/context';
import { Link as RouterLink } from 'react-router-dom';
import { useGroupBase, useGroupOptional } from '../groups/context';
import { useGroupsText } from '../i18n/groups';
import { memberAreaEnabled } from '../groups/config';
import { safeUrl, youtubeEmbedUrl } from '../lib/safeUrl';
import { downloadIcs, googleCalendarUrl } from '../lib/calendar';
import { eventDate, eventHasTime, isPastEvent as eventIsPast } from '../lib/eventDate';
import { Cell, GridSection, SnapBox, Spacer } from '../components/grid/Grid';
import type { Dict } from '../i18n/pt';
import type { Sponsor } from '../data/community';
import { fetchSponsorRows, toSponsor } from '../lib/sponsors';
import { usePlatform } from '../platform/context';
import EventsJsonLd from '../components/EventsJsonLd';

const px = 'px-[calc(var(--cell)*0.3)]';

/** Dados do grupo que organiza o evento (só vêm na lista de eventos de todos os grupos) */
interface EventGroup {
  slug: string;
  short_name: string;
  name: string;
  socials: Record<string, string>;
  features: { member_area?: boolean };
}

interface Event {
  id: string;
  group?: EventGroup;
  title: string;
  description: string;
  date: string;
  location: string;
  meetup_url?: string;
  video_url?: string;
  speakers?: EventSpeakerRow[];
  agenda?: string | null;
  kind?: string | null;
  sponsor_ids?: string[] | null;
  is_hidden?: boolean;
}


// Um evento: informações, palestras (com a foto pequena de quem apresentou) e ação
// (futuro: inscrever/Meetup · passado: ver gravação/finalizado).
// Usado tanto na lista de próximos quanto na retrospectiva por ano, abaixo.
const EventCard = ({
  event,
  t,
  lang,
  profiles,
  sponsors,
  isRegistered,
  submitting,
  onRegister,
  onWatch,
}: {
  event: Event;
  t: Dict;
  lang: Lang;
  profiles: Map<string, SpeakerProfile>;
  sponsors: Map<string, Sponsor & { id: string }>;
  isRegistered: boolean;
  submitting: boolean;
  onRegister: (id: string) => void;
  onWatch: (url: string) => void;
}) => {
  const a = t.agenda;
  const own = useGroupOptional();
  const ownBase = useGroupBase();
  const group = event.group ?? own;
  const MEMBER_AREA_ENABLED = group ? memberAreaEnabled(group) : false;
  const MEETUP_URL = group?.socials?.meetup ?? '';
  const isPastEvent = eventIsPast(event.date);
  const when = eventDate(event.date);
  // Palestras e fotos: do cadastro do evento ou, nos meetups antigos, da linha do tempo
  const talks = eventTalks(event, lang, profiles);
  // Programação cadastrada no painel ("19:00 - Abertura")
  const schedule = (event.agenda || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(' - ');
    return i === -1 ? { time: '', desc: l } : { time: l.slice(0, i), desc: l.slice(i + 3) };
  });
  const hasSide = talks.length > 0 || schedule.length > 0;
  // Apoiadores vinculados ao evento (um removido ou escondido no painel simplesmente some)
  const eventSponsors = (event.sponsor_ids ?? []).map((id) => sponsors.get(id)).filter((sp): sp is Sponsor & { id: string } => !!sp);
  // Programação ("19:00 - Abertura"): 1 célula de título e meia célula por item; com número ímpar de
  // itens, uma meia célula vazia no fim para o bloco terminar numa linha da grade.
  const agenda = (topLine: boolean) => (
    <>
      <p className={`h-[var(--cell)] flex items-center ${px} label !text-xs uppercase tracking-widest text-muted ${topLine ? 'shadow-[inset_0_1px_0_var(--line)]' : ''}`}>{a.scheduleLabel}</p>
      <ul>
        {schedule.map((it, i) => (
          <li key={i} className="h-[calc(var(--cell)*0.5)] flex items-stretch shadow-[inset_0_1px_0_var(--line)] text-sm">
            <span className="w-[calc(var(--cell)*1.5)] shrink-0 flex items-center px-3 font-mono text-xs shadow-[inset_-1px_0_0_var(--line)]">{it.time}</span>
            <span className={`flex-1 min-w-0 self-center ${px} truncate`}>{it.desc}</span>
          </li>
        ))}
        {schedule.length % 2 === 1 && <li aria-hidden="true" className="h-[calc(var(--cell)*0.5)] shadow-[inset_0_1px_0_var(--line)]" />}
      </ul>
    </>
  );
  // Só http(s): nada de "javascript:" em href/iframe. Vídeo do YouTube abre no modal; outro link abre em nova aba.
  const meetupUrl = safeUrl(event.meetup_url);
  const calendarEvent = { id: event.id, title: event.title, description: event.description, date: event.date, location: event.location, url: meetupUrl || `${window.location.origin}${event.group ? `/${event.group.slug}` : ownBase ?? ''}/eventos`, organizer: group && 'name' in group ? group.name : 'AWS Student Builder Groups' };
  const videoUrl = safeUrl(event.video_url);
  const embedUrl = youtubeEmbedUrl(videoUrl);

  return (
    <>
      {/* Card na largura toda. Barra de cima: status, data e local. Corpo em duas colunas: título e
          descrição à esquerda; palestras (foto quadrada numa célula da grade) ou a programação à
          direita — assim o card não sobra vazio do lado direito. */}
      <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel reveal={0.12}>
        <div className="shadow-[inset_0_-1px_0_var(--line)]">
        <SnapBox className="min-h-[var(--cell)] flex flex-wrap items-center gap-x-5 gap-y-2 px-[calc(var(--cell)*0.3)] py-2 text-sm text-muted">
          <span className={`badge ${isPastEvent ? 'bg-ink text-white' : 'bg-mint text-ink'}`}>
            {isPastEvent ? t.home.closedBadge : t.home.openBadge}
          </span>
          {event.group && (
            <RouterLink to={`/${event.group.slug}`} className="badge bg-primary text-ink hover:bg-ink hover:text-white transition-colors">{event.group.short_name}</RouterLink>
          )}
          {event.kind === 'scd' && <span className="badge bg-magenta text-ink">{t.dashboard.kinds.scd}</span>}
          {event.is_hidden && <span className="badge bg-ink text-white">{t.dashboard.hiddenBadge}</span>}
          <span className="flex items-center gap-1.5"><Clock size={15} /> {when.toLocaleDateString(t.locale)}{eventHasTime(event.date) && ` · ${when.toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' })}`}</span>
          <span className="flex items-center gap-1.5"><MapPin size={15} /> {event.location}</span>
        </SnapBox>
        </div>
        {/* Duas colunas. Esquerda: título, descrição e (com palestras) a programação. Direita: palestras,
            ou a programação quando não há palestras. Toda linha tem 1 célula de altura (ou meia, em pares). */}
        {/* No celular: descrição, palestras, programação. No computador: a descrição (linha 1) e a
            programação (linha 2, que sobra) na esquerda e as palestras na direita, ocupando as duas
            linhas; a linha 1 tem a altura da descrição (em células inteiras), então a programação
            começa sempre numa linha da grade. */}
        <div className={hasSide ? 'grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:grid-rows-[auto_1fr]' : ''}>
          <div className="min-w-0 md:col-start-1 md:row-start-1">
            <SnapBox className="p-[calc(var(--cell)*0.3)]">
              <h3 className="title !text-xl mb-3">{event.title}</h3>
              <p className="text-sm text-muted leading-relaxed max-w-3xl">{event.description}</p>
            </SnapBox>
          </div>
          {hasSide && (
            <div className="min-w-0 md:col-start-2 md:row-start-1 md:row-span-2 shadow-[inset_0_1px_0_var(--line)] md:shadow-[inset_1px_0_0_var(--line)]">
              {talks.length > 0 ? (
                <>
                    <p className={`h-[var(--cell)] flex items-center ${px} label !text-xs uppercase tracking-widest text-muted`}>{a.talksLabel}</p>
                    <ul>
                      {talks.map((tk, i) => (
                        // Toda palestra no mesmo formato: o tema numa célula e, embaixo, uma célula por
                        // pessoa (foto, nome com as redes e cargo), seja uma pessoa ou uma equipe.
                        <li key={i}>
                          {tk.topic && (
                            <p className={`h-[var(--cell)] flex items-center ${px} shadow-[inset_0_1px_0_var(--line)]`}>
                              <span className="text-sm font-semibold leading-tight line-clamp-2">{tk.topic}</span>
                            </p>
                          )}
                          <ul>
                            {tk.people.map((person) => (
                              <li key={person.name} className="h-[var(--cell)] flex items-stretch shadow-[inset_0_1px_0_var(--line)]">
                                {person.photo ? (
                                  <img src={person.photo} alt={person.name} loading="lazy" className="w-[var(--cell)] h-[var(--cell)] shrink-0 object-cover shadow-[inset_-1px_0_0_var(--line)]" />
                                ) : (
                                  <span className="w-[var(--cell)] h-[var(--cell)] shrink-0 flex items-center justify-center text-muted shadow-[inset_-1px_0_0_var(--line)]"><User size={16} /></span>
                                )}
                                <span className={`flex-1 min-w-0 self-center ${px} text-sm`}>
                                  {/* Nome com as redes (LinkedIn, GitHub, Instagram, site) ao lado; o cargo embaixo */}
                                  <span className="flex items-center gap-x-1 min-w-0">
                                    <span className="font-medium leading-tight truncate">{person.name}</span>
                                    <SpeakerLinks name={person.name} links={person.links} className="-my-1.5 shrink-0" />
                                  </span>
                                  {person.role && <span className="block text-muted text-xs leading-tight truncate">{person.role}</span>}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  </>
              ) : (
                agenda(false)
              )}
            </div>
          )}
          {talks.length > 0 && schedule.length > 0 && (
            <div className="min-w-0 md:col-start-1 md:row-start-2">{agenda(true)}</div>
          )}
        </div>
        {eventSponsors.length > 0 && (
          <div className="shadow-[inset_0_1px_0_var(--line)]">
            <p className={`h-[var(--cell)] flex items-center ${px} label !text-xs uppercase tracking-widest text-muted`}>{a.sponsorsLabel}</p>
            <ul className="flex flex-wrap">
              {eventSponsors.map((sp) => {
                const href = safeUrl(sp.url);
                const img = <img src={sp.logo} alt={sp.name} loading="lazy" className="max-w-[78%] max-h-[70%] object-contain" />;
                const cls = 'w-full h-full flex items-center justify-center';
                return (
                  <li key={sp.id} className="w-[calc(var(--cell)*2)] h-[var(--cell)] shadow-[inset_1px_1px_0_var(--line),inset_-1px_0_0_var(--line)]" style={{ backgroundColor: sp.logoBg ?? '#ffffff' }}>
                    {href ? <a href={href} target="_blank" rel="noreferrer" title={sp.name} className={cls}>{img}</a> : <span title={sp.name} className={cls}>{img}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <div className="flex flex-col md:flex-row justify-end shadow-[inset_0_1px_0_var(--line)]">
          {!isPastEvent && (
            <>
              <button type="button" onClick={() => downloadIcs(calendarEvent)} className="gbtn gbtn-cell w-full md:w-[calc(var(--cell)*5)]">
                {a.addToCalendar} <CalendarPlus size={16} />
              </button>
              <a href={googleCalendarUrl(calendarEvent)} target="_blank" rel="noreferrer" className="gbtn gbtn-cell w-full md:w-[calc(var(--cell)*4)]">
                {a.googleCalendar} <ArrowUpRight size={16} />
              </a>
            </>
          )}
          {isPastEvent ? (
            meetupUrl || videoUrl ? (
              <>
                {/* O vídeo costuma demorar a subir depois do evento, então nem sempre os dois links existem ao mesmo tempo */}
                {meetupUrl && (
                  <a href={meetupUrl} target="_blank" rel="noreferrer" className="gbtn gbtn-cell w-full md:w-[calc(var(--cell)*5)]">
                    {a.viewMeetup} <ArrowUpRight size={16} />
                  </a>
                )}
                {embedUrl ? (
                  <button onClick={() => onWatch(embedUrl)} className="gbtn gbtn-ink w-full md:w-[calc(var(--cell)*5)]">
                    {a.watch} <Play size={16} />
                  </button>
                ) : videoUrl && (
                  <a href={videoUrl} target="_blank" rel="noreferrer" className="gbtn gbtn-ink w-full md:w-[calc(var(--cell)*5)]">
                    {a.watch} <ArrowUpRight size={16} />
                  </a>
                )}
              </>
            ) : (
              <button disabled className="gbtn gbtn-cell w-full md:w-[calc(var(--cell)*5)]">
                {a.finished}
              </button>
            )
          ) : !MEMBER_AREA_ENABLED ? (
            // Área de membros desligada: a presença é confirmada no Meetup (o link do evento, com o genérico do grupo como reserva)
            (meetupUrl || MEETUP_URL) ? (
              <a href={meetupUrl || MEETUP_URL} target="_blank" rel="noreferrer" className="gbtn gbtn-primary w-full md:w-[calc(var(--cell)*5)]">
                {a.registerMeetup} <ArrowUpRight size={16} />
              </a>
            ) : null
          ) : (
            <button
              disabled={isRegistered || submitting}
              onClick={() => onRegister(event.id)}
              className={`gbtn w-full md:w-[calc(var(--cell)*5)] ${
                isRegistered ? 'bg-mint text-ink !opacity-100 !cursor-default' : 'gbtn-primary'
              }`}
            >
              {submitting ? (
                <Loader2 className="animate-spin mx-auto" size={18} />
              ) : isRegistered ? (
                <>{a.registered} <CheckCircle size={16} /></>
              ) : (
                <>{a.register} <CalendarIcon size={16} /></>
              )}
            </button>
          )}
        </div>
      </Cell>
    </>
  );
};

// Agenda (próximos + retrospectiva por ano). Dentro de um grupo: os eventos dele + Student Community Day e
// Call for Papers. Na rota /eventos: os eventos de todos os grupos, cada um com o selo do grupo.
const Eventos: React.FC = () => {
  const { t, lang } = useI18n();
  const a = t.agenda;
  const platform = usePlatform();
  const group = useGroupOptional();
  const base = useGroupBase();
  const groupId = group?.id ?? null;
  const pe = useGroupsText().program.events;
  const [events, setEvents] = useState<Event[]>([]);
  // Dados atuais dos palestrantes puxados de contas do site (nome, título e foto do perfil)
  const [speakerProfiles, setSpeakerProfiles] = useState<Map<string, SpeakerProfile>>(new Map());
  // Apoiadores cadastrados no painel, por id (para os cards dos eventos)
  const [sponsors, setSponsors] = useState<Map<string, Sponsor & { id: string }>>(new Map());
  const [loading, setLoading] = useState(true);
  const [userRegistrations, setUserRegistrations] = useState<string[]>([]);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  // Ano selecionado na retrospectiva; undefined = o mais recente, assim que os eventos chegam
  const [pastYear, setPastYear] = useState<number | undefined>(undefined);

  // Estados para o Modal de Vídeo
  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string | null>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  useEffect(() => {
    fetchEvents();
    fetchSpeakerProfiles(groupId).then(setSpeakerProfiles);
    fetchSponsorRows(groupId).then((rows) => setSponsors(new Map(rows.map(toSponsor).map((sp) => [sp.id, sp])))).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      // Sem grupo na rota (/eventos): eventos de todos os grupos ativos, cada um com o grupo que organiza
      const base = supabase.from('events');
      const { data: eventsData, error: eventsError } = await (groupId
        ? base.select('*').eq('group_id', groupId)
        : base.select('*, group:groups!inner(slug, short_name, name, socials, features)')
      )
        .eq('is_hidden', false)
        .order('date', { ascending: true });

      if (eventsError) throw eventsError;
      setEvents((eventsData as unknown as Event[]) || []);

      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: regData } = await supabase
          .from('registrations')
          .select('event_id')
          .eq('user_id', session.user.id);

        setUserRegistrations(regData?.map(r => r.event_id) || []);
      }
    } catch (error) {
      toast.error(a.toastLoadError, { description: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (eventId: string) => {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      toast.error(a.toastNeedLogin, { description: a.toastNeedLoginDesc });
      return;
    }

    setSubmittingId(eventId);
    try {
      const { error } = await supabase
        .from('registrations')
        .insert([{ user_id: session.user.id, event_id: eventId }]);

      if (error) {
        if (error.code === '23505') throw new Error(a.toastAlready);
        throw error;
      }

      toast.success(a.toastOk, { description: a.toastOkDesc });
      setUserRegistrations([...userRegistrations, eventId]);
    } catch (error) {
      toast.error(a.toastFail, { description: error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error) });
    } finally {
      setSubmittingId(null);
    }
  };

  const handleWatch = (url: string) => {
    setSelectedVideoUrl(url);
    setIsVideoModalOpen(true);
  };

  // Passados = data já passou; agrupados por ano, o mais recente primeiro (mesma ideia do
  // seletor de gestões da Equipe)
  const nowMs = Date.now();
  const upcoming = events.filter((e) => !eventIsPast(e.date, new Date(nowMs)));
  const past = events.filter((e) => eventIsPast(e.date, new Date(nowMs)));

  const pastByYear = new Map<number, Event[]>();
  past.forEach((e) => {
    const year = eventDate(e.date).getFullYear();
    if (!pastByYear.has(year)) pastByYear.set(year, []);
    pastByYear.get(year)!.push(e);
  });
  const pastYears = [...pastByYear.keys()].sort((x, y) => y - x);
  const selectedPastYear = pastYear !== undefined && pastByYear.has(pastYear) ? pastYear : pastYears[0];
  const pastEventsForYear = [...(pastByYear.get(selectedPastYear ?? -1) ?? [])].sort(
    (x, y) => new Date(y.date).getTime() - new Date(x.date).getTime(),
  );

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />

      <PageHero eyebrow={group ? a.eyebrow : pe.eyebrow} title={group ? a.title : pe.title} subtitle={group ? a.subtitle : pe.subtitle} accent="bg-mint" />
      <EventsJsonLd events={upcoming.filter((e) => !e.is_hidden)} organizer={group ? group.name : platform.fullName} eventsUrl={`${window.location.origin}${base ?? ''}/eventos`} />

      <GridSection theme="light" id="agenda">
        {loading ? (
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} rows={3}>
            <div className="h-full flex items-center justify-center"><Loader2 className="animate-spin text-primary-strong" size={32} /></div>
          </Cell>
        ) : upcoming.length > 0 ? (
          upcoming.map((event, index) => (
            <React.Fragment key={event.id}>
              {index > 0 && <Spacer />}
              <EventCard
                event={event}
                t={t}
                lang={lang}
                profiles={speakerProfiles}
                sponsors={sponsors}
                isRegistered={userRegistrations.includes(event.id)}
                submitting={submittingId === event.id}
                onRegister={handleRegister}
                onWatch={handleWatch}
              />
            </React.Fragment>
          ))
        ) : (
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel innerClassName="p-[calc(var(--cell)*0.5)]">
            <p className="title mb-2">{a.soonTitle}</p>
            <p className="text-muted">{a.soonText}</p>
          </Cell>
        )}
      </GridSection>

      {/* RETROSPECTIVA: eventos que já aconteceram, por ano (mesmo seletor da Equipe) */}
      {!loading && (
        <GridSection theme="dark" id="eventos-passados" className="overflow-hidden">
          <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={a.pastEyebrow} title={a.pastTitle} subtitle={a.pastSubtitle} />
          <Spacer />

          {pastYears.length > 0 ? (
            <>
              <Cell c={[1, 2, 3]} s={[8, 14, 20]} rows={1}>
                <div role="tablist" aria-label={a.pastPickYear} className="absolute inset-0 flex overflow-x-auto">
                  {pastYears.map((year) => {
                    const active = year === selectedPastYear;
                    return (
                      <button
                        key={year}
                        role="tab"
                        aria-selected={active}
                        onClick={() => setPastYear(year)}
                        className={`shrink-0 min-w-[calc(var(--cell)*4)] h-full flex items-center justify-center ${px} label !text-sm transition-colors shadow-[inset_1px_1px_0_var(--line)] ${
                          active ? 'bg-primary text-ink' : 'hover:bg-[var(--bg-hover)] hover:text-primary'
                        }`}
                      >
                        {year}
                      </button>
                    );
                  })}
                </div>
              </Cell>
              <Spacer />

              {pastEventsForYear.map((event, index) => (
                <React.Fragment key={event.id}>
                  {index > 0 && <Spacer />}
                  <EventCard
                    event={event}
                    t={t}
                    lang={lang}
                    profiles={speakerProfiles}
                sponsors={sponsors}
                    isRegistered={userRegistrations.includes(event.id)}
                    submitting={submittingId === event.id}
                    onRegister={handleRegister}
                    onWatch={handleWatch}
                  />
                </React.Fragment>
              ))}
            </>
          ) : (
            <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel innerClassName={`${px} py-6 flex items-center`}>
              <p className="text-muted">{a.pastEmpty}</p>
            </Cell>
          )}
        </GridSection>
      )}

      {/* Destaque do Student Community Day e chamada de palestrantes são de cada grupo */}
      {group && <StudentDaySection />}
      {group && <CallForPapersSection />}

      {/* MODAL DE VÍDEO */}
      <AnimatePresence>
        {isVideoModalOpen && selectedVideoUrl && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-12">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsVideoModalOpen(false)}
              className="absolute inset-0 bg-ink/95"
            />

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="relative w-full max-w-5xl z-10 t-dark"
            >
              <div className="flex justify-end">
                <button
                  onClick={() => setIsVideoModalOpen(false)}
                  className="gbtn gbtn-ink !h-12"
                >
                  {a.close} <X size={18} />
                </button>
              </div>
              <div className="w-full aspect-video bg-black border border-line">
                <iframe
                  src={selectedVideoUrl}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={a.videoTitle}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
};

export default Eventos;
