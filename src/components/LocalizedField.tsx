import { useState } from 'react';
import { LANGS, type Lang } from '../i18n/context';
import type { LocalizedText } from '../groups/types';

/**
 * Um texto em português, inglês e espanhol num campo só, com abas PT / EN / ES (um ponto marca os idiomas já
 * preenchidos). Só o português é obrigatório; sem tradução, o site mostra o português.
 * Na grade: a linha do rótulo tem 1 célula; o campo, 1 célula (texto curto) ou `rows` células (texto longo).
 */
const LocalizedField = ({ label, value, onChange, rows = 0, max }: { label: string; value: Required<LocalizedText>; onChange: (v: Required<LocalizedText>) => void; rows?: number; max: number }) => {
  const [active, setActive] = useState<Lang>('pt');
  const common = {
    'aria-label': `${label} (${active})`,
    className: 'field',
    value: value[active],
    maxLength: max,
    onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, [active]: e.target.value }),
  };
  // Texto longo: altura em células inteiras (2 a 4)
  const cells = Math.min(4, Math.max(2, Math.ceil(rows / 2)));
  return (
    <div>
      <div className="h-[var(--cell)] flex items-end justify-between gap-3 pb-2 pl-[calc(var(--cell)*0.3)]">
        <span className="field-label !mb-0">{label}</span>
        <div role="tablist" aria-label={label} className="flex shrink-0">
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={active === l}
              onClick={() => setActive(l)}
              className={`h-7 px-2.5 label !text-[0.7rem] uppercase flex items-center gap-1 shadow-[inset_0_0_0_1px_var(--line)] -ml-px first:ml-0 transition-colors ${active === l ? 'bg-ink text-white' : 'hover:bg-[var(--bg-hover)]'}`}
            >
              {l}
              {value[l].trim() && <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${active === l ? 'bg-mint' : 'bg-primary-strong'}`} />}
            </button>
          ))}
        </div>
      </div>
      {rows ? <textarea {...common} className="field resize-none block" style={{ height: `calc(var(--cell) * ${cells})` }} /> : <input {...common} />}
    </div>
  );
};

export default LocalizedField;
