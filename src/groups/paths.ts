import { useNavigate, type NavigateOptions } from 'react-router-dom';
import { useGroupBase } from './context';

// Páginas que não pertencem a um grupo (conta, login, plataforma)
const GLOBAL = /^\/(login|perfil|admin)(?=[/?#]|$)/;

/**
 * Endereço dentro do grupo: "/eventos" -> "<base>/eventos", onde base é "/<slug>" (ou "" no domínio próprio do
 * grupo). Login, perfil e admin ficam como estão; fora de um grupo (base null), nada muda.
 */
export const groupPath = (base: string | null | undefined, to: string) => {
  if (base == null || !to.startsWith('/') || GLOBAL.test(to)) return to;
  return to === '/' ? base || '/' : `${base}${to}`;
};

export function useGroupNavigate() {
  const navigate = useNavigate();
  const base = useGroupBase();
  return (to: string, options?: NavigateOptions) => navigate(groupPath(base, to), options);
}
