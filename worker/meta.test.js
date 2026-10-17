import { describe, expect, it } from 'vitest';
import { buildSitemap, groupMeta, groupSlugFromPath, injectMeta } from './meta.js';

const html = `<html><head>
<meta name="description" content="Padrão" />
<meta property="og:title" content="Plataforma" />
<meta property="og:description" content="Padrão" />
<meta name="twitter:card" content="summary" />
<title>Plataforma</title>
</head><body></body></html>`;

describe('groupSlugFromPath', () => {
  it('reconhece o grupo e ignora páginas da plataforma e arquivos', () => {
    expect(groupSlugFromPath('/univali/eventos')).toBe('univali');
    expect(groupSlugFromPath('/grupos')).toBeNull();
    expect(groupSlugFromPath('/assets/x.js')).toBeNull();
    expect(groupSlugFromPath('/favicon.ico')).toBeNull();
    expect(groupSlugFromPath('/')).toBeNull();
  });
});

describe('injectMeta', () => {
  it('troca título e descrição, escapa HTML e adiciona a imagem', () => {
    const meta = groupMeta({ name: 'AWS SBG <X>', default_lang: 'en', tagline: { pt: 'Oi', en: 'Hello' }, logo_url: 'https://x/logo.webp' });
    const out = injectMeta(html, { ...meta, url: 'https://site/x' });
    expect(out).toContain('<title>AWS SBG &lt;X&gt;</title>');
    expect(out).toContain('<meta name="description" content="Hello" />');
    expect(out).toContain('og:image" content="https://x/logo.webp"');
    expect(out).toContain('og:url" content="https://site/x"');
  });
});

describe('buildSitemap', () => {
  it('lista a plataforma e os grupos (domínio próprio quando houver)', () => {
    const xml = buildSitemap('https://site.org', [{ slug: 'a' }, { slug: 'b', domain: 'b.org' }]);
    expect(xml).toContain('<loc>https://site.org/</loc>');
    expect(xml).toContain('<loc>https://site.org/grupos</loc>');
    expect(xml).toContain('<loc>https://site.org/a/eventos</loc>');
    expect(xml).toContain('<loc>https://b.org/</loc>');
    expect(xml).toContain('<loc>https://b.org/sobre</loc>');
  });
});
