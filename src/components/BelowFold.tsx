import React, { Suspense, useEffect, useState } from 'react';

// Tudo abaixo da dobra só é montado depois do carregamento (ou na primeira interação): o hero pinta primeiro.
const BelowFold = ({ children }: { children: React.ReactNode }) => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Monta depois que a página carregou e o hero pintou: com scroll/toque/tecla/clique (ou ~2,5 s ociosos) entra na hora.
    let timer = 0;
    const events = ['scroll', 'pointerdown', 'keydown', 'touchstart', 'hashchange'] as const;
    const go = () => {
      cleanup();
      setReady(true);
    };
    const arm = () => {
      timer = window.setTimeout(go, 2500);
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', arm);
      events.forEach((e) => window.removeEventListener(e, go));
    };
    events.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }));
    if (document.readyState === 'complete') arm();
    else window.addEventListener('load', arm, { once: true });
    return cleanup;
  }, []);
  return ready ? <Suspense fallback={null}>{children}</Suspense> : null;
};

export default BelowFold;
