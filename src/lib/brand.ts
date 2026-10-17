// Arquivos oficiais da marca (fontes Amazon Ember, ícones do AWS Student Builder Group, logos,
// fundos e vídeos de encerramento): ficam no bucket público "brand" do Supabase, FORA do
// repositório. Como subir: supabase/migrations/*_brand_bucket.sql,
// scripts/prepare-brand-assets.py e scripts/upload-brand-assets.mjs.

const SUPABASE_URL = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '').replace(/\/$/, '');

export const brandUrl = (path: string) => (SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/brand/${path}` : '');

/** Cores oficiais dos ícones (o hex da paleta do site -> nome do arquivo) */
const ICON_COLORS: Record<string, string> = {
  '#00e582': 'mint',
  '#ad5cff': 'purple',
  '#ff9900': 'amber',
  '#42b4ff': 'blue',
  '#ff57e9': 'magenta',
  '#ffffff': 'white',
  '#232f3e': 'grey-850',
};

export type BrandIconSlug = 'bolt' | 'clock' | 'teams' | 'speaker' | 'trophy' | 'key' | 'wrench' | 'drop' | 'ladder' | 'bracket-smile' | 'bracket-smile-double';

export const brandIconUrl = (slug: BrandIconSlug, hex: string) => {
  const color = ICON_COLORS[hex.toLowerCase()];
  return color ? brandUrl(`icons/${slug}-${color}.svg`) : '';
};

/** Os ícones desenhados à mão (PixelIcon) e o oficial que substitui cada um. "image" e "face" não existem no kit. */
export const OFFICIAL_FOR_PIXEL: Partial<Record<string, BrandIconSlug>> = {
  key: 'key',
  people: 'teams',
  wrench: 'wrench',
  bolt: 'bolt',
  clock: 'clock',
  trophy: 'trophy',
  speaker: 'speaker',
  terminal: 'bracket-smile',
  drop: 'drop',
};
