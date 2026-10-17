import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowUpRight, Eye, EyeOff, Globe, Loader2, Plus, UserCog } from 'lucide-react';

import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import { Cell, GridSection, SnapBox, Spacer } from '../components/grid/Grid';
import { supabase } from '../lib/supabase';
import { useMyProfile } from '../lib/useMyProfile';
import { useGroupsText } from '../i18n/groups';
import { slugify } from '../lib/groupRequests';
import PlatformAdmin from '../components/PlatformAdmin';
import GroupRequestsAdmin from '../components/GroupRequestsAdmin';
import StaffLinksAdmin from '../components/StaffLinksAdmin';

const px = 'px-[calc(var(--cell)*0.3)]';

interface AdminGroup {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  status: 'active' | 'hidden';
  domain: string | null;
  members: number;
  leader_name: string | null;
  leader_email: string | null;
  created_at: string;
}

// Painel da plataforma (só administradores): cria grupos, define o líder de cada um e esconde/mostra.
// Quem administra o resto de um grupo é o líder dele, em /<grupo>/dashboard.
const Admin = () => {
  const gt = useGroupsText();
  const a = gt.admin;
  const { ready, platformAdmin, loggedIn } = useMyProfile();
  const [groups, setGroups] = useState<AdminGroup[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', short_name: '', slug: '', leader_email: '' });
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_list_groups');
    if (error) {
      toast.error(a.error + error.message);
      setGroups([]);
      return;
    }
    setGroups((data as AdminGroup[]) ?? []);
  }, [a.error]);

  useEffect(() => {
    if (platformAdmin) void Promise.resolve().then(load);
  }, [platformAdmin, load]);

  // Ainda descobrindo quem é a pessoa logada
  if (!ready) return <div className="min-h-screen bg-ink grid-lines t-dark" aria-busy="true" />;
  if (!loggedIn) return <Navigate to="/login?next=/admin" replace />;
  if (!platformAdmin) {
    return (
      <div className="min-h-screen bg-ink text-white">
        <Header />
        <PageHero eyebrow="403" title={a.deniedTitle} subtitle={a.deniedText} accent="bg-magenta" pb={3}>
          <Spacer />
          <Cell c={[1, 2, 3]} s={[8, 6, 5]} rows={1} reveal={0.2}>
            <Link to="/" className="gbtn gbtn-primary w-full">{a.back}</Link>
          </Cell>
        </PageHero>
        <Footer />
      </div>
    );
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.rpc('create_group', {
      p_slug: form.slug,
      p_name: form.name,
      p_short_name: form.short_name,
      p_leader_email: form.leader_email,
    });
    setSaving(false);
    if (error) {
      toast.error(a.error + (/duplicate key/.test(error.message) ? a.slugTaken : error.message));
      return;
    }
    toast.success(a.created);
    setForm({ name: '', short_name: '', slug: '', leader_email: '' });
    setSlugTouched(false);
    load();
  };

  const toggle = async (g: AdminGroup) => {
    setBusy(g.id);
    const { error } = await supabase.rpc('set_group_status', { g: g.id, new_status: g.status === 'active' ? 'hidden' : 'active' });
    setBusy(null);
    if (error) toast.error(a.error + error.message);
    else load();
  };

  const changeDomain = async (g: AdminGroup) => {
    const domain = window.prompt(gt.domain.prompt.replace('{group}', g.name), g.domain ?? '');
    if (domain === null) return;
    setBusy(g.id);
    const { error } = await supabase.rpc('set_group_domain', { g: g.id, new_domain: domain });
    setBusy(null);
    if (error) toast.error(a.error + error.message);
    else {
      toast.success(gt.domain.saved);
      load();
    }
  };

  const changeLeader = async (g: AdminGroup) => {
    const email = window.prompt(a.leaderPrompt.replace('{group}', g.name), g.leader_email ?? '');
    if (!email?.trim()) return;
    setBusy(g.id);
    const { data, error } = await supabase.rpc('set_group_leader', { g: g.id, leader_email: email });
    setBusy(null);
    if (error) toast.error(a.error + error.message);
    else {
      toast.success(data === 'invited' ? a.leaderInvited : a.leaderSet);
      load();
    }
  };

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <PageHero eyebrow={a.eyebrow} title={a.title} subtitle={a.subtitle} accent="bg-magenta" />

      <GridSection theme="light">
        <GroupRequestsAdmin onApproved={load} />
        <Spacer />
        {/* Novo grupo */}
        <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel reveal={0}>
          <div className="flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
            <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Plus size={18} /></span>
            <h3 className="title flex-1">{a.newGroup}</h3>
          </div>
          <form onSubmit={create}>
            <SnapBox className="p-[calc(var(--cell)*0.3)]">
              <p className="text-xs text-muted mb-4">{a.newHint}</p>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label htmlFor="g-name" className="field-label">{a.fieldName}</label>
                  <input
                    id="g-name" required className="field" maxLength={100} placeholder="AWS Student Builder Group Minha Universidade"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="g-short" className="field-label">{a.fieldShort}</label>
                  <input
                    id="g-short" required className="field" maxLength={40} placeholder="Minha Universidade"
                    value={form.short_name}
                    onChange={(e) => setForm((f) => ({ ...f, short_name: e.target.value, slug: slugTouched ? f.slug : slugify(e.target.value) }))}
                  />
                </div>
                <div>
                  <label htmlFor="g-slug" className="field-label">{a.fieldSlug}</label>
                  <input
                    id="g-slug" required className="field font-mono" maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="minha-universidade"
                    value={form.slug}
                    onChange={(e) => { setSlugTouched(true); setForm((f) => ({ ...f, slug: slugify(e.target.value) })); }}
                  />
                  <p className="text-xs text-muted mt-1">{a.slugHint.replace('{slug}', form.slug || '…')}</p>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="g-leader" className="field-label">{a.fieldLeader}</label>
                  <input
                    id="g-leader" required type="email" className="field" placeholder="lider@exemplo.com"
                    value={form.leader_email}
                    onChange={(e) => setForm((f) => ({ ...f, leader_email: e.target.value }))}
                  />
                  <p className="text-xs text-muted mt-1">{a.leaderHint}</p>
                </div>
              </div>
            </SnapBox>
            <button type="submit" disabled={saving} className="gbtn gbtn-primary w-full">
              {saving ? <Loader2 className="animate-spin mx-auto" size={18} /> : <>{a.create} <Plus size={16} /></>}
            </button>
          </form>
        </Cell>
        <Spacer />

        {/* Grupos existentes */}
        <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
          <div className="flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
            <h3 className={`title flex-1 ${px}`}>{a.groups}</h3>
          </div>
          {!groups && <div className="h-[calc(var(--cell)*2)] flex items-center justify-center"><Loader2 className="animate-spin text-primary-strong" /></div>}
          {groups?.map((g) => (
            <div key={g.id} className="flex flex-col md:flex-row md:items-stretch shadow-[inset_0_1px_0_var(--line)]">
              <div className={`flex-1 min-w-0 self-center ${px} py-3`}>
                <p className="text-sm font-medium truncate flex items-center gap-2">
                  {g.name}
                  {g.status === 'hidden' && <span className="badge bg-ink text-white">{a.hidden}</span>}
                </p>
                <p className="text-xs text-muted break-words">
                  /{g.slug}{g.domain && <> · {g.domain}</>} · {g.members} {a.members} · {a.leader}: {g.leader_name || g.leader_email || '—'}
                </p>
              </div>
              <div className="flex shrink-0 shadow-[inset_0_1px_0_var(--line)] md:shadow-none">
                <Link to={`/${g.slug}/dashboard`} className="gbtn gbtn-line flex-1 md:flex-none">{a.manage} <ArrowUpRight size={14} /></Link>
                <button onClick={() => changeDomain(g)} disabled={busy === g.id} aria-label={`${gt.domain.action}: ${g.name}`} title={gt.domain.action}
                  className="w-[var(--cell)] h-[var(--cell)] flex items-center justify-center text-muted hover:text-primary-strong shadow-[inset_1px_0_0_var(--line)]">
                  <Globe size={16} />
                </button>
                <button onClick={() => changeLeader(g)} disabled={busy === g.id} aria-label={`${a.changeLeader}: ${g.name}`} title={a.changeLeader}
                  className="w-[var(--cell)] h-[var(--cell)] flex items-center justify-center text-muted hover:text-primary-strong shadow-[inset_1px_0_0_var(--line)]">
                  <UserCog size={16} />
                </button>
                <button onClick={() => toggle(g)} disabled={busy === g.id} aria-label={`${g.status === 'active' ? a.hide : a.show}: ${g.name}`} title={g.status === 'active' ? a.hide : a.show}
                  className="w-[var(--cell)] h-[var(--cell)] flex items-center justify-center text-muted hover:text-primary-strong shadow-[inset_1px_0_0_var(--line)]">
                  {busy === g.id ? <Loader2 size={16} className="animate-spin" /> : g.status === 'active' ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              </div>
            </div>
          ))}
        </Cell>
        <Spacer />
        <StaffLinksAdmin />
        <Spacer />
        <PlatformAdmin />
      </GridSection>

      <Footer />
    </div>
  );
};

export default Admin;
