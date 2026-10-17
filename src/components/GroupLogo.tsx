import SbgIcon from './SbgIcon';

/** Logo do grupo (enviada pelo líder); sem ela, o ícone padrão do programa */
const GroupLogo = ({ logoUrl, className = 'w-full h-full' }: { logoUrl?: string | null; className?: string }) =>
  logoUrl ? <img src={logoUrl} alt="" className={`${className} object-contain`} loading="lazy" /> : <SbgIcon className={className} />;

export default GroupLogo;
