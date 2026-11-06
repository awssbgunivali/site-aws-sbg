import { brandUrl } from '../lib/brand';

// Ícone do programa (chip pixelado). O desenho NÃO fica no repositório: vem do bucket público "brand" do Supabase
// (site/sbg-icon.svg, ver docs/FONTES.md) e é usado como máscara, então a cor continua vindo do texto (text-*).
// Sem o arquivo no bucket, o ícone simplesmente não aparece (a máscara não carrega).
const SbgIcon = ({ className = 'w-8 h-8' }: { className?: string }) => {
  const url = brandUrl('site/sbg-icon.svg');
  const mask = url
    ? { WebkitMaskImage: `url("${url}")`, maskImage: `url("${url}")`, WebkitMaskSize: 'contain', maskSize: 'contain', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center' }
    : undefined;
  return <span aria-hidden="true" className={`inline-block bg-current ${className}`} style={mask} />;
};

export default SbgIcon;
