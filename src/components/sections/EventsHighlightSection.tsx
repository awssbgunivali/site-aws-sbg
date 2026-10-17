import { useEffect, useState } from 'react';
import { Link } from '../../groups/GroupLink';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import SectionIntro from '../grid/SectionIntro';
import { Block, Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import EventPoster from '../EventPoster';
import Lines from '../../i18n/Lines';
import { useI18n } from '../../i18n/context';
import { supabase } from '../../lib/supabase';
import { useGroup } from '../../groups/context';
import { eventDate, isPastEvent } from '../../lib/eventDate';

const px = 'px-[calc(var(--cell)*0.3)]';

interface EventItem {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
}


// Carrossel com os próximos eventos (e os últimos, se não houver próximos); a lista completa fica em /eventos
const EventsHighlightSection = () => {
  const { t } = useI18n();
  const h = t.home;
  const { group } = useGroup();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    supabase
      .from('events')
      .select('id, title, description, date, location')
      .eq('group_id', group.id)
      .eq('is_hidden', false)
      .order('date', { ascending: true })
      .then(({ data }) => {
        if (!data) return;
        const now = new Date();
        const upcoming = data.filter((e) => !isPastEvent(e.date, now));
        const past = data.filter((e) => isPastEvent(e.date, now)).reverse();
        setEvents([...upcoming, ...past].slice(0, 5));
      });
  }, [group.id]);

  const event = events[index];
  const isPast = event ? isPastEvent(event.date) : false;
  const go = (delta: number) => setIndex((index + delta + events.length) % events.length);

  return (
    <GridSection theme="pink" id="eventos" className="overflow-hidden">
      <SectionIntro c={[1, 2, 3]} s={[8, 12, 14]} eyebrow={h.eventsEyebrow} eyebrowClass="text-ink" title={<Lines text={h.eventsTitle} />} />
      <Spacer />

      {!event ? (
        <>
          <Cell c={[1, 2, 3]} s={[8, 14, 12]} panel reveal={0} className="t-light" innerClassName="p-[calc(var(--cell)*0.5)]">
            <p className="title mb-2">{h.eventsSoon}</p>
            <p className="text-muted">{h.eventsSoonDesc}</p>
          </Cell>
          <Cell c={[1, 2, 15]} s={[8, 6, 5]} rows={1}>
            <Link to="/eventos" className="gbtn gbtn-ink w-full">{h.seeAgenda} <ArrowRight size={16} /></Link>
          </Cell>
        </>
      ) : (
        <>
          <Cell c={[1, 2, 3]} s={[8, 14, 10]} rows={[5, 7, 6]} reveal={0} className="shadow-[inset_1px_1px_0_#2f3742]">
            <AnimatePresence mode="wait">
              <motion.div key={event.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0">
                <EventPoster title={event.title} date={event.date} location={event.location} />
              </motion.div>
            </AnimatePresence>
          </Cell>

          <Cell c={[1, 2, 13]} s={[8, 14, 10]} panel reveal={0.15} className="t-light">
            <AnimatePresence mode="wait">
              <motion.div key={event.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
                <div className={`h-[var(--cell)] flex items-center gap-3 ${px} shadow-[inset_0_-1px_0_var(--line)]`}>
                  <span className={`badge shrink-0 ${isPast ? 'bg-ink text-white' : 'bg-mint text-ink'}`}>{isPast ? h.closedBadge : h.openBadge}</span>
                  <span className="label text-muted truncate">
                    {eventDate(event.date).toLocaleDateString(t.locale, { day: '2-digit', month: 'long', year: 'numeric' })}
                  </span>
                </div>
                <SnapBox className="p-[calc(var(--cell)*0.3)] pb-[calc(var(--cell)*0.5)]">
                  <h3 className="display !text-[calc(var(--cell)*0.5)] !leading-tight mb-4">{event.title}</h3>
                  {event.location && (
                    <p className="flex items-center gap-2 text-sm text-muted mb-3"><MapPin size={14} /> {event.location}</p>
                  )}
                  <p className="text-muted leading-relaxed line-clamp-4">{event.description}</p>
                </SnapBox>
              </motion.div>
            </AnimatePresence>
          </Cell>

          {events.length > 1 && (
            <>
              <Cell c={[1, 2, 3]} s={1} rows={1} className="bg-ink text-white">
                <button onClick={() => go(-1)} aria-label={h.prevEvent} className="cell-btn hover:bg-primary hover:text-ink"><ArrowLeft size={18} /></button>
              </Cell>
              <Cell c={[2, 3, 4]} s={1} rows={1} className="bg-ink text-white shadow-[inset_1px_0_0_#2f3742]">
                <button onClick={() => go(1)} aria-label={h.nextEvent} className="cell-btn hover:bg-primary hover:text-ink"><ArrowRight size={18} /></button>
              </Cell>
              <Cell c={[3, 4, 5]} s={[6, 6, 8]} rows={1}>
                <div className={`h-full flex items-center gap-2 ${px}`}>
                  {events.map((e, i) => (
                    <button
                      key={e.id}
                      onClick={() => setIndex(i)}
                      aria-label={`${h.goToEvent} ${i + 1}`}
                      aria-current={i === index}
                      className="group flex h-6 min-w-6 items-center justify-center"
                    >
                      <span className={`block h-2 transition-all ${i === index ? 'w-8 bg-ink' : 'w-2 bg-ink/35 group-hover:bg-ink/60'}`} />
                    </button>
                  ))}
                </div>
              </Cell>
            </>
          )}
          <Cell c={[1, 10, 17]} s={[8, 6, 6]} rows={1}>
            <Link to="/eventos" className="gbtn gbtn-ink w-full">
              {isPast ? h.seeAgenda : h.register} <ArrowRight size={16} />
            </Link>
          </Cell>
        </>
      )}

      <Block x={[0, 14, 21]} y={1} w={2} h={2} show={[false, true, true]} delay={0.1} className="bg-paper" />
      <Block x={[0, 13, 20]} y={3} w={1} h={1} show={[false, true, true]} delay={0.25} className="bg-paper" />
    </GridSection>
  );
};

export default EventsHighlightSection;
