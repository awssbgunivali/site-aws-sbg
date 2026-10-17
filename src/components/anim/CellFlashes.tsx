import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useGrid } from '../grid/gridContext';

const COLORS = ['#AD5CFF', '#FF57E9', '#42B4FF', '#00E582', '#FF9900'];

interface Flash {
  id: number;
  x: number;
  y: number;
  color: string;
}

// Células da grade que acendem e apagam em cores da paleta, atrás do conteúdo.
// Precisa ser o primeiro filho da GridSection para ficar por baixo das células.
const CellFlashes = ({ every = 550, opacity = 0.35 }: { every?: number; opacity?: number }) => {
  const reduce = useReducedMotion();
  const { cols, cell } = useGrid();
  const ref = useRef<HTMLDivElement>(null);
  const [flashes, setFlashes] = useState<Flash[]>([]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || !visible) return;
    let id = 0;
    const timer = setInterval(() => {
      if (document.hidden || !ref.current) return;
      const rows = Math.floor(ref.current.offsetHeight / cell);
      const flash = {
        id: id++,
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      };
      setFlashes((prev) => [...prev.slice(-6), flash]);
    }, every);
    return () => clearInterval(timer);
  }, [reduce, visible, cols, cell, every]);

  if (reduce) return null;

  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
      <AnimatePresence>
        {flashes.map((f) => (
          <motion.div
            key={f.id}
            className="absolute"
            style={{ left: f.x * cell, top: f.y * cell, width: cell, height: cell, backgroundColor: f.color }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, opacity, 0] }}
            transition={{ duration: 2.2, times: [0, 0.3, 1] }}
            onAnimationComplete={() => setFlashes((prev) => prev.filter((p) => p.id !== f.id))}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

export default CellFlashes;
