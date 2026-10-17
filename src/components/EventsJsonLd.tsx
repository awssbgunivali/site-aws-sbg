import { eventDate } from '../lib/eventDate';

interface JsonLdEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  meetup_url?: string;
}

/**
 * Dados estruturados (schema.org/Event) dos próximos eventos, para o Google mostrar data e local nos resultados.
 * É um bloco de dados (não executa), então não esbarra na CSP de scripts.
 */
const EventsJsonLd = ({ events, organizer, eventsUrl }: { events: JsonLdEvent[]; organizer: string; eventsUrl: string }) => {
  if (!events.length) return null;
  const origin = window.location.origin;
  const data = events.map((e) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    description: e.description?.slice(0, 500),
    startDate: eventDate(e.date).toISOString(),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: e.location, address: e.location },
    organizer: { '@type': 'Organization', name: organizer, url: origin },
    isAccessibleForFree: true,
    url: e.meetup_url || eventsUrl,
  }));
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
};

export default EventsJsonLd;
