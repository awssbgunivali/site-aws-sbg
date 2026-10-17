import { describe, expect, it } from 'vitest';
import { safeUrl, youtubeEmbedUrl } from './safeUrl';

describe('safeUrl', () => {
  it('aceita http(s)', () => {
    expect(safeUrl('https://exemplo.com/x')).toBe('https://exemplo.com/x');
  });
  it('recusa javascript:, data: e vazio', () => {
    expect(safeUrl('javascript:alert(1)')).toBeFalsy();
    expect(safeUrl('data:text/html,<b>x</b>')).toBeFalsy();
    expect(safeUrl('')).toBeFalsy();
    expect(safeUrl(undefined)).toBeFalsy();
  });
});

describe('youtubeEmbedUrl', () => {
  it('converte link normal e curto em embed', () => {
    expect(youtubeEmbedUrl('https://www.youtube.com/watch?v=abc123DEF45')).toContain('/embed/abc123DEF45');
    expect(youtubeEmbedUrl('https://youtu.be/abc123DEF45')).toContain('/embed/abc123DEF45');
  });
  it('ignora outros endereços', () => {
    expect(youtubeEmbedUrl('https://exemplo.com/video')).toBeFalsy();
  });
});
