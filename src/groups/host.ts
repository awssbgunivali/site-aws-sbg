import { createContext, useContext } from 'react';

/**
 * Domínio próprio de grupo: quando o site é aberto pelo domínio de um grupo (ex.: meugrupo.meusite.org,
 * cadastrado no /admin), o site inteiro vira o site desse grupo, sem o "/<grupo>" nos endereços.
 * hostSlug = slug do grupo dono do domínio; null = site da plataforma (endereços com /<grupo>).
 */
export const HostContext = createContext<{ hostSlug: string | null }>({ hostSlug: null });

export const useHostSlug = () => useContext(HostContext).hostSlug;
