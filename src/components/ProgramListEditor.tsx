import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2, Wand2 } from 'lucide-react';
import LocalizedField from './LocalizedField';
import { FormCell, FormGrid } from './grid/FormGrid';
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
    <details className="shadow-[inset_0_1px_0_var(--line)] group/list">
      <summary className="cursor-pointer select-none h-[var(--cell)] px-[calc(var(--cell)*0.3)] flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)]">
        <span className="text-sm font-medium">{title}</span>
        <span className="label !text-xs text-muted">{items.length ? p.items.replace('{n}', String(items.length)) : p.usingDefault}</span>
      </summary>
      <div className="flex shadow-[inset_0_1px_0_var(--line)]">
        {items.length === 0 ? (
          <button type="button" onClick={() => onChange(defaults())} className="gbtn gbtn-cell w-[calc(var(--cell)*6)] max-w-full"><span className="truncate">{p.loadDefaults}</span> <Wand2 size={16} /></button>
        ) : (
          <button type="button" onClick={() => onChange([])} className="gbtn gbtn-cell w-[calc(var(--cell)*5)] max-w-full"><span className="truncate">{p.useDefaults}</span> <RotateCcw size={16} /></button>
        )}
      </div>
      {items.map((item, i) => (
        <div key={i} className="shadow-[inset_0_1px_0_var(--line)]">
          <div className="flex items-stretch h-[var(--cell)]">
            <span className="flex-1 self-center px-[calc(var(--cell)*0.3)] label !text-xs text-muted">#{i + 1}</span>
            <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={p.up} className="w-[var(--cell)] flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] disabled:opacity-30 hover:bg-[var(--bg-hover)]"><ArrowUp size={14} /></button>
            <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={p.down} className="w-[var(--cell)] flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] disabled:opacity-30 hover:bg-[var(--bg-hover)]"><ArrowDown size={14} /></button>
            <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={p.remove} className="w-[var(--cell)] flex items-center justify-center text-muted shadow-[inset_1px_0_0_var(--line)] hover:text-magenta-strong"><Trash2 size={14} /></button>
          </div>
          <FormGrid>
            {schema.map((f) => {
              const label = fields[f.key] ?? f.key;
              if (f.kind === 'loc' || f.kind === 'locLong') {
                return (
                  <FormCell key={f.key}>
                    <LocalizedField label={label} value={asLoc(item[f.key])} onChange={(v) => set(i, f.key, v)} rows={f.kind === 'locLong' ? 3 : 0} max={f.kind === 'locLong' ? 800 : 160} />
                  </FormCell>
                );
              }
              return (
                <FormCell key={f.key} span="quarter" label={label}>
                  <input
                    className="field"
                    type={f.kind === 'number' ? 'number' : 'text'}
                    maxLength={40}
                    aria-label={label}
                    value={String(item[f.key] ?? '')}
                    onChange={(e) => set(i, f.key, f.kind === 'number' ? Number(e.target.value) : e.target.value)}
                  />
                </FormCell>
              );
            })}
          </FormGrid>
        </div>
      ))}
      {items.length > 0 && items.length < max && (
        <div className="flex shadow-[inset_0_1px_0_var(--line)]">
          <button type="button" onClick={() => onChange([...items, emptyOf(schema)])} className="gbtn gbtn-cell w-[calc(var(--cell)*3)]">{p.add} <Plus size={16} /></button>
        </div>
      )}
    </details>
  );
};

export default ProgramListEditor;
