import { useLayoutEffect, useState, type ReactNode } from 'react';
import { GridContext, type GridMetrics } from './gridContext';

// Mesmos breakpoints do index.css
const BREAKPOINTS = [
  { query: '(min-width: 1280px)', cols: 24 },
  { query: '(min-width: 768px)', cols: 16 },
];

function measure(): GridMetrics {
  const match = BREAKPOINTS.find((b) => window.matchMedia(b.query).matches);
  const cols = match ? match.cols : 8;
  // clientWidth exclui a barra de rolagem, então cols * cell = largura real da página
  return { cols, cell: document.documentElement.clientWidth / cols };
}

export function GridProvider({ children }: { children: ReactNode }) {
  const [metrics, setMetrics] = useState<GridMetrics>(measure);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const m = measure();
      root.style.setProperty('--cols', String(m.cols));
      root.style.setProperty('--cell', `${m.cell}px`);
      setMetrics((prev) => (prev.cols === m.cols && prev.cell === m.cell ? prev : m));
    };
    update();
    // Observa o <html> para pegar também o aparecimento da barra de rolagem
    const ro = new ResizeObserver(update);
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  return <GridContext.Provider value={metrics}>{children}</GridContext.Provider>;
}
