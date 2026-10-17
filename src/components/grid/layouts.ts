/** Quatro cards lado a lado no desktop, 2x2 no tablet e empilhados no celular */
export const quad = (i: number) => ({ c: [1, 2 + (i % 2) * 7, 3 + i * 5] as [number, number, number], s: [8, 7, 5] as [number, number, number] });
