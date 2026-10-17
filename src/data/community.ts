import type { Cert } from './awsCerts';
import type { Localized } from '../i18n/localized';

// Tipos da equipe, da mascote e dos apoiadores. Os DADOS ficam no banco (por grupo):
// tabelas team_members, sponsors e a coluna groups.mascot.

/** Mostra "vagas" tracejadas nas listas vazias apenas em `npm run dev`. */
export const SHOW_PLACEHOLDERS = import.meta.env.DEV;

export interface TeamMember {
  name: string;
  role: Localized;
  /** Foto quadrada de preferência (ex.: 600x600). Sem foto, aparece a inicial do nome. */
  photo?: string;
  /** Certificações, ex.: ['Cloud Practitioner', 'Solutions Architect – Associate'] */
  certifications?: string[];
  linkedin?: string;
  github?: string;
  instagram?: string;
  website?: string;
  /** Badges das certificações AWS do perfil vinculado (catálogo em data/awsCerts.ts) */
  certBadges?: Cert[];
  /** Perfil no AWS Builder Center */
  builderCenter?: string;
  /** Texto curto de apresentação (aparece no card do líder) */
  bio?: Localized;
}

/** Uma gestão do grupo: o líder e o core team de um ano. */
export interface TeamYear {
  year: number;
  /** Student Builder Group Leader do ano (null enquanto não houver) */
  leader: TeamMember | null;
  /** Core team: diretores e membros que organizam o grupo naquele ano */
  core: TeamMember[];
}

export interface Mascot {
  /** Nome da mascote. Vazio = título genérico ("Conheça nosso mascote"). */
  name: string;
  image: string;
  description: Localized;
  /** Curiosidades curtas (opcional), aparecem como uma lista. */
  facts?: Localized[];
}

export interface Sponsor {
  name: string;
  /** Logo (SVG ou PNG com fundo transparente funciona melhor). */
  logo: string;
  /** Cor de fundo atrás da logo, para logos claras (padrão: branco). Ex.: '#161712' */
  logoBg?: string;
  url?: string;
  /** Texto curto sobre a empresa (aparece nos cards de apoio principal). */
  description?: Localized;
  /** 'principal' = card maior no topo, com descrição; 'apoio' = grade menor, só logo. */
  tier: 'principal' | 'apoio';
}
