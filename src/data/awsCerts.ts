// Catálogo de certificações AWS que dá para escolher no perfil. A imagem oficial de cada badge fica
// no bucket público "certs" do Supabase (<id>.webp, 240px, baixada das páginas públicas da AWS no
// Credly), fora do repositório. Para incluir uma nova: adicione a linha aqui e envie a imagem com
// o mesmo id pelo painel do Supabase (Storage → certs → Upload), só WebP de até 200 KB.

export type CertLevel = 'foundational' | 'associate' | 'professional' | 'specialty';

export interface AwsCert {
  id: string;
  /** Nome como a AWS usa, sem o "AWS Certified" */
  name: string;
  level: CertLevel;
}

export const CERT_LEVELS: { id: CertLevel; label: string }[] = [
  { id: 'foundational', label: 'Foundational' },
  { id: 'associate', label: 'Associate' },
  { id: 'professional', label: 'Professional' },
  { id: 'specialty', label: 'Specialty' },
];

export const AWS_CERTS: AwsCert[] = [
  { id: 'cloud-practitioner', name: 'Cloud Practitioner', level: 'foundational' },
  { id: 'ai-practitioner', name: 'AI Practitioner', level: 'foundational' },
  { id: 'solutions-architect-associate', name: 'Solutions Architect', level: 'associate' },
  { id: 'developer-associate', name: 'Developer', level: 'associate' },
  { id: 'cloudops-engineer-associate', name: 'CloudOps Engineer', level: 'associate' },
  { id: 'sysops-administrator-associate', name: 'SysOps Administrator', level: 'associate' },
  { id: 'data-engineer-associate', name: 'Data Engineer', level: 'associate' },
  { id: 'machine-learning-engineer-associate', name: 'Machine Learning Engineer', level: 'associate' },
  { id: 'solutions-architect-professional', name: 'Solutions Architect', level: 'professional' },
  { id: 'devops-engineer-professional', name: 'DevOps Engineer', level: 'professional' },
  { id: 'generative-ai-developer-professional', name: 'Generative AI Developer', level: 'professional' },
  { id: 'security-specialty', name: 'Security', level: 'specialty' },
  { id: 'advanced-networking-specialty', name: 'Advanced Networking', level: 'specialty' },
  { id: 'machine-learning-specialty', name: 'Machine Learning', level: 'specialty' },
  { id: 'data-analytics-specialty', name: 'Data Analytics', level: 'specialty' },
  { id: 'database-specialty', name: 'Database', level: 'specialty' },
];

const levelLabel = (level: CertLevel) => CERT_LEVELS.find((l) => l.id === level)!.label;

export const certById = (id: string) => AWS_CERTS.find((c) => c.id === id);

/** "Solutions Architect – Associate" */
export const certTitle = (c: AwsCert) => `${c.name} – ${levelLabel(c.level)}`;

export const certImage = (id: string) => `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/certs/${id}.webp`;

/** Certificação de um perfil: o id do catálogo e o link público da credencial (opcional) */
export interface Cert {
  id: string;
  url?: string;
}

/** Lê o jsonb do banco com segurança: só itens bem formados e de certificações do catálogo */
export function parseCerts(value: unknown): Cert[] {
  if (!Array.isArray(value)) return [];
  const out: Cert[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const { id, url } = item as { id?: unknown; url?: unknown };
    if (typeof id !== 'string' || !certById(id)) continue;
    out.push({ id, ...(typeof url === 'string' && url ? { url } : {}) });
  }
  return out;
}
