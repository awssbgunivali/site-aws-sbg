import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { joinGroup } from '../lib/members';
import { notifyMembershipChanged } from '../lib/useMyProfile';
import { useGroupsText } from '../i18n/groups';

/** Check que se desenha sozinho, com um pulinho: o "deu certo" de entrar no grupo */
const AnimatedCheck = ({ size = 20 }: { size?: number }) => (
  <motion.span
    initial={{ scale: 0.4, opacity: 0 }}
    animate={{ scale: [0.4, 1.25, 1], opacity: 1 }}
    transition={{ duration: 0.45, ease: 'easeOut' }}
    className="inline-flex items-center justify-center rounded-full bg-mint text-ink shrink-0"
    style={{ width: size + 8, height: size + 8 }}
    aria-hidden="true"
  >
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
      <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: 0.15, ease: 'easeOut' }} />
    </svg>
  </motion.span>
);

interface Props {
  groupId: string;
  slug: string;
  /** null = ainda descobrindo se há alguém logado */
  loggedIn: boolean | null;
  isMember: boolean;
  /** Classes do botão (o chamador escolhe o visual: gbtn..., item de menu...) */
  className?: string;
  /** Conteúdo do botão parado (texto + ícone) */
  children?: React.ReactNode;
  onJoined?: () => void;
}

// Entrar num grupo sem sair da página. Sem login: leva ao login e volta aqui já como membro.
// Logado: um clique entra, com uma animação de "deu certo". Quem já participa vê "Você participa".
const JoinGroupButton = ({ groupId, slug, loggedIn, isMember, className = 'gbtn gbtn-primary w-full', children, onJoined }: Props) => {
  const j = useGroupsText().join;
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle');

  // Depois de mostrar o check por um instante, vira o selo "Você participa"
  useEffect(() => {
    if (state !== 'done') return;
    const timer = setTimeout(() => setState('idle'), 2200);
    return () => clearTimeout(timer);
  }, [state]);

  if (loggedIn === false) {
    const next = encodeURIComponent(window.location.pathname);
    return <Link to={`/login?join=${slug}&next=${next}`} className={className}>{children ?? j.action}</Link>;
  }

  if (isMember && state !== 'done') {
    return (
      <span className={`${className} !cursor-default pointer-events-none`} aria-live="polite">
        <Check size={16} className="text-mint shrink-0" /> <span className="truncate">{j.member}</span>
      </span>
    );
  }

  const join = async () => {
    setState('loading');
    try {
      await joinGroup(groupId);
      setState('done');
      notifyMembershipChanged();
      onJoined?.();
    } catch (err) {
      setState('idle');
      toast.error(j.error + (err as Error).message);
    }
  };

  return (
    <button type="button" onClick={join} disabled={state !== 'idle' || loggedIn === null} className={className} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        {state === 'done' ? (
          <motion.span key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-2">
            <AnimatedCheck /> <span className="truncate">{j.done}</span>
          </motion.span>
        ) : state === 'loading' ? (
          <motion.span key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-2">
            <Loader2 size={16} className="animate-spin" /> <span className="truncate">{j.loading}</span>
          </motion.span>
        ) : (
          <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center justify-between gap-2 w-full">
            {children ?? j.action}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
};

export default JoinGroupButton;
