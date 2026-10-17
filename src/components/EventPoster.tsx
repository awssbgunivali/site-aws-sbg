import { useI18n } from '../i18n/context';
import { eventDate } from '../lib/eventDate';

// Arte do evento no estilo do kit do AWS Builder Center. A grade interna usa o
// mesmo --cell da página, então as linhas do pôster continuam as da seção.
// Padrão e cor saem do título: cada evento tem sempre a mesma arte.
const PALETTE = ['#FF57E9', '#00E582', '#AD5CFF', '#42B4FF', '#FF9900'];

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Escadinha de blocos ancorada no canto superior direito (coordenadas em células)
function staircase(seed: number) {
  const big = 1 + (seed % 2); // bloco grande de 1x1 ou 2x2
  const cells = [{ r: 0, t: 0, s: big }];
  let r = big;
  let t = big;
  for (let i = 0; i < 2; i++) {
    cells.push({ r, t, s: 1 });
    r += 1;
    t += 1;
  }
  if (seed % 3 === 0) cells.push({ r: 0, t: t + 1, s: 1 });
  return cells;
}

interface EventPosterProps {
  title: string;
  date: string;
  location?: string;
  className?: string;
  // Versão para miniaturas: só o título
  compact?: boolean;
}

const EventPoster = ({ title, date, location, className = '', compact = false }: EventPosterProps) => {
  const { t } = useI18n();
  const seed = hash(title);
  const color = PALETTE[seed % PALETTE.length];
  const d = eventDate(date);
  const when = `${d.toLocaleDateString(t.locale)} | ${d.toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' })}`;

  return (
    <div className={`relative w-full h-full overflow-hidden t-dark grid-lines ${className}`}>
      {staircase(seed).slice(0, compact ? 1 : undefined).map((b, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            right: `calc(var(--cell) * ${b.r})`,
            top: `calc(var(--cell) * ${b.t})`,
            width: `calc(var(--cell) * ${b.s})`,
            height: `calc(var(--cell) * ${b.s})`,
            backgroundColor: color,
          }}
        />
      ))}

      <div className="absolute inset-0 flex flex-col justify-end p-[calc(var(--cell)*0.35)] font-mono text-white">
        {/* Texto só nas células livres à esquerda da escadinha */}
        <div style={{ maxWidth: compact ? 'max(50%, calc(100% - var(--cell) * 2.2))' : 'calc(100% - var(--cell) * 4.2)' }}>
          <p className={`leading-snug line-clamp-3 ${compact ? 'text-sm' : 'text-lg md:text-xl'}`}>{title}</p>
          {!compact && (
            <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed">
              {location && <>{location}<br /></>}
              {when}
            </p>
          )}
        </div>
        {compact && <p className="mt-2 text-[10px] text-muted-foreground">{when.split(' |')[0]}</p>}
      </div>
    </div>
  );
};

export default EventPoster;
