import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { pt } from './pt';
import { en } from './en';
import { es } from './es';
import { I18nContext, LANGS, type Lang } from './context';
import { usePlatform } from '../platform/context';
import { interpolate } from '../groups/interpolate';

const DICTS = { pt, en, es };
const STORAGE_KEY = 'sbg-lang';

// Fora de um grupo (página do programa, grupos, login, perfil) os marcadores valem para a plataforma


function hasSavedLang(): boolean {
  try {
    return !!localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && (LANGS as string[]).includes(saved)) return saved as Lang;
  } catch {
    // localStorage indisponível (modo privado etc.): segue para o idioma do navegador
  }
  const browser = navigator.language.slice(0, 2).toLowerCase();
  return (LANGS as string[]).includes(browser) ? (browser as Lang) : 'pt';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const { fullName } = usePlatform();

  const [chosen, setChosen] = useState(hasSavedLang);

  const setLang = useCallback((next: Lang, persist = true) => {
    setLangState(next);
    if (!persist) return;
    setChosen(true);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // sem persistência, só vale para esta visita
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = DICTS[lang].locale;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, chosen, t: interpolate(DICTS[lang], { group: fullName, short: 'AWS SBG', school: 'AWS SBG' }), raw: DICTS[lang] }), [lang, setLang, chosen, fullName]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
