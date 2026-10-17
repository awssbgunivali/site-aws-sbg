import { Globe } from 'lucide-react';
import { FontAwesomeIcon, faGithub, faInstagram, faLinkedinIn } from '../lib/brandIcons';
import type { SpeakerLinks as Links } from '../lib/eventSpeakers';

const ITEMS = [
  { key: 'linkedin', label: 'LinkedIn', icon: <FontAwesomeIcon icon={faLinkedinIn} /> },
  { key: 'github', label: 'GitHub', icon: <FontAwesomeIcon icon={faGithub} /> },
  { key: 'instagram', label: 'Instagram', icon: <FontAwesomeIcon icon={faInstagram} /> },
  { key: 'website', label: 'Site', icon: <Globe size={13} /> },
] as const;

// Redes de quem palestra, em ícones pequenos (só as que a pessoa preencheu). As URLs já chegam
// validadas (safeUrl) de lib/eventSpeakers.
const SpeakerLinks = ({ name, links, className = '' }: { name: string; links: Links; className?: string }) => {
  const items = ITEMS.filter((it) => links[it.key]);
  if (!items.length) return null;
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {items.map((it) => (
        <a
          key={it.key}
          href={links[it.key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${name} · ${it.label}`}
          title={it.label}
          className="w-7 h-7 flex items-center justify-center text-[0.8rem] text-muted hover:text-primary hover:bg-[var(--bg-hover)] transition-colors"
        >
          {it.icon}
        </a>
      ))}
    </span>
  );
};

export default SpeakerLinks;
