import { certById, certImage, certTitle, type Cert } from '../data/awsCerts';
import { useI18n } from '../i18n/context';
import { safeUrl } from '../lib/safeUrl';

// Badges das certificações AWS de uma pessoa. Com o link da credencial, a badge é clicável e abre a
// credencial da própria pessoa; sem link, é só a imagem. O link é digitado pelo usuário, então só
// http(s) chega ao href (safeUrl) e o rel impede que ele herde reputação ou acesse a página.
const CertBadges = ({ certs, size = 0.8, name, className = '' }: { certs: Cert[]; size?: number; name?: string; className?: string }) => {
  const { t } = useI18n();
  const items = certs.map((c) => ({ cert: certById(c.id), url: safeUrl(c.url) })).filter((x): x is { cert: NonNullable<typeof x.cert>; url: string | undefined } => !!x.cert);
  if (!items.length) return null;
  const box = { width: `calc(var(--cell) * ${size})`, height: `calc(var(--cell) * ${size})` };

  return (
    <ul className={`flex flex-wrap gap-2 ${className}`} aria-label={t.profile.certsTitle}>
      {items.map(({ cert, url }) => {
        const title = certTitle(cert);
        const img = <img src={certImage(cert.id)} alt={title} title={title} loading="lazy" draggable={false} className="w-full h-full object-contain" />;
        return (
          <li key={cert.id} style={box} className="shrink-0">
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                aria-label={`${t.profile.certsView.replace('{name}', title)}${name ? ` · ${name}` : ''}`}
                className="block w-full h-full transition-transform duration-200 hover:scale-110 focus-visible:scale-110"
              >
                {img}
              </a>
            ) : (
              img
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default CertBadges;
