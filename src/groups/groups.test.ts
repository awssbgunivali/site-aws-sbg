import { describe, expect, it } from 'vitest';
import { groupPath } from './paths';
import { interpolate } from './interpolate';
import { featureOn, socialLinksOf } from './config';
import { asAccent } from './palette';
import type { Group } from './types';

const group = (patch: Partial<Group> = {}): Group => ({
  id: 'g1', slug: 'exemplo', name: 'AWS SBG Exemplo', short_name: 'Exemplo', institution: null, city: null, country: null,
  founded_year: null, default_lang: 'pt', tagline: null, about: null, mascot: null, socials: {}, urls: {}, features: {},
  logo_url: null, accent: 'purple', status: 'active', ...patch,
});

describe('groupPath', () => {
  it('prefixa as páginas do grupo', () => {
    expect(groupPath('/exemplo', '/eventos')).toBe('/exemplo/eventos');
    expect(groupPath('/exemplo', '/')).toBe('/exemplo');
  });
  it('no domínio próprio do grupo, sem prefixo', () => {
    expect(groupPath('', '/eventos')).toBe('/eventos');
    expect(groupPath('', '/')).toBe('/');
  });
  it('não mexe nas páginas da plataforma nem fora de um grupo', () => {
    expect(groupPath('/exemplo', '/perfil#grupos')).toBe('/perfil#grupos');
    expect(groupPath('/exemplo', '/login?join=x')).toBe('/login?join=x');
    expect(groupPath('/exemplo', '/admin')).toBe('/admin');
    expect(groupPath(null, '/eventos')).toBe('/eventos');
    expect(groupPath('/exemplo', 'https://exemplo.org')).toBe('https://exemplo.org');
  });
});

describe('interpolate', () => {
  it('troca só os marcadores do grupo, em qualquer profundidade', () => {
    const out = interpolate({ a: 'Bem-vindo a {group}', b: ['{short} · {n}'] }, { group: 'G', short: 'S', school: 'U' });
    expect(out).toEqual({ a: 'Bem-vindo a G', b: ['S · {n}'] });
  });
});

describe('featureOn', () => {
  it('liga tudo por padrão, menos a inscrição pelo site', () => {
    const g = group();
    expect(featureOn(g, 'member_wall')).toBe(true);
    expect(featureOn(g, 'timeline')).toBe(true);
    expect(featureOn(g, 'member_area')).toBe(false);
  });
  it('respeita o que o líder desligou', () => {
    expect(featureOn(group({ features: { sponsors: false } }), 'sponsors')).toBe(false);
    expect(featureOn(group({ features: { member_area: true } }), 'member_area')).toBe(true);
  });
});

describe('socialLinksOf', () => {
  it('só as redes preenchidas, na ordem de exibição', () => {
    const links = socialLinksOf(group({ socials: { github: 'https://github.com/x', instagram: 'https://instagram.com/x', youtube: ' ' } }));
    expect(links.map((l) => l.key)).toEqual(['instagram', 'github']);
  });
});

describe('asAccent', () => {
  it('cai no roxo com valor desconhecido', () => {
    expect(asAccent('sky')).toBe('sky');
    expect(asAccent('verde-limão')).toBe('purple');
  });
});
