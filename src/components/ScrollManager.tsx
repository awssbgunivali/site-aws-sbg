import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Rolagem ao trocar de página: sem âncora, volta ao topo; com âncora (ex.: /comece#faq),
 * rola até a seção. A grade ainda ajusta alturas logo depois de montar (fontes, dados
 * carregando), então confere a posição de novo e corrige se a seção "fugiu".
 * location.key: clicar de novo no mesmo link rola de novo.
 */
const ScrollManager = () => {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    const id = decodeURIComponent(location.hash.slice(1));
    const offset = (el: HTMLElement) => el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop || '0');
    const go = (behavior: ScrollBehavior) => document.getElementById(id)?.scrollIntoView({ behavior });
    const first = setTimeout(() => go('smooth'), 60);
    const fix = setTimeout(() => {
      const el = document.getElementById(id);
      if (el && Math.abs(offset(el)) > 4) go('auto');
    }, 1000);
    return () => {
      clearTimeout(first);
      clearTimeout(fix);
    };
  }, [location.pathname, location.hash, location.key]);

  return null;
};

export default ScrollManager;
