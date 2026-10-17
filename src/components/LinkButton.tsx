import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';

/** Botão que vira "Em breve" (desativado) enquanto o link não existir */
const LinkButton = ({ href, label, soon, variant, icon }: { href: string; label: string; soon: string; variant: string; icon: ReactNode }) =>
  href ? (
    <a href={href} target="_blank" rel="noreferrer" className={`gbtn ${variant} w-full`}>
      <span className="flex items-center gap-2 min-w-0"><span className="shrink-0">{icon}</span><span className="truncate">{label}</span></span>
      <ArrowUpRight size={16} className="shrink-0" />
    </a>
  ) : (
    <span aria-disabled="true" className={`gbtn ${variant} w-full opacity-60 cursor-not-allowed`}>
      <span className="flex items-center gap-2 min-w-0"><span className="shrink-0">{icon}</span><span className="truncate">{label}</span></span>
      <span className="badge bg-ink/80 text-white shrink-0">{soon}</span>
    </span>
  );

export default LinkButton;
