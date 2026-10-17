import type { Group } from './types';

/** Valores que os textos do site (i18n) podem citar: {group}, {short} e {school} */
export const groupVars = (group: Group): Record<string, string> => ({
  group: group.name,
  short: group.short_name,
  school: group.institution?.trim() || group.short_name,
});

const VARS = /\{(group|short|school)\}/g;

/**
 * Troca {group}, {short} e {school} em todos os textos do dicionário. Outros marcadores
 * ({n}, {title}...) ficam como estão: quem usa fmt() resolve depois.
 */
export function interpolate<T>(value: T, vars: Record<string, string>): T {
  if (typeof value === 'string') return value.replace(VARS, (_, key: string) => vars[key] ?? '') as T;
  if (Array.isArray(value)) return value.map((v) => interpolate(v, vars)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, interpolate(v, vars)])) as T;
  }
  return value;
}
