import { useEffect, useState } from 'react';
import { CalendarDays, Info, MapPin, Mic, Ticket } from 'lucide-react';
import LinkButton from '../LinkButton';
import { Block, Cell, GridSection, SnapBox, Spacer } from '../grid/Grid';
import CellFlashes from '../anim/CellFlashes';
import SbgIcon from '../SbgIcon';
import { useI18n } from '../../i18n/context';
import { safeUrl } from '../../lib/safeUrl';
import { useStudentDay, type StudentDay } from '../../lib/studentDay';
import { useGroup } from '../../groups/context';

const px = 'px-[calc(var(--cell)*0.3)]';

/** Contagem regressiva, atualizada a cada 30s (só quando a data tem dia) */
function useCountdown(target: Date | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [target]);
  if (!target) return null;
  const diff = target.getTime() - now;
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
  };
}

// Destaque do AWS Student Community Day. Aparece quando há um evento do tipo "Student Community
// Day" cadastrado no painel (próximo, ainda não realizado); ver lib/studentDay.ts.
// `scd`: quando a página já buscou o destaque (Home do grupo), evita buscar de novo.
const StudentDaySection = ({ scd: given }: { scd?: StudentDay | null }) => {
  const { t } = useI18n();
  const h = t.home;
  const { group } = useGroup();
  const fetched = useStudentDay(given === undefined ? group.id : null);
  const scd = given === undefined ? fetched : given;
  const countdown = useCountdown(scd?.hasDay ? scd.when : null);
  if (!scd) return null;

  const hasDay = scd.hasDay;
  const dateLabel = new Intl.DateTimeFormat(t.locale, hasDay
    ? { day: '2-digit', month: 'long', year: 'numeric' }
    : { month: 'long', year: 'numeric' }).format(scd.when);

  return (
    <GridSection theme="dark" id="student-community-day" className="overflow-hidden">
      <CellFlashes every={700} opacity={0.3} />

      <Cell c={[1, 2, 3]} s={[8, 14, 14]} reveal={0} textPanel="roomy" innerClassName={px}>
        <div className="h-[var(--cell)] flex items-center gap-3">
          <span className="badge bg-magenta text-ink">{h.scdEyebrow}</span>
          <SbgIcon className="w-5 h-5 text-primary" />
        </div>
        <SnapBox>
          <h2 className="display-xl">{h.scdTitle}</h2>
        </SnapBox>
        <div className="h-[var(--cell)] flex items-center">
          <span className="display !text-[calc(var(--cell)*0.5)] text-magenta">{group.short_name} · {scd.year}</span>
        </div>
        <SnapBox className="pt-2 pb-4">
          <p className="text-muted text-base md:text-lg leading-relaxed max-w-2xl">{scd.description || h.scdText}</p>
        </SnapBox>
      </Cell>

      <Spacer show={[true, true, false]} />

      {/* Data e local */}
      <Cell c={[1, 2, 3]} s={[8, 7, 6]} rows={1} panel reveal={0.1}>
        <div className={`h-full flex items-center gap-3 ${px}`}>
          <CalendarDays size={18} className="text-magenta shrink-0" />
          <span className="label text-muted shrink-0">{h.scdDate}</span>
          <span className="font-mono text-sm truncate">{dateLabel}</span>
        </div>
      </Cell>
      <Cell c={[1, 9, 9]} s={[8, 7, 8]} rows={1} panel reveal={0.15}>
        <div className={`h-full flex items-center gap-3 ${px}`}>
          <MapPin size={18} className="text-magenta shrink-0" />
          <span className="label text-muted shrink-0">{h.scdPlace}</span>
          <span className="font-mono text-sm truncate">{scd.place || h.scdPlaceSoon}</span>
        </div>
      </Cell>

      {/* Contagem regressiva (quando houver dia definido e a data ainda não passou) */}
      {countdown && (
        <Cell c={[1, 2, 3]} s={[8, 14, 14]} rows={[2, 2, 2]} reveal={0.2} className="bg-magenta text-ink">
          <div className={`absolute inset-0 flex flex-wrap items-center content-center gap-x-[calc(var(--cell)*0.5)] gap-y-1 ${px}`}>
            <span className="eyebrow w-full sm:w-auto">{h.scdCountdown}</span>
            {([
              [countdown.days, h.scdDays],
              [countdown.hours, h.scdHours],
              [countdown.minutes, h.scdMinutes],
            ] as const).map(([n, unit]) => (
              <span key={unit} className="flex items-baseline gap-1.5">
                <span className="display-xl !text-[calc(var(--cell)*0.8)] !leading-none">{String(n).padStart(2, '0')}</span>
                <span className="label">{unit}</span>
              </span>
            ))}
          </div>
        </Cell>
      )}

      <Spacer />

      {/* Ingresso e Call for Papers do evento */}
      <Cell c={[1, 2, 3]} s={[8, 7, 7]} rows={1} reveal={0.25}>
        <LinkButton href={safeUrl(scd.ticketsUrl) ?? ''} label={h.scdTickets} soon={h.soon} variant="gbtn-primary" icon={<Ticket size={16} />} />
      </Cell>
      <Cell c={[1, 9, 10]} s={[8, 7, 7]} rows={1} reveal={0.3}>
        <LinkButton href={safeUrl(scd.callForPapersUrl) ?? ''} label={h.scdCfp} soon={h.soon} variant="gbtn-line" icon={<Mic size={16} />} />
      </Cell>

      {scd.provisional && (
        <Cell c={[1, 2, 3]} s={[8, 14, 14]} textPanel innerClassName={`${px} py-3`}>
          <p className="text-xs text-muted flex gap-2"><Info size={14} className="shrink-0 mt-px" /> {h.scdProvisional}</p>
        </Cell>
      )}

      {/* Decoração: escadinha rosa */}
      <Block x={[0, 0, 19]} y={[0, 0, 2]} w={[0, 0, 4]} h={[0, 0, 4]} show={[false, false, true]} delay={0.2} className="bg-magenta" />
      <Block x={[0, 0, 18]} y={[0, 0, 6]} w={1} h={1} show={[false, false, true]} delay={0.35} className="bg-magenta" />
      <Block x={[0, 0, 17]} y={[0, 0, 7]} w={1} h={1} show={[false, false, true]} delay={0.5} className="bg-primary" />
      <Block x={[0, 14, 0]} y={[0, 1, 0]} w={2} h={2} show={[false, true, false]} delay={0.2} className="bg-magenta" />
      <Block x={[7, 0, 0]} y={0} w={1} h={1} fromBottom show={[true, false, false]} delay={0.2} className="bg-magenta" />
      <Block x={[6, 0, 0]} y={1} w={1} h={1} fromBottom show={[true, false, false]} delay={0.35} className="bg-magenta" />
    </GridSection>
  );
};

export default StudentDaySection;
