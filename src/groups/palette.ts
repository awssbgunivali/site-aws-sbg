// Cores de destaque que um grupo pode escolher: as mesmas da paleta do projeto (index.css).
// "strong" é a versão escura, usada em textos sobre fundo claro.
export const ACCENTS = {
  purple: { hex: '#ad5cff', strong: '#7300e5' },
  magenta: { hex: '#ff57e9', strong: '#d600ba' },
  mint: { hex: '#00e582', strong: '#008559' },
  sky: { hex: '#42b4ff', strong: '#006ce0' },
  orange: { hex: '#ff9900', strong: '#d14600' },
} as const;

export type AccentKey = keyof typeof ACCENTS;
export const ACCENT_KEYS = Object.keys(ACCENTS) as AccentKey[];
export const asAccent = (v: unknown): AccentKey => (ACCENT_KEYS.includes(v as AccentKey) ? (v as AccentKey) : 'purple');
