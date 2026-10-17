import { createContext, useContext } from 'react';
import { PLATFORM_NAME, PLATFORM_REGION } from '../config/platform';
import type { PlatformSettings } from './types';

export interface PlatformValue {
  /** Configurações do banco (null enquanto carrega ou sem tabela) */
  settings: PlatformSettings | null;
  name: string;
  region: string;
  /** "AWS Student Builder Groups Brasil" */
  fullName: string;
  reload: () => Promise<void>;
}

const fallback: PlatformValue = {
  settings: null,
  name: PLATFORM_NAME,
  region: PLATFORM_REGION,
  fullName: PLATFORM_REGION ? `${PLATFORM_NAME} ${PLATFORM_REGION}` : PLATFORM_NAME,
  reload: async () => {},
};

export const PlatformContext = createContext<PlatformValue>(fallback);

/** Nome, região e textos da plataforma: o que o administrador salvou no /admin, senão o que veio no deploy (.env) */
export const usePlatform = () => useContext(PlatformContext);
