import { useState } from 'react';
import PixelIcon, { type PixelIconName } from './grid/PixelIcon';
import { OFFICIAL_FOR_PIXEL, brandIconUrl } from '../lib/brand';

/**
 * Ícone oficial do kit (pixel art do AWS Student Builder Group), do bucket "brand". `name` é o nome do
 * ícone antigo (desenhado à mão) e `color` um hex da paleta. Sem o arquivo no bucket, ou sem equivalente
 * oficial (ex.: "image"), mostra o desenho antigo na cor atual do texto.
 */
const BrandIcon = ({ name, color, className = 'w-8 h-8' }: { name: PixelIconName; color: string; className?: string }) => {
  const [failed, setFailed] = useState(false);
  const slug = OFFICIAL_FOR_PIXEL[name];
  const src = slug ? brandIconUrl(slug, color) : '';
  if (!src || failed) return <PixelIcon name={name} className={className} />;
  return <img src={src} alt="" aria-hidden="true" decoding="async" className={`${className} object-contain`} onError={() => setFailed(true)} />;
};

export default BrandIcon;
