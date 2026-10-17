import { describe, expect, it } from 'vitest';
import { socialSpans } from './socialSpans';

describe('socialSpans', () => {
  it('fecha a linha de 4 células', () => {
    expect(socialSpans(4, 4)).toEqual([1, 1, 1, 1]);
    expect(socialSpans(3, 4)).toEqual([1, 1, 2]);
    expect(socialSpans(2, 4)).toEqual([2, 2]);
    expect(socialSpans(1, 4)).toEqual([4]);
  });
  it('no tablet (7 células) a sobra vai para os últimos', () => {
    expect(socialSpans(4, 7)).toEqual([1, 2, 2, 2]);
    expect(socialSpans(2, 7)).toEqual([3, 4]);
  });
  it('soma sempre a largura toda; sem redes, nada', () => {
    for (const n of [1, 2, 3, 4]) for (const c of [4, 7, 8]) expect(socialSpans(n, c).reduce((a, b) => a + b, 0)).toBe(c);
    expect(socialSpans(0, 4)).toEqual([]);
  });
});
