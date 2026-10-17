import { Check } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { sponsorLogoUrl, type SponsorRow } from '../lib/sponsors';

// Escolhe quais apoiadores e patrocinadores participam do evento. A ordem do clique é a ordem de exibição.
const EventSponsorsPicker = ({ options, value, onChange }: { options: SponsorRow[]; value: string[]; onChange: (ids: string[]) => void }) => {
  const { t } = useI18n();
  const d = t.dashboard;
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="group" aria-label={d.fieldSponsors}>
      {options.map((sp) => {
        const on = value.includes(sp.id);
        return (
          <button
            key={sp.id}
            type="button"
            onClick={() => toggle(sp.id)}
            aria-pressed={on}
            className={`relative flex items-center gap-2 p-2 text-left border transition-colors ${on ? 'border-primary bg-primary/10' : 'border-[var(--line)] hover:bg-[var(--bg-hover)]'} ${sp.active ? '' : 'opacity-60'}`}
          >
            <span className="w-12 h-9 shrink-0 flex items-center justify-center p-1" style={{ backgroundColor: sp.logo_bg ?? '#ffffff' }}>
              <img src={sponsorLogoUrl(sp.logo)} alt="" className="max-w-full max-h-full object-contain" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium truncate">{sp.name}</span>
              <span className="block label !text-[0.65rem] text-muted truncate">{sp.tier === 'principal' ? d.sponsors.tierPrincipalShort : d.sponsors.tierSupportShort}{!sp.active && ` · ${d.sponsors.hidden}`}</span>
            </span>
            {on && <span className="absolute top-1 right-1 w-5 h-5 flex items-center justify-center bg-primary text-ink"><Check size={12} /></span>}
          </button>
        );
      })}
    </div>
  );
};

export default EventSponsorsPicker;
