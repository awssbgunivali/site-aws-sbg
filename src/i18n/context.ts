import { createContext, useContext } from 'react';
import type { Dict } from './pt';

export type Lang = 'pt' | 'en' | 'es';
export const LANGS: Lang[] = ['pt', 'en', 'es'];

export interface I18nValue {
  lang: Lang;
  /** persist=false: troca só nesta visita (ex.: idioma padrão do grupo), sem gravar a preferência */
  setLang: (lang: Lang, persist?: boolean) => void;
  /** A pessoa já escolheu um idioma (no menu) */
  chosen: boolean;
  /** Textos prontos para uso (marcadores trocados pelo nome do programa) */
  t: Dict;
  /** Dicionário bruto, com {group}/{short}/{school} ainda por trocar: usado pelas páginas de um grupo */
  raw: Dict;
}

export const I18nContext = createContext<I18nValue | null>(null);

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n precisa estar dentro de <I18nProvider>');
  return ctx;
}

/** Substitui {chave} pelos valores: fmt('Olá {nome}', { nome: 'Ana' }) */
export const fmt = (text: string, vars: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? `{${key}}`);
