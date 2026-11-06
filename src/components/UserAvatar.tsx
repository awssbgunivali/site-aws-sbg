import { useState } from 'react';

// Foto de perfil; sem foto (ou se ela não carregar, ex.: arquivo apagado), a inicial do nome no quadrado roxo
const UserAvatar = ({ url, name, className = '', textClass = '' }: { url: string | null; name: string; className?: string; textClass?: string }) => {
  const [failed, setFailed] = useState<string | null>(null);
  return url && failed !== url ? (
    <img src={url} alt="" onError={() => setFailed(url)} className={`object-cover bg-mist ${className}`} />
  ) : (
    <span className={`bg-primary text-ink flex items-center justify-center font-mono ${className} ${textClass}`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
};

export default UserAvatar;
