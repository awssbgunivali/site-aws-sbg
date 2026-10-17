// Links vindos do banco (perfis, equipe, eventos) são digitados por usuários. O banco já
// barra o que não é http(s) (CHECK constraints), mas o front também filtra: um
// "javascript:..." num href/iframe executaria código no domínio do site (XSS).

/** Devolve a URL só se for http(s) válida; caso contrário, undefined (o link não é renderizado). */
export const safeUrl = (value: string | null | undefined): string | undefined => {
  if (!value) return undefined;
  try {
    const u = new URL(value.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined;
  } catch {
    return undefined;
  }
};

/** Converte um link do YouTube no endereço de embed; qualquer outra coisa vira null (não vai para o iframe). */
export const youtubeEmbedUrl = (value: string | null | undefined): string | null => {
  const url = safeUrl(value);
  if (!url) return null;
  const { hostname, pathname, searchParams } = new URL(url);
  const host = hostname.replace(/^(www\.|m\.)/, '');
  let id: string | null = null;
  if (host === 'youtu.be') id = pathname.slice(1);
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = searchParams.get('v') ?? pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1] ?? null;
  }
  return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
};
