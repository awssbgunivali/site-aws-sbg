import { createContext, useContext } from 'react';
import type { Group } from './types';

export interface GroupValue {
  group: Group;
  /** Busca o grupo de novo (depois de o líder salvar as configurações) */
  reload: () => Promise<void>;
  /** Início dos endereços do grupo: "/<slug>" ou "" no domínio próprio do grupo */
  base: string;
}

export const GroupContext = createContext<GroupValue | null>(null);

/** Grupo da rota atual; fora das páginas de um grupo (login, perfil, admin) vale null */
export const useGroupOptional = () => useContext(GroupContext)?.group ?? null;

/** Início dos endereços do grupo atual ("/<slug>", "" no domínio próprio) ou null fora de um grupo */
export const useGroupBase = () => {
  const ctx = useContext(GroupContext);
  return ctx ? ctx.base : null;
};

export function useGroup() {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error('useGroup precisa estar dentro de uma página de grupo (/:slug)');
  return ctx;
}
