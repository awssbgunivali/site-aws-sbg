import { useLayoutEffect, useRef, useState } from 'react';
import { useGrid } from './gridContext';

/**
 * Mede a altura natural de um elemento e devolve o próximo múltiplo da célula. O ref vai no
 * conteúdo (que não deve ser esticado) e a altura arredondada, como minHeight, em quem o envolve,
 * para que tudo o que vem depois continue em cima das linhas da grade.
 */
export function useCellSnap<T extends HTMLElement = HTMLDivElement>(enabled = true) {
  const { cell } = useGrid();
  const ref = useRef<T>(null);
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const update = () => setHeight(Math.max(1, Math.ceil((el.offsetHeight - 0.5) / cell)) * cell);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cell, enabled]);

  return [ref, height] as const;
}

/**
 * Como useCellSnap, mas para a LARGURA: mede a largura natural do conteúdo (que deve estar em `w-fit`) e devolve
 * o próximo múltiplo da célula. Usado nos painéis de texto, que ocupam só as células que o texto precisa.
 */
export function useCellSnapWidth<T extends HTMLElement = HTMLDivElement>(enabled = true) {
  const { cell } = useGrid();
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number>();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const update = () => setWidth(Math.max(1, Math.ceil((el.offsetWidth - 0.5) / cell)) * cell);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cell, enabled]);

  return [ref, width] as const;
}
