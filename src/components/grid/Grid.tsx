import { type CSSProperties, type ElementType, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useCellSnap, useCellSnapWidth } from './useCellSnap';
import { useGrid } from './gridContext';

/** Valor por breakpoint: [celular (8 col), tablet (16 col), desktop (24 col)] ou um só para todos. */
export type R<T = number> = T | [T, T, T];

const bp = <T,>(v: R<T>): [T, T, T] => (Array.isArray(v) ? v : [v, v, v]);

function vars(name: string, v: R<number | string>) {
  const [sm, md, lg] = bp(v);
  return { [`--${name}-sm`]: sm, [`--${name}-md`]: md, [`--${name}-lg`]: lg } as CSSProperties;
}

const display = (show: R<boolean>, on = 'block') => {
  const [sm, md, lg] = bp(show);
  return vars('d', [sm ? on : 'none', md ? on : 'none', lg ? on : 'none']);
};

export type Theme = 'dark' | 'light' | 'pink' | 'green' | 'sky' | 'orange';

interface GridSectionProps {
  theme?: Theme;
  id?: string;
  pt?: R;
  pb?: R;
  className?: string;
  children: ReactNode;
  as?: ElementType;
}

/** Seção de largura total com a grade desenhada e colunas do tamanho da célula. */
export const GridSection = ({ theme = 'dark', id, pt = 2, pb = 2, className = '', children, as: Tag = 'section' }: GridSectionProps) => (
  <Tag id={id} className={`gsec grid-lines t-${theme} scroll-mt-[var(--cell)] ${className}`} style={{ ...vars('pt', pt), ...vars('pb', pb) }}>
    {children}
  </Tag>
);

interface CellProps {
  /** Coluna inicial (1-based) */
  c: R;
  /** Quantas colunas ocupa */
  s: R;
  /** Altura mínima em células (o conteúdo deve caber). Sem isso, a altura acompanha o conteúdo arredondada para cima. */
  rows?: R;
  show?: R<boolean>;
  /** Painel = células mescladas (fundo sólido com as bordas na grade) */
  panel?: boolean;
  /**
   * Painel só atrás do texto: a grade some onde há texto, num retângulo de células inteiras do tamanho do
   * conteúdo (largura e altura arredondadas para cima), alinhado à esquerda da célula. Com 'roomy' ganha 1 célula
   * a mais de altura (meia célula de folga em cima e embaixo), para blocos de título/linhas cujo texto encosta nas bordas.
   */
  textPanel?: boolean | 'roomy';
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  /** Anima a entrada ao aparecer na tela (valor = atraso em segundos). */
  reveal?: number;
  children?: ReactNode;
}

export const Cell = ({ c, s, rows, show = true, panel, textPanel, className = '', innerClassName = '', style, reveal, children }: CellProps) => {
  const [snapRef, snapHeight] = useCellSnap(rows === undefined);
  const { cell } = useGrid();
  const [widthRef, snapWidth] = useCellSnapWidth(Boolean(textPanel) && rows === undefined);
  const [rs, rm, rl] = rows === undefined ? [0, 0, 0] : bp(rows);

  const reduceMotion = useReducedMotion();
  const animate =
    reveal === undefined || reduceMotion
      ? {}
      : {
          // Sem clip-path/scale(0) no próprio elemento: o IntersectionObserver ignora alvos "invisíveis"
          initial: { opacity: 0, y: panel ? 28 : 16 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.1 },
          transition: { duration: 0.55, delay: reveal, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <motion.div
      {...animate}
      className={`gcell ${panel ? 'panel' : ''} ${rows !== undefined ? 'gcell-fixed' : ''} ${className}`}
      style={{
        ...vars('c', c),
        ...vars('s', s),
        ...display(show),
        ...(rows !== undefined
          ? { ...vars('h', [rs, rm, rl]), minHeight: 'calc(var(--cell) * var(--h))' }
          : { minHeight: snapHeight }),
        ...style,
      }}
    >
      {rows !== undefined ? children : textPanel ? (
        <div className="panel max-w-full flex flex-col justify-center" style={{ width: snapWidth, height: snapHeight === undefined ? undefined : snapHeight + (textPanel === 'roomy' ? cell : 0) }}>
          <div
            ref={(el) => { snapRef.current = el; widthRef.current = el; }}
            className={innerClassName}
            // Largura natural do texto (até as colunas da célula), sem depender da largura do painel: se a fonte
            // carregasse depois da primeira medida, o painel estreito faria o texto quebrar e ficar preso pequeno
            style={{ width: 'max-content', maxWidth: 'calc(var(--cell) * var(--s))' }}
          >
            {children}
          </div>
        </div>
      ) : <div ref={snapRef} className={innerClassName}>{children}</div>}
    </motion.div>
  );
};

/** Bloco decorativo posicionado em coordenadas de célula (absoluto dentro da seção). */
interface BlockProps {
  x: R;
  y: R;
  w: R;
  h: R;
  show?: R<boolean>;
  /** Conta y a partir do fim da seção */
  fromBottom?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Atraso (s) do "pop" de entrada */
  delay?: number;
  children?: ReactNode;
}

export const Block = ({ x, y, w, h, show = true, fromBottom, className = '', style, delay = 0, children }: BlockProps) => (
  // O wrapper (tamanho real) é quem é observado; o bloco interno faz o "pop" via variants
  <motion.div
    aria-hidden="true"
    className={`gblk ${fromBottom ? 'from-bottom' : ''}`}
    style={{ ...vars('x', x), ...vars('y', y), ...vars('w', w), ...vars('h', h), ...display(show) }}
    initial="hidden"
    whileInView="show"
    viewport={{ once: true }}
  >
    <motion.div
      className={`w-full h-full flex items-center justify-center ${className}`}
      style={style}
      variants={{ hidden: { scale: 0 }, show: { scale: 1 } }}
      transition={{ type: 'spring', stiffness: 260, damping: 18, delay }}
    >
      {children}
    </motion.div>
  </motion.div>
);

/** Caixa com altura arredondada para múltiplo da célula, para empilhar conteúdo dentro de uma Cell. */
export const SnapBox = ({ className = '', children }: { className?: string; children: ReactNode }) => {
  const [snapRef, snapHeight] = useCellSnap(true);
  return (
    <div style={{ minHeight: snapHeight }}>
      <div ref={snapRef} className={className}>{children}</div>
    </div>
  );
};

/** Linha vazia de largura total (espaçamento em células). */
export const Spacer = ({ rows = 1, show }: { rows?: R; show?: R<boolean> }) => (
  <Cell c={1} s={[8, 16, 24]} rows={rows} show={show} />
);
