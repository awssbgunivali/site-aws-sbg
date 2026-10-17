/**
 * Largura (em células) de cada botão de rede social numa linha de `cols` células: a linha fica sempre
 * fechada, e as células que sobram vão para os últimos botões (ex.: 3 redes em 4 células = 1, 1, 2; 2 redes = 2, 2).
 */
export const socialSpans = (n: number, cols: number): number[] => {
  if (n <= 0) return [];
  const base = Math.max(1, Math.floor(cols / n));
  const extra = Math.max(0, cols - base * n);
  return Array.from({ length: n }, (_, i) => base + (i >= n - extra ? 1 : 0));
};

