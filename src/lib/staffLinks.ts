import { supabase } from './supabase';
import type { LocalizedText } from '../groups/types';

// Links da equipe: lista única da plataforma (tabela staff_links). O administrador cadastra no /admin; líderes e
// core team de qualquer grupo leem (RLS). Público e membros comuns não enxergam.

export interface StaffLink {
  id: string;
  title: LocalizedText;
  description: LocalizedText | null;
  url: string;
  category: string | null;
  sort_order: number;
}

export type StaffLinkInput = Omit<StaffLink, 'id'>;

const COLUMNS = 'id, title, description, url, category, sort_order';

export async function fetchStaffLinks() {
  const { data, error } = await supabase
    .from('staff_links')
    .select(COLUMNS)
    .order('category', { ascending: true, nullsFirst: true })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as StaffLink[];
}

export async function saveStaffLink(input: StaffLinkInput, id?: string) {
  const payload = { ...input, updated_at: new Date().toISOString() };
  const { error } = id ? await supabase.from('staff_links').update(payload).eq('id', id) : await supabase.from('staff_links').insert(payload);
  if (error) throw error;
}

export async function deleteStaffLink(id: string) {
  const { error } = await supabase.from('staff_links').delete().eq('id', id);
  if (error) throw error;
}

/** Agrupa por categoria, na ordem em que aparecem (sem categoria = grupo "Geral", primeiro) */
export function groupByCategory(links: StaffLink[]) {
  const groups = new Map<string, StaffLink[]>();
  for (const link of links) {
    const key = link.category?.trim() || '';
    groups.set(key, [...(groups.get(key) ?? []), link]);
  }
  return [...groups.entries()];
}
