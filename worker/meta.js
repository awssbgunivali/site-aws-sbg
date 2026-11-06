// Funções puras do Worker (testáveis sem a Cloudflare): prévia de link por grupo e sitemap.

/** Primeiros segmentos que são páginas da plataforma, não grupos */
const PLATFORM_PAGES = new Set(['grupos', 'eventos', 'galeria', 'membros', 'login', 'perfil', 'admin', 'assets', 'fonts', 'sponsors']);
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "/meugrupo/eventos" -> "meugrupo"; páginas da plataforma e arquivos -> null */
export function groupSlugFromPath(pathname) {
  const first = pathname.split('/')[1] ?? '';
  if (!first || PLATFORM_PAGES.has(first) || first.includes('.') || !SLUG.test(first)) return null;
  return first;
}

export const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Texto no idioma padrão do grupo (ou o primeiro preenchido) */
const pickText = (value, lang) => (value && (value[lang] || value.pt || value.en || value.es)) || '';

/** Título, descrição e imagem da prévia de um grupo */
export function groupMeta(group) {
  const lang = group.default_lang || 'pt';
  const description = (pickText(group.tagline, lang) || pickText(group.about, lang) || group.name).replace(/\s+/g, ' ').slice(0, 200);
  return { title: group.name, description, image: group.logo_url || '' };
}

/**
 * Troca título, descrição e Open Graph do index.html pelos do grupo (o conteúdo continua sendo montado pelo
 * React; isto é para quem lê só o HTML: WhatsApp, LinkedIn, buscadores).
 */
export function injectMeta(html, { title, description, image, url }) {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  let out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${d}$2`);
  const extra = [`<meta property="og:url" content="${escapeHtml(url)}" />`];
  if (image) {
    extra.push(`<meta property="og:image" content="${escapeHtml(image)}" />`);
    out = out.replace(/(<meta name="twitter:card" content=")[^"]*(")/, '$1summary$2');
  }
  return out.replace('</head>', `    ${extra.join('\n    ')}\n  </head>`);
}

/** sitemap.xml: páginas da plataforma + as de cada grupo (no domínio próprio, quando houver) */
export function buildSitemap(origin, groups) {
  const urls = ['/', '/grupos', '/eventos', '/galeria', '/membros'].map((p) => `${origin}${p}`);
  for (const g of groups) {
    const base = g.domain ? `https://${g.domain}` : `${origin}/${g.slug}`;
    for (const page of ['', '/sobre', '/equipe', '/eventos', '/galeria', '/membros']) urls.push(`${base}${page || (g.domain ? '/' : '')}`);
  }
  const body = [...new Set(urls)].map((u) => `  <url><loc>${escapeHtml(u)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
