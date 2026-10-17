// Worker da Cloudflare na frente do site estático (dist/):
//  - /sitemap.xml gerado com todos os grupos ativos;
//  - /robots.txt com o endereço do sitemap;
//  - páginas de um grupo (/<grupo>/... ou o domínio próprio dele) com título, descrição e logo do grupo na prévia de link.
// Variáveis (wrangler.jsonc "vars" ou painel): SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY (as mesmas públicas do site).
// Sem elas, o Worker só entrega os arquivos, como um site estático comum.
import { buildSitemap, groupMeta, groupSlugFromPath, injectMeta } from './meta.js';

const COLUMNS = 'slug,name,tagline,about,logo_url,default_lang,domain';

async function queryGroups(env, filter) {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return [];
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/groups?select=${COLUMNS}&status=eq.active${filter}`, {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${env.SUPABASE_PUBLISHABLE_KEY}` },
    cf: { cacheTtl: 300, cacheEverything: true },
  });
  return res.ok ? res.json() : [];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    if (url.pathname === '/sitemap.xml') {
      const groups = await queryGroups(env, '&order=slug');
      return new Response(buildSitemap(url.origin, groups), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
    }

    const res = await env.ASSETS.fetch(request);

    if (url.pathname === '/robots.txt' && res.ok) {
      const text = await res.text();
      return new Response(`${text.trimEnd()}\n\nSitemap: ${url.origin}/sitemap.xml\n`, res);
    }

    if (!(res.headers.get('content-type') ?? '').includes('text/html')) return res;

    // Grupo da página: pelo domínio próprio ou pelo primeiro segmento do endereço
    const byDomain = await queryGroups(env, `&domain=eq.${encodeURIComponent(host)}`);
    const slug = byDomain[0] ? null : groupSlugFromPath(url.pathname);
    const group = byDomain[0] ?? (slug ? (await queryGroups(env, `&slug=eq.${slug}`))[0] : null);
    if (!group) return res;

    const html = injectMeta(await res.text(), { ...groupMeta(group), url: url.href });
    const headers = new Headers(res.headers);
    headers.delete('content-length');
    return new Response(html, { status: res.status, headers });
  },
};
