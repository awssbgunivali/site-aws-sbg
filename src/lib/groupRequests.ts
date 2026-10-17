import { supabase } from './supabase';

// Pedidos de novo grupo: qualquer pessoa logada pede; o administrador da plataforma aprova (vira grupo) ou recusa.

export interface GroupRequest {
  id: string;
  name: string;
  short_name: string;
  institution: string | null;
  city: string | null;
  country: string | null;
  message: string | null;
  contact_email: string;
  status: 'pending' | 'approved' | 'rejected';
  review_note: string | null;
  group_id: string | null;
  created_at: string;
  group?: { slug: string } | null;
}

const COLUMNS = 'id, name, short_name, institution, city, country, message, contact_email, status, review_note, group_id, created_at, group:groups(slug)';

/** Os do usuário (RLS) ou, para o administrador, todos; `pendingOnly` filtra os em análise */
export async function fetchGroupRequests({ pendingOnly = false, mine }: { pendingOnly?: boolean; mine?: string } = {}) {
  let query = supabase.from('group_requests').select(COLUMNS).order('created_at', { ascending: false });
  if (pendingOnly) query = query.eq('status', 'pending');
  if (mine) query = query.eq('created_by', mine);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as GroupRequest[];
}

export async function submitGroupRequest(r: { name: string; short: string; institution: string; city: string; country: string; message: string; contact: string }) {
  const { error } = await supabase.rpc('submit_group_request', {
    p_name: r.name, p_short_name: r.short, p_institution: r.institution, p_city: r.city, p_country: r.country, p_message: r.message, p_contact_email: r.contact,
  });
  if (error) throw error;
}

export async function approveGroupRequest(id: string, slug: string) {
  const { error } = await supabase.rpc('approve_group_request', { req: id, p_slug: slug });
  if (error) throw error;
}

export async function rejectGroupRequest(id: string, note: string) {
  const { error } = await supabase.rpc('reject_group_request', { req: id, note });
  if (error) throw error;
}

/** Endereço sugerido a partir do nome curto: "Minha Universidade" -> "minha-universidade" */
export const slugify = (v: string) =>
  v.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
