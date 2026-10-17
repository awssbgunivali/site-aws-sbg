import type { ReactNode } from 'react';
import { SnapBox } from './Grid';

// Peças das listas dentro dos painéis, sempre em células inteiras: assim as linhas separadoras e os botões
// caem em cima das linhas da grade, e o painel não termina com sobra em branco.

/** Texto de uma linha da lista: ocupa o espaço que sobrar e tem altura de 1 ou mais células */
export const RowText = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`flex-1 min-w-0 ${className}`}>
    <SnapBox className="px-[calc(var(--cell)*0.3)] py-2 min-h-[var(--cell)] flex flex-col justify-center">{children}</SnapBox>
  </div>
);

/** Faixa de título de um grupo de itens (ex.: categoria), com 1 célula de altura */
export const RowLabel = ({ children }: { children: ReactNode }) => (
  <p className="h-[var(--cell)] flex items-center px-[calc(var(--cell)*0.3)] label !text-[0.65rem] uppercase tracking-widest text-muted shadow-[inset_0_1px_0_var(--line)]">
    {children}
  </p>
);

/** Texto de apoio na largura toda do painel, com altura em células inteiras */
export const PanelNote = ({ children, line = false }: { children: ReactNode; line?: boolean }) => (
  <div className={line ? 'shadow-[inset_0_1px_0_var(--line)]' : ''}>
    <SnapBox className="px-[calc(var(--cell)*0.3)] py-3"><div className="text-xs text-muted">{children}</div></SnapBox>
  </div>
);
