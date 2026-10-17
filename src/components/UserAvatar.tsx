// Foto de perfil; sem foto, a inicial do nome no quadrado roxo
const UserAvatar = ({ url, name, className = '', textClass = '' }: { url: string | null; name: string; className?: string; textClass?: string }) =>
  url ? (
    <img src={url} alt="" className={`object-cover bg-mist ${className}`} />
  ) : (
    <span className={`bg-primary text-ink flex items-center justify-center font-mono ${className} ${textClass}`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );

export default UserAvatar;
