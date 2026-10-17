import { describe, expect, it } from 'vitest';
import { tabSpans } from './tabSpans';

const sumRows = (spans: number[], total: number) => {
  // Agrupa em linhas que fecham exatamente `total` células
  const rows: number[] = [];
  let acc = 0;
  for (const s of spans) {
    acc += s;
    if (acc === total) { rows.push(acc); acc = 0; }
  }
  return { rows, leftover: acc };
};

describe('tabSpans', () => {
  it.each([[7, 20, 3], [4, 20, 3], [7, 14, 3], [4, 14, 3], [7, 8, 4], [1, 8, 4]])('%i abas em %i células: linhas inteiras', (n, total, min) => {
    const spans = tabSpans(n, total, min);
    expect(spans).toHaveLength(n);
    expect(spans.every((s) => Number.isInteger(s) && s >= min)).toBe(true);
    expect(sumRows(spans, total).leftover).toBe(0);
  });

  it('distribui por igual quando cabe numa linha', () => {
    expect(tabSpans(4, 20, 3)).toEqual([5, 5, 5, 5]);
  });
});
