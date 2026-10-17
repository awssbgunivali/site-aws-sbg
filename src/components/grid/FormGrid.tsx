import type { ReactNode } from 'react';
import { spanCells, usePanelCols, type FieldSpan } from './formSpans';
import { SnapBox } from './Grid';

export type { FieldSpan };

/**
 * Formulários na grade: os painéis do site ocupam 20 colunas no desktop, 14 no tablet e 8 no celular
 * (Cell c=[1,2,3] s=[8,14,20]). Cada campo ocupa células inteiras: o rótulo numa linha de 1 célula e o campo
 * (1 célula de altura) logo abaixo, com as bordas em cima das linhas da grade.
 */
export const FormGrid = ({ children, className = '' }: { children: ReactNode; className?: string }) => {
  const panelCols = usePanelCols();
  return (
    <div className={`grid ${className}`} style={{ gridTemplateColumns: `repeat(${panelCols}, minmax(0, 1fr))` }}>
      {children}
    </div>
  );
};

/** Um campo: rótulo (1 célula de altura), o controle e, se houver, uma dica embaixo */
export const FormCell = ({ span = 'full', label, htmlFor, hint, children }: {
  span?: FieldSpan;
  label?: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
}) => {
  const panelCols = usePanelCols();
  return (
    <div className="min-w-0 flex flex-col" style={{ gridColumn: `span ${spanCells(span, panelCols)}` }}>
      {label !== undefined && (
        <label htmlFor={htmlFor} className="field-label !mb-0 h-[var(--cell)] flex items-end pb-2 px-[calc(var(--cell)*0.3)]">{label}</label>
      )}
      {children}
      {hint && <SnapBox className="px-[calc(var(--cell)*0.3)] py-2"><p className="text-xs text-muted">{hint}</p></SnapBox>}
    </div>
  );
};

/** Texto de apoio numa faixa da largura toda, com a altura em células inteiras */
export const FormNote = ({ children }: { children: ReactNode }) => (
  <div style={{ gridColumn: '1 / -1' }}>
    <SnapBox className="px-[calc(var(--cell)*0.3)] py-3"><div className="text-xs text-muted">{children}</div></SnapBox>
  </div>
);
