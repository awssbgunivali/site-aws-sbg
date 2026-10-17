import { Fragment, useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

interface TypewriterProps {
  text: string;
  /** ms por caractere */
  speed?: number;
  startDelay?: number;
}

// Digita o texto como num terminal. O resto do texto fica invisível no lugar,
// então a altura não muda enquanto digita (a grade não "pula").
const Typewriter = ({ text, speed = 55, startDelay = 250 }: TypewriterProps) => {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(0);
  const [prevText, setPrevText] = useState(text);

  // Reinicia ao trocar o texto (ex.: troca de idioma)
  if (prevText !== text) {
    setPrevText(text);
    setCount(0);
  }

  useEffect(() => {
    if (reduce) return;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      i += 1;
      setCount(i);
      if (i < text.length) timer = setTimeout(tick, text[i - 1] === '\n' ? speed * 4 : speed);
    };
    timer = setTimeout(tick, startDelay);
    return () => clearTimeout(timer);
  }, [text, speed, startDelay, reduce]);

  const shown = reduce ? text.length : count;
  const done = shown >= text.length;
  const lines = text.split('\n');
  // Posição inicial de cada linha no texto completo (+1 pelo "\n")
  const starts = lines.map((_, i) => lines.slice(0, i).reduce((sum, l) => sum + l.length + 1, 0));

  return (
    <>
      <span className="sr-only">{text.replace('\n', ' ')}</span>
      {lines.map((line, li) => {
        const start = starts[li];
        const visible = Math.max(0, Math.min(line.length, shown - start));
        const cursorHere = !done && shown >= start && shown <= start + line.length;
        return (
          <Fragment key={li}>
            {li > 0 && <br />}
            <span aria-hidden="true">{line.slice(0, visible)}</span>
            {cursorHere && <span aria-hidden="true" className="type-cursor" />}
            <span aria-hidden="true" className="opacity-0">{line.slice(visible)}</span>
            {done && li === lines.length - 1 && <span aria-hidden="true" className="type-cursor type-cursor-blink" />}
          </Fragment>
        );
      })}
    </>
  );
};

export default Typewriter;
