import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Check, MapPin, Mic, Minus, Monitor, Plus } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import { useI18n } from '../../i18n/context';
import { supabase } from '../../lib/supabase';
import { fetchSpeakerProfiles, type EventPerson, type EventTalk, type SpeakerProfile } from '../../lib/eventSpeakers';
import { buildTimeline, type SiteEvent } from '../../lib/timeline';
import SpeakerLinks from '../SpeakerLinks';
import { useGroup } from '../../groups/context';
import { featureOn } from '../../groups/config';

const px = 'px-[calc(var(--cell)*0.3)]';

type TimelineStatus = 'done' | 'next' | 'soon';

/** 'AAAA', 'AAAA-MM' ou 'AAAA-MM-DD' -> Date ao meio-dia local */
const parseTimelineDate = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12);
};

/**
 * Colunas da linha do tempo: 3 por linha no desktop e 2 no tablet (6 e 7 células de largura).
 * Linhas incompletas no fim ficam centralizadas.
 */
const timelineCols = (i: number, total: number): { c: [number, number, number]; s: [number, number, number] } => {
  const centered = (perRow: number, width: number, first: number) => {
    const inRow = i % perRow;
    const rowCount = Math.min(perRow, total - (i - inRow));
    const start = first + Math.floor(((perRow - rowCount) * width) / 2);
    return rowCount === perRow ? first + inRow * width : start + inRow * width;
  };
  return { c: [1, centered(2, 7, 2), centered(3, 6, 4)], s: [8, 7, 6] };
};

/** Foto quadrada do palestrante (sem foto confirmada: as iniciais num quadrado escuro) */
const SpeakerPhoto = ({ speaker }: { speaker: EventPerson }) => {
  const initials = speaker.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return speaker.photo ? (
    <img src={speaker.photo} alt="" loading="lazy" className="w-9 h-9 shrink-0 object-cover" />
  ) : (
    <span aria-hidden="true" className="w-9 h-9 shrink-0 bg-ink text-white flex items-center justify-center font-mono text-[0.7rem]">{initials}</span>
  );
};

/**
 * Palestras recolhidas atrás de um botão, para os cards terem alturas parecidas.
 * O botão fica preso na base do card (acima do link do Meetup), alinhado entre os cards
 * da mesma linha; a lista abre acima dele, no fluxo, e o card cresce.
 */
