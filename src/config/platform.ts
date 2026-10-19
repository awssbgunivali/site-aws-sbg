// Identidade da PLATAFORMA (quem hospeda os grupos), definida no deploy, sem mexer no código:
//   VITE_PLATFORM_NAME   nome do programa (padrão: "AWS Student Builder Groups")
//   VITE_PLATFORM_REGION região/país da instância, mostrado em destaque ao lado do nome (ex.: "Brasil"). Opcional.
const env = import.meta.env as Record<string, string | undefined>;

export const PLATFORM_NAME = env.VITE_PLATFORM_NAME?.trim() || 'AWS Student Builder Groups';
export const PLATFORM_REGION = env.VITE_PLATFORM_REGION?.trim() ?? '';
/** Nome completo: "AWS Student Builder Groups Brasil" */
/**
 * VITE_PLATFORM_URL: endereço principal da plataforma (ex.: https://awssbg.com.br). Usado quando o site é aberto pelo
 * domínio próprio de um grupo, para os links que levam de volta à plataforma. Opcional.
 */
export const PLATFORM_URL = (env.VITE_PLATFORM_URL ?? '').trim().replace(/\/$/, '');

/**
 * VITE_STUDIO_URL: endereço do Estúdio (repositório studio-aws-sbg), ex.: https://studio.meusite.org. Com ele, o menu da
 * conta mostra "Estúdio" para quem é líder ou core team de algum grupo. Sem ele, o item não aparece.
 */
export const STUDIO_URL = (env.VITE_STUDIO_URL ?? '').trim().replace(/\/$/, '');

export const PLATFORM_FULL_NAME = PLATFORM_REGION ? `${PLATFORM_NAME} ${PLATFORM_REGION}` : PLATFORM_NAME;
