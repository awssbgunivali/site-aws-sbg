import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowUpRight, Loader2, Send } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import { Cell, GridSection, SnapBox, Spacer } from '../components/grid/Grid';
import { useMyProfile } from '../lib/useMyProfile';
import { supabase } from '../lib/supabase';
import { fetchGroupRequests, submitGroupRequest, type GroupRequest } from '../lib/groupRequests';
import { useGroupsText } from '../i18n/groups';

const px = 'px-[calc(var(--cell)*0.3)]';

// Pedido de novo grupo (/grupos/novo): precisa de login; a administração da plataforma aprova no /admin
const NovoGrupo = () => {
  const r = useGroupsText().requests;
  const { ready, loggedIn, userId } = useMyProfile();
  const [form, setForm] = useState({ name: '', short: '', institution: '', city: '', country: '', message: '', contact: '' });
  const [mine, setMine] = useState<GroupRequest[]>([]);
  const [sending, setSending] = useState(false);

  const load = (uid: string) => fetchGroupRequests({ mine: uid }).then(setMine).catch(() => {});

  useEffect(() => {
    if (!userId) return;
    void Promise.resolve().then(() => load(userId));
    // E-mail da conta como contato padrão
    supabase.auth.getUser().then(({ data }) => setForm((f) => (f.contact ? f : { ...f, contact: data.user?.email ?? '' })));
  }, [userId]);

  if (!ready) return <div className="min-h-screen bg-ink grid-lines t-dark" aria-busy="true" />;
  if (!loggedIn) return <Navigate to="/login?next=/grupos/novo" replace />;

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const pending = mine.some((m) => m.status === 'pending');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await submitGroupRequest(form);
      toast.success(r.sent);
      setForm((f) => ({ ...f, name: '', short: '', institution: '', city: '', country: '', message: '' }));
      if (userId) await load(userId);
    } catch (err) {
      toast.error(r.error + (err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const input = (key: keyof typeof form, label: string, opts: { required?: boolean; max?: number; type?: string; ph?: string } = {}) => (
    <div>
      <label htmlFor={`req-${key}`} className="field-label">{label}</label>
      <input id={`req-${key}`} className="field" type={opts.type ?? 'text'} required={opts.required} maxLength={opts.max ?? 120} placeholder={opts.ph}
        value={form[key]} onChange={(e) => set({ [key]: e.target.value } as Partial<typeof form>)} />
    </div>
  );

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <PageHero eyebrow={r.cta} title={r.pageTitle} subtitle={r.pageSubtitle} accent="bg-mint" />
      <GridSection theme="light">
        {mine.length > 0 && (
          <>
            <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
              <p className={`h-[var(--cell)] flex items-center ${px} title shadow-[inset_0_-1px_0_var(--line)]`}>{r.mine}</p>
              {mine.map((m) => (
                <div key={m.id} className={`flex flex-col md:flex-row md:items-center gap-2 ${px} py-3 shadow-[inset_0_-1px_0_var(--line)]`}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{m.name}</p>
                    {m.review_note && <p className="text-xs text-muted">{m.review_note}</p>}
                  </div>
                  <span className={`badge ${m.status === 'approved' ? 'bg-mint text-ink' : m.status === 'rejected' ? 'bg-magenta text-ink' : 'bg-ink text-white'}`}>{r.status[m.status]}</span>
                  {m.group?.slug && <Link to={`/${m.group.slug}/dashboard`} className="gbtn gbtn-line">{r.openGroup} <ArrowUpRight size={14} /></Link>}
                </div>
              ))}
            </Cell>
            <Spacer />
          </>
        )}
        {!pending && (
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
            <form onSubmit={send}>
              <SnapBox className={`${px} py-4`}>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">{input('name', r.name, { required: true, max: 100, ph: r.namePh })}</div>
                  {input('short', r.short, { required: true, max: 40 })}
                  {input('institution', r.institution)}
                  {input('city', r.city, { max: 80 })}
                  {input('country', r.country, { max: 60 })}
                  <div className="md:col-span-2">{input('contact', r.contact, { required: true, type: 'email', max: 200 })}</div>
                  <div className="md:col-span-2">
                    <label htmlFor="req-message" className="field-label">{r.message}</label>
                    <textarea id="req-message" className="field h-28" maxLength={2000} value={form.message} onChange={(e) => set({ message: e.target.value })} />
                  </div>
                </div>
              </SnapBox>
              <button type="submit" disabled={sending} className="gbtn gbtn-primary w-full">
                {sending ? <Loader2 size={16} className="animate-spin" /> : <>{r.send} <Send size={16} /></>}
              </button>
            </form>
          </Cell>
        )}
      </GridSection>
      <Footer />
    </div>
  );
};

export default NovoGrupo;