const TimelineTalks = ({ talks, hasLink }: { talks: EventTalk[]; hasLink: boolean }) => {
  const { t } = useI18n();
  const h = t.home;
  const [open, setOpen] = useState(false);

  return (
    <>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`overflow-hidden ${px} space-y-3`}
          >
            {talks.map((talk, i) => (
              <li key={`${talk.topic}-${i}`} className={`pl-3 shadow-[inset_2px_0_0_var(--fg)] ${i === talks.length - 1 ? 'mb-4' : ''}`}>
                {talk.topic && <p className="text-xs sm:text-[0.8rem] font-medium leading-snug">“{talk.topic}”</p>}
                {talk.people.map((speaker) => (
                  <div key={speaker.name} className="mt-2 flex items-center gap-2.5 text-xs leading-snug">
                    <SpeakerPhoto speaker={speaker} />
                    <p className="min-w-0">
                      <span className="font-semibold">{speaker.name}</span>
                      {speaker.role && <span className="block text-muted text-[0.7rem]">{speaker.role}</span>}
                      <SpeakerLinks name={speaker.name} links={speaker.links} className="-ml-1.5" />
                    </p>
                  </div>
                ))}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
      <div className="h-[var(--cell)]" />
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`absolute inset-x-0 h-[var(--cell)] flex items-stretch text-left shadow-[inset_0_1px_0_var(--line)] hover:bg-[var(--bg-hover)] transition-colors ${
          hasLink ? 'bottom-[var(--cell)]' : 'bottom-0'
        }`}
      >
        <span className={`flex-1 self-center flex items-center gap-2 ${px} label !text-xs sm:!text-sm`}>
          <Mic size={13} /> {h.timelineTalks} ({talks.length})
        </span>
        <span className={`w-[var(--cell)] shrink-0 flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] ${open ? 'bg-ink text-white' : ''}`}>
          {open ? <Minus size={16} /> : <Plus size={16} />}
        </span>
      </button>
    </>
  );
};

// Linha do tempo do grupo: o marco de fundação + os eventos cadastrados (lib/timeline.ts)
const TimelineSection = () => {
  const { t, lang } = useI18n();
  const h = t.home;
  const { group } = useGroup();
  const [events, setEvents] = useState<SiteEvent[]>([]);
  const [profiles, setProfiles] = useState<Map<string, SpeakerProfile>>(new Map());

  useEffect(() => {
    supabase
      .from('events')
      .select('id, title, description, date, location, meetup_url, speakers')
      .eq('group_id', group.id)
      .eq('is_hidden', false)
      .order('date', { ascending: true })
      .then(({ data }) => setEvents((data as SiteEvent[]) ?? []));
    fetchSpeakerProfiles(group.id).then(setProfiles);
  }, [group.id]);

  const timeline = useMemo(
    () => buildTimeline(events, lang, { year: group.founded_year, title: h.timelineFounded.title, desc: h.timelineFounded.desc }, profiles),
    [events, lang, group.founded_year, h.timelineFounded, profiles],
  );
  const modeLabel = { online: h.timelineOnline, hybrid: h.timelineHybrid, inPerson: h.timelineInPerson };
  const now = new Date();
  const thisMonth = now.getFullYear() * 12 + now.getMonth();

  // Mês já passado (ou dia já passado, quando a data tem dia) = realizado
  const isDone = (value: string) => {
    const date = parseTimelineDate(value);
    const month = date.getFullYear() * 12 + date.getMonth();
    return value.length > 7 ? date < now : month < thisMonth;
  };
  const nextIndex = timeline.findIndex((entry) => !isDone(entry.date));
  const status = (i: number): TimelineStatus => (i < nextIndex || nextIndex === -1 ? 'done' : i === nextIndex ? 'next' : 'soon');

  const label = (value: string) =>
    new Intl.DateTimeFormat(t.locale, value.length > 7
      ? { day: '2-digit', month: '2-digit', year: 'numeric' }
      : value.length === 4
        ? { year: 'numeric' }
        : { month: 'short', year: 'numeric' }).format(parseTimelineDate(value));

  if (!featureOn(group, 'timeline')) return null;

  return (
    <GridSection theme="sky" id="linha-do-tempo">
      <SectionIntro c={[1, 2, 3]} s={[8, 14, 18]} eyebrow={h.timelineEyebrow} eyebrowClass="text-ink" title={h.timelineTitle} subtitle={h.timelineSubtitle} />
      <Spacer />
      {timeline.map((entry, i) => {
        const st = status(i);
        return (
          <Cell key={entry.key} {...timelineCols(i, timeline.length)} panel reveal={(i % 3) * 0.08} className={st === 'soon' ? 'opacity-70' : ''}>
            <div
              className={`h-[var(--cell)] flex items-center justify-between ${
                st === 'done' ? 'bg-ink text-white' : st === 'next' ? 'bg-magenta text-ink' : 'shadow-[inset_0_-1px_0_var(--line)]'
              }`}
            >
              <span className={`${px} font-mono text-xs sm:text-sm whitespace-nowrap truncate min-w-0`}>{label(entry.date)}</span>
              <span className={`w-[var(--cell)] h-full shrink-0 flex items-center justify-center ${st === 'done' ? 'shadow-[inset_1px_0_0_#2f3742]' : 'shadow-[inset_1px_0_0_var(--line)]'}`}>
                {st === 'done' && <Check size={16} className="text-mint" />}
                {st === 'next' && <span className="w-3 h-3 bg-ink animate-pulse" />}
                {st === 'soon' && <span className="w-3 h-3 border-2 border-current opacity-60" />}
              </span>
            </div>
            <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}>
              <p className="eyebrow !text-[0.65rem] !tracking-[0.15em] mb-2 opacity-80">
                {st === 'done' ? h.timelineDone : st === 'next' ? h.timelineNext : h.timelineSoon}
              </p>
              <h3 className="title !text-sm sm:!text-base mb-1.5">{entry.title}</h3>
              <p className="text-xs sm:text-sm text-muted leading-relaxed">{entry.desc}</p>
              {(entry.mode || entry.place) && (
                <p className="flex items-start gap-1.5 text-xs text-muted mt-3">
                  {entry.mode === 'online' ? <Monitor size={13} className="shrink-0 mt-px" /> : <MapPin size={13} className="shrink-0 mt-px" />}
                  <span>
                    {/* Sem repetir quando o local cadastrado é o próprio formato ("Online · Online") */}
                    {[entry.mode && modeLabel[entry.mode], entry.place]
                      .filter((v, j, all): v is string => !!v && all.findIndex((o) => o?.toLowerCase() === v.toLowerCase()) === j)
                      .join(' · ')}
                  </span>
                </p>
              )}
            </SnapBox>

            {entry.talks && entry.talks.length > 0 && <TimelineTalks talks={entry.talks} hasLink={!!entry.url} />}

            {/* Link do evento preso na base do card */}
            {entry.url && (
              <>
                <div className="h-[var(--cell)]" />
                <a href={entry.url} target="_blank" rel="noreferrer" className="gbtn gbtn-line absolute bottom-0 inset-x-0 !text-xs sm:!text-sm">
                  {h.timelineMeetupLink} <ArrowUpRight size={14} />
                </a>
              </>
            )}
          </Cell>
        );
      })}
    </GridSection>
  );
};

export default TimelineSection;
