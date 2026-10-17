import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2, Wand2 } from 'lucide-react';
import LocalizedField from './LocalizedField';
import { useGroupsText } from '../i18n/groups';
import type { LocalizedText } from '../groups/types';

export type FieldKind = 'text' | 'number' | 'loc' | 'locLong';
export interface FieldSpec { key: string; kind: FieldKind }
type Item = Record<string, unknown>;

const emptyOf = (schema: FieldSpec[]): Item =>
  Object.fromEntries(schema.map((f) => [f.key, f.kind === 'number' ? 0 : f.kind === 'text' ? '' : { pt: '', en: '', es: '' }]));

const asLoc = (v: unknown): Required<LocalizedText> => {
  const o = (v ?? {}) as LocalizedText;
  return { pt: o.pt ?? '', en: o.en ?? '', es: o.es ?? '' };
};

/**
 * Lista editável de itens do programa (números, pilares, benefícios, FAQ). Vazia = o site usa os textos padrão.
 * Cada campo pode ser texto, número ou texto traduzível (PT/EN/ES em abas).
 */
const ProgramListEditor = ({ title, schema, items, onChange, defaults, max = 12 }: {
  title: string;
  schema: FieldSpec[];
  items: Item[];
  onChange: (items: Item[]) => void;
  defaults: () => Item[];
  max?: number;
}) => {
  const p = useGroupsText().platformAdmin;
  const fields = p.fields as Record<string, string>;
  const set = (i: number, key: string, value: unknown) => onChange(items.map((it, j) => (j === i ? { ...it, [key]: value } : it)));
  const move = (i: number, d: number) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  return (
    <details className="border border-[var(--line)]">
      <summary className="cursor-pointer select-none px-3 py-2.5 flex items-center justify-between gap-3">
        <span className="text-sm font-medium">{title}</span>
        <span className="label !text-xs text-muted">{items.length ? p.items.replace('{n}', String(items.length)) : p.usingDefault}</span>
      </summary>
      <div className="p-3 space-y-3 shadow-[inset_0_1px_0_var(--line)]">
        {items.length === 0 ? (
          <button type="button" onClick={() => onChange(defaults())} className="gbtn gbtn-line !justify-center"><Wand2 size={16} /> {p.loadDefaults}</button>
        ) : (
          <button type="button" onClick={() => onChange([])} className="text-xs text-muted hover:text-magenta-strong inline-flex items-center gap-1"><RotateCcw size={12} /> {p.useDefaults}</button>
        )}
        {items.map((item, i) => (
          <div key={i} className="border border-[var(--line)] p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="label !text-xs text-muted">#{i + 1}</span>
              <span className="flex">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={p.up} className="w-8 h-8 flex items-center justify-center disabled:opacity-30 hover:bg-[var(--bg-hover)]"><ArrowUp size={14} /></button>
                <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={p.down} className="w-8 h-8 flex items-center justify-center disabled:opacity-30 hover:bg-[var(--bg-hover)]"><ArrowDown size={14} /></button>
                <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={p.remove} className="w-8 h-8 flex items-center justify-center text-muted hover:text-magenta-strong"><Trash2 size={14} /></button>
              </span>
            </div>
            <div className="grid md:grid-cols-3 gap-3">
              {schema.map((f) => {
                const label = fields[f.key] ?? f.key;
                if (f.kind === 'loc' || f.kind === 'locLong') {
                  return (
                    <div key={f.key} className="md:col-span-3">
                      <LocalizedField label={label} value={asLoc(item[f.key])} onChange={(v) => set(i, f.key, v)} rows={f.kind === 'locLong' ? 3 : 0} max={f.kind === 'locLong' ? 800 : 160} />
                    </div>
                  );
                }
                return (
                  <div key={f.key}>
                    <label className="field-label">{label}</label>
                    <input
                      className="field"
                      type={f.kind === 'number' ? 'number' : 'text'}
                      maxLength={40}
                      value={String(item[f.key] ?? '')}
                      onChange={(e) => set(i, f.key, f.kind === 'number' ? Number(e.target.value) : e.target.value)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {items.length > 0 && items.length < max && (
          <button type="button" onClick={() => onChange([...items, emptyOf(schema)])} className="gbtn gbtn-line !justify-center"><Plus size={16} /> {p.add}</button>
        )}
      </div>
    </details>
  );
};

export default ProgramListEditor;
