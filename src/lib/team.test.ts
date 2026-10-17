import { describe, expect, it, vi } from 'vitest';

vi.mock('./supabase', () => ({ supabase: {} }));
const { withGroupLeader } = await import('./team');

const leader = { id: 'u1', full_name: 'Ana Líder', headline: null, bio: null, avatar_url: null, linkedin: null, github: null, instagram: null, website: null, certifications: [] };
const manual = { name: 'Fulano', role: 'Líder antigo' };

describe('withGroupLeader', () => {
  it('a gestão atual usa o líder do grupo, mesmo com outro líder cadastrado à mão', () => {
    const years = withGroupLeader([{ year: 2026, leader: manual, core: [] }], leader, 'g1', 2026);
    expect(years[0].leader?.name).toBe('Ana Líder');
    expect(years[0].leader?.role).toEqual({ pt: 'Líder do grupo', en: 'Group Leader', es: 'Líder del grupo' });
  });
  it('cria a gestão atual quando ainda não existe, sem mexer nas passadas', () => {
    const years = withGroupLeader([{ year: 2025, leader: manual, core: [] }], leader, 'g1', 2026);
    expect(years.map((y) => y.year)).toEqual([2026, 2025]);
    expect(years[1].leader?.name).toBe('Fulano');
  });
  it('sem líder com conta, nada muda', () => {
    const before = [{ year: 2026, leader: manual, core: [] }];
    expect(withGroupLeader(before, null, 'g1', 2026)).toBe(before);
  });
});
