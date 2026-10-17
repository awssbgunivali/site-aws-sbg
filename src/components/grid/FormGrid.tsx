import type { ReactNode } from 'react';
import { spanCells, usePanelCols, type FieldSpan } from './formSpans';
import { SnapBox } from './Grid';

export type { FieldSpan };

/**
 * Formulários na grade: os painéis do site ocupam 20 colunas no desktop, 14 no tablet e 8 no celular
 * (Cell c=[1,2,3] s=[8,14,20]). Cada campo ocupa células inteiras (largura e altura), com respiro por dentro.
 */
export const FormGrid = ({ children, className = '' }: { children: ReactNode; className?: string }) => {
  const panelCols = usePanelCols();
  return (
    <div className={`grid ${className}`} style={{ gridTemplateColumns: `repeat(${panelCols}, minmax(0, 1fr))` }}>
      {children}
    </div>
  );
};

/**
 * Um campo: ocupa células inteiras na largura e, na altura, o próximo múltiplo da célula. Por dentro tem respiro
 * (0,3 célula) dos lados e em cima, então campos vizinhos não ficam grudados e as bordas do bloco seguem a grade.
 */
export const FormCell = ({ span = 'full', label, htmlFor, hint, children }: {
  span?: FieldSpan;
  label?: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
}) => {
  const panelCols = usePanelCols();
  return (
    <div className="min-w-0" style={{ gridColumn: `span ${spanCells(span, panelCols)}` }}>
      <SnapBox className="px-[calc(var(--cell)*0.3)] pt-[calc(var(--cell)*0.3)] pb-[calc(var(--cell)*0.15)]">
        {label !== undefined && <label htmlFor={htmlFor} className="field-label">{label}</label>}
        {children}
        {hint && <p className="text-xs text-muted mt-1.5">{hint}</p>}
      </SnapBox>
    </div>
  );
};

/** Texto de apoio numa faixa da largura toda, com a altura em células inteiras */
export const FormNote = ({ children }: { children: ReactNode }) => (
  <div style={{ gridColumn: '1 / -1' }}>
    <SnapBox className="px-[calc(var(--cell)*0.3)] py-2"><div className="text-xs text-muted">{children}</div></SnapBox>
  </div>
);
