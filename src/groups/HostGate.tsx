import { useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { PLATFORM_URL } from '../config/platform';
import { HostContext } from './host';

// Hosts que sempre são a plataforma (sem consultar o banco)
const platformHost = (() => {
  try {
    return PLATFORM_URL ? new URL(PLATFORM_URL).hostname : '';
  } catch {
    return '';
  }
})();
const isPlatformHost = (h: string) => h === platformHost || h === 'localhost' || h === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(h);

/** Descobre, uma vez, se o endereço atual é o domínio próprio de algum grupo */
export function HostGate({ children, fallback }: { children: (hostSlug: string | null) => ReactNode; fallback: ReactNode }) {
  const host = window.location.hostname.toLowerCase();
  const [state, setState] = useState<{ done: boolean; slug: string | null }>(() => ({ done: isPlatformHost(host), slug: null }));

  useEffect(() => {
    if (state.done) return;
    supabase
      .from('groups')
      .select('slug')
      .eq('domain', host)
      .maybeSingle()
      .then(({ data }) => setState({ done: true, slug: data?.slug ?? null }), () => setState({ done: true, slug: null }));
  }, [host, state.done]);

  if (!state.done) return <>{fallback}</>;
  return <HostContext.Provider value={{ hostSlug: state.slug }}>{children(state.slug)}</HostContext.Provider>;
}
