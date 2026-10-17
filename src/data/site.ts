// Dados do PROGRAMA AWS Student Builder Groups: valem para todos os grupos.
// O que é de cada grupo (redes, equipe, eventos, apoiadores...) vem do banco: tabela `groups` e relacionadas,
// editadas pelo líder em /<grupo>/dashboard. Textos traduzidos ficam em src/i18n.

// Links oficiais do programa
export const BUILDER_CENTER_URL = 'https://builder.aws.com/';
export const SBG_COMMUNITY_URL = 'https://builder.aws.com/community/student-builder-groups';

export interface SocialLink {
  name: string;
  /** Chave da descrição em t.home.socials */
  key: 'instagram' | 'linkedin' | 'meetup' | 'youtube' | 'whatsapp' | 'github' | 'discord';
  href: string;
  icon: 'github' | 'linkedin' | 'instagram' | 'whatsapp' | 'youtube' | 'meetup' | 'discord';
}
