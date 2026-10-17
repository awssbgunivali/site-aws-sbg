import { useGrid } from './gridContext';

// Largura dos painéis em células: 20 no desktop, 14 no tablet e 8 no celular (Cell c=[1,2,3] s=[8,14,20]).
export const usePanelCols = () => {
  const { cols } = useGrid();
  return cols === 24 ? 20 : cols === 16 ? 14 : 8;
};

export type FieldSpan = 'full' | 'half' | 'quarter' | 'threeQuarters';

/** Quantas células o campo ocupa em cada largura de painel (no celular, sempre a linha toda) */
export const spanCells = (span: FieldSpan, panelCols: number) => {
  if (panelCols === 8 || span === 'full') return panelCols;
  if (span === 'half') return panelCols / 2;
  if (panelCols === 14) return 7; // quarter e threeQuarters viram metade no tablet
  return span === 'quarter' ? 5 : 15;
};

