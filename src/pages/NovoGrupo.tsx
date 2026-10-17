import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowUpRight, Loader2, Send } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import { Cell, GridSection, Spacer } from '../components/grid/Grid';
import { FormCell, FormGrid, type FieldSpan } from '../components/grid/FormGrid';
import { RowText } from '../components/grid/Rows';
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

  const input = (key: keyof typeof form, label: string, opts: { required?: boolean; max?: number; type?: string; ph?: string; span?: FieldSpan } = {}) => (
    <FormCell span={opts.span} label={label} htmlFor={`req-${key}`}>
      <input id={`req-${key}`} className="field" type={opts.type ?? 'text'} required={opts.required} maxLength={opts.max ?? 120} placeholder={opts.ph}
        value={form[key]} onChange={(e) => set({ [key]: e.target.value } as Partial<typeof form>)} />
    </FormCell>
  );

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <PageHero eyebrow={r.cta} title={r.pageTitle} subtitle={r.pageSubtitle} accent="bg-mint" />
      <GridSection theme="light">
        {mine.length > 0 && (
          <>
            <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
              <p className={`h-[var(--cell)] flex items-center ${px} title`}>{r.mine}</p>
              {mine.map((m) => (
                <div key={m.id} className="flex flex-col md:flex-row md:items-stretch shadow-[inset_0_1px_0_var(--line)]">
                  <RowText>
                    <p className="text-sm font-medium truncate">{m.name}</p>
                    {m.review_note && <p className="text-xs text-muted">{m.review_note}</p>}
                  </RowText>
                  <div className="flex shrink-0 shadow-[inset_0_1px_0_var(--line)] md:shadow-none">
                    <span className={`w-[calc(var(--cell)*3)] h-[var(--cell)] flex items-center justify-center label !text-xs shadow-[inset_1px_0_0_var(--line)] ${m.status === 'approved' ? 'bg-mint text-ink' : m.status === 'rejected' ? 'bg-magenta text-ink' : ''}`}>{r.status[m.status]}</span>
                    {m.group?.slug && <Link to={`/${m.group.slug}/dashboard`} className="gbtn gbtn-cell w-[calc(var(--cell)*4)]">{r.openGroup} <ArrowUpRight size={14} /></Link>}
                  </div>
                </div>
              ))}
            </Cell>
            <Spacer />
          </>
        )}
        {!pending && (
          <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
            <form onSubmit={send}>
              <FormGrid>
                {input('name', r.name, { required: true, max: 100, ph: r.namePh })}
                {input('short', r.short, { required: true, max: 40, span: 'half' })}
                {input('institution', r.institution, { span: 'half' })}
                {input('city', r.city, { max: 80, span: 'half' })}
                {input('country', r.country, { max: 60, span: 'half' })}
                {input('contact', r.contact, { required: true, type: 'email', max: 200 })}
                <FormCell label={r.message} htmlFor="req-message">
                  <textarea id="req-message" className="field resize-none block h-[calc(var(--cell)*3)]" maxLength={2000} value={form.message} onChange={(e) => set({ message: e.target.value })} />
                </FormCell>
              </FormGrid>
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
