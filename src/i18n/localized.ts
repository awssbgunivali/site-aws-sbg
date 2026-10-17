import type { Lang } from './context';

/** Texto único (vale para todos os idiomas) ou uma versão por idioma. */
export type Localized = string | { pt: string; en?: string; es?: string };

/** Escolhe o texto do idioma atual, caindo para o português quando faltar tradução. */
export const pick = (value: Localized | undefined, lang: Lang): string => {
  if (value === undefined) return '';
  if (typeof value === 'string') return value;
  return value[lang] ?? value.pt;
};

/** Caminho de um arquivo em /public respeitando o "base" do Vite. */
export const asset = (path: string) =>
  /^(https?:)?\/\//.test(path) ? path : `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
