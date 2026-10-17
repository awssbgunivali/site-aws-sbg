import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, History, Loader2, Megaphone, Send, TestTube2, X } from 'lucide-react';
import { Cell, SnapBox } from './grid/Grid';
import { fmt, useI18n } from '../i18n/context';
import { useGroup, useGroupBase } from '../groups/context';
import EmailSettings from './EmailSettings';
import { countRecipients, draftForEvent, listAnnouncements, sendAnnouncement, type AnnounceableEvent, type Announcement, type AnnouncementDraft } from '../lib/announcements';

const px = 'px-[calc(var(--cell)*0.3)]';
const EMPTY: AnnouncementDraft = { subject: '', message: '', link: '' };

// Comunicados por e-mail para os membros (líder e core team). "Divulgar um evento" monta um
// rascunho com data, local, palestras e link; a pessoa revisa, manda um teste e envia.
const AnnouncementsAdmin = ({ events, prefill, leader }: { events: AnnounceableEvent[]; prefill: { event: AnnounceableEvent; nonce: number } | null; leader: boolean }) => {
  const { t, lang } = useI18n();
  const { group } = useGroup();
  const base = useGroupBase() ?? '';
  const siteUrl = `${window.location.origin}${base}`;
  const n = t.dashboard.news;
  const ref = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<AnnouncementDraft>(EMPTY);
  const [count, setCount] = useState<number | null>(null);
  const [history, setHistory] = useState<Announcement[]>([]);
  const [busy, setBusy] = useState<'test' | 'send' | null>(null);
  const [confirming, setConfirming] = useState(false);
  // O envio só funciona depois que o líder cadastra o servidor de e-mail do grupo
  const [emailReady, setEmailReady] = useState(false);

  const refresh = () => {
    countRecipients(group.id).then(setCount);
    listAnnouncements(group.id).then(setHistory);
  };
  useEffect(refresh, [group.id]);

  // "Avisar os membros" na lista de eventos
  useEffect(() => {
    if (!prefill) return;
    setDraft(draftForEvent(prefill.event, lang, siteUrl));
    setConfirming(false);
    setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill?.nonce]);

  const set = (patch: Partial<AnnouncementDraft>) => { setDraft((d) => ({ ...d, ...patch })); setConfirming(false); };
  const ready = draft.subject.trim() && draft.message.trim() && emailReady;

  const send = async (test: boolean) => {
    setBusy(test ? 'test' : 'send');
    try {
      const sent = await sendAnnouncement(group.id, draft, test);
      if (test) toast.success(n.sentTest);
      else {
        toast.success(fmt(n.sent, { n: String(sent) }));
        setDraft(EMPTY);
        refresh();
      }
    } catch (err) {
      toast.error(n.error + (err as Error).message);
    } finally {
      setBusy(null);
      setConfirming(false);
    }
  };

  const date = (iso: string) => new Date(iso).toLocaleDateString(t.locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      <div ref={ref} className="scroll-mt-[calc(var(--cell)*1.5)] flex items-stretch min-h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] shrink-0 flex items-center justify-center bg-magenta text-ink"><Megaphone size={18} /></span>
        <div className={`flex-1 min-w-0 self-center ${px} py-2`}>
          <h3 className="title truncate">{n.title}</h3>
          <p className="label text-muted">{count === null ? n.countUnknown : fmt(n.count, { n: String(count) })}</p>
        </div>
      </div>

      <EmailSettings leader={leader} onChange={setEmailReady} />

      <SnapBox className={`${px} py-4 space-y-4`}>
        <p className="text-xs text-muted">{n.hint}</p>

        {events.length > 0 && (
          <select
            value=""
            onChange={(e) => {
              const ev = events.find((x) => x.id === e.target.value);
              if (ev) { setDraft(draftForEvent(ev, lang, siteUrl)); setConfirming(false); }
            }}
            aria-label={n.useEvent}
            className="field"
          >
            <option value="">{n.useEvent}</option>
            {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
          </select>
        )}

        <div>
          <label htmlFor="news-subject" className="field-label">{n.subject}</label>
          <input id="news-subject" value={draft.subject} onChange={(e) => set({ subject: e.target.value })} maxLength={200} className="field" />
        </div>
        <div>
          <label htmlFor="news-message" className="field-label">{n.message} <span className="ml-auto">{draft.message.length}/5000</span></label>
          <textarea id="news-message" value={draft.message} onChange={(e) => set({ message: e.target.value })} maxLength={5000} className="field h-56 text-sm" />
        </div>
        <div>
          <label htmlFor="news-link" className="field-label">{n.link}</label>
          <input id="news-link" type="url" value={draft.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://" className="field" />
          <p className="text-xs text-muted mt-1.5">{n.linkHint}</p>
        </div>
      </SnapBox>

      {confirming ? (
        <div className="flex flex-col md:flex-row shadow-[inset_0_1px_0_var(--line)]">
          <p className={`flex-1 flex items-center gap-2 ${px} py-3 text-sm`}>
            <AlertTriangle size={16} className="text-magenta shrink-0" /> {fmt(n.confirm, { n: String(count ?? '?') })}
          </p>
          <div className="flex">
            <button type="button" onClick={() => setConfirming(false)} className="gbtn gbtn-line flex-1 md:flex-none"><X size={16} /> {t.dashboard.cancel}</button>
            <button type="button" onClick={() => send(false)} disabled={busy !== null} className="gbtn gbtn-primary flex-1 md:flex-none">
              {busy === 'send' ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} {n.confirmSend}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 shadow-[inset_0_1px_0_var(--line)]">
          <button type="button" onClick={() => send(true)} disabled={!ready || busy !== null} className="gbtn gbtn-line w-full">
            {n.test} {busy === 'test' ? <Loader2 size={16} className="animate-spin" /> : <TestTube2 size={16} />}
          </button>
          <button type="button" onClick={() => setConfirming(true)} disabled={!ready || busy !== null || count === 0} className="gbtn gbtn-primary w-full">
            {count === null ? n.sendAll : fmt(n.send, { n: String(count) })} <Send size={16} />
          </button>
        </div>
      )}

      {history.length > 0 && (
        <div className="shadow-[inset_0_1px_0_var(--line)]">
          <p className={`h-[calc(var(--cell)*0.6)] flex items-center gap-2 ${px} label !text-[0.65rem] uppercase tracking-widest text-muted`}><History size={12} /> {n.history}</p>
          <ul>
            {history.map((a) => (
              <li key={a.id} className={`flex items-center gap-3 min-h-[calc(var(--cell)*0.7)] ${px} shadow-[inset_0_1px_0_var(--line)] text-sm`}>
                <span className="flex-1 min-w-0 truncate">{a.subject}</span>
                <span className="text-xs text-muted shrink-0">{fmt(n.historyItem, { date: date(a.created_at), n: String(a.recipients) })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Cell>
  );
};

export default AnnouncementsAdmin;
