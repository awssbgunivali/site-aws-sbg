import { useState } from 'react';
import { toast } from 'sonner';
import { Link2, Loader2, Pencil, Plus, Trash2, Unlink, User, UserPlus } from 'lucide-react';
import { fmt, useI18n } from '../i18n/context';
import { uploadSpeakerPhoto } from '../lib/team';
import { useGroup } from '../groups/context';
import type { SpeakerProfile } from '../lib/eventSpeakers';
import {
  MAX_SPEAKERS_PER_TALK, MAX_SPEAKERS_TOTAL, countSpeakers, emptySpeaker, emptyTalk, fromAccount,
  type SpeakerForm, type TalkForm,
} from '../lib/talks';

// Cargos que podem palestrar, na ordem em que aparecem na lista
const PICK_GROUPS = ['speaker', 'core', 'leader'] as const;

// Palestras do evento no painel: cada uma com tema e um ou mais palestrantes, puxados de contas com o
// cargo Palestrante ou digitados. O formato salvo no banco fica em lib/talks.ts.
const TalksEditor = ({ talks, onChange, accounts }: { talks: TalkForm[]; onChange: (t: TalkForm[]) => void; accounts: SpeakerProfile[] }) => {
  const { t } = useI18n();
  const { group } = useGroup();
  const d = t.dashboard;
  const [uploading, setUploading] = useState<string | null>(null);
  const full = countSpeakers(talks) >= MAX_SPEAKERS_TOTAL;
  const usedIds = new Set(talks.flatMap((tk) => tk.speakers.map((sp) => sp.profile_id).filter(Boolean)));

  const setTalk = (ti: number, patch: Partial<TalkForm>) => onChange(talks.map((tk, i) => (i === ti ? { ...tk, ...patch } : tk)));
  const setSpeaker = (ti: number, si: number, patch: Partial<SpeakerForm>) =>
    setTalk(ti, { speakers: talks[ti].speakers.map((sp, j) => (j === si ? { ...sp, ...patch } : sp)) });
  const removeSpeaker = (ti: number, si: number) => setTalk(ti, { speakers: talks[ti].speakers.filter((_, j) => j !== si) });
  const addSpeaker = (ti: number, sp: SpeakerForm) => setTalk(ti, { speakers: [...talks[ti].speakers, sp] });

  const upload = async (ti: number, si: number, file: File) => {
    setUploading(`${ti}-${si}`);
    try {
      const url = await uploadSpeakerPhoto(group.id, file);
      setSpeaker(ti, si, { photo: url });
    } catch (err) {
      toast.error(d.toastSaveError + (err as Error).message);
    } finally {
      setUploading(null);
    }
  };

  const speakerRow = (ti: number, si: number, sp: SpeakerForm) => {
    // Vinculado a uma conta: dados do perfil, só leitura
    if (sp.profile_id) {
      return (
        <div key={si} className="flex items-center gap-3 p-2 border border-primary/60 bg-primary/5">
          <div className="w-12 h-12 shrink-0 border border-line overflow-hidden flex items-center justify-center text-muted">
            {sp.photo ? <img src={sp.photo} alt="" className="w-full h-full object-cover" /> : <User size={16} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{sp.name || '—'}</p>
            <p className="text-xs text-muted truncate">{sp.role || '—'}</p>
            <p className="text-[11px] text-primary flex items-center gap-1"><Link2 size={11} /> {d.linkedBadge}</p>
          </div>
          <button type="button" onClick={() => setSpeaker(ti, si, { profile_id: '' })} title={d.unlinkSpeakerHint} aria-label={`${d.unlinkSpeaker}: ${sp.name}`} className="w-10 h-10 shrink-0 flex items-center justify-center text-muted hover:text-primary border border-line">
            <Unlink size={16} />
          </button>
          <button type="button" onClick={() => removeSpeaker(ti, si)} title={d.removeSpeaker} aria-label={`${d.removeSpeaker}: ${sp.name}`} className="w-10 h-10 shrink-0 flex items-center justify-center text-muted hover:text-magenta border border-line">
            <Trash2 size={16} />
          </button>
        </div>
      );
    }
    const key = `${ti}-${si}`;
    return (
      <div key={si} className="grid gap-2 p-2 border border-line grid-cols-[3rem_minmax(0,1fr)_2.5rem] sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)_2.5rem]">
        {/* Foto (quadrada): aparece nos cards de eventos do site */}
        <label className="col-start-1 row-start-1 row-span-2 sm:row-span-3 relative w-12 h-12 border border-line cursor-pointer overflow-hidden flex items-center justify-center text-muted hover:text-primary" title={d.speakerPhoto}>
          {sp.photo ? <img src={sp.photo} alt="" className="w-full h-full object-cover" /> : uploading === key ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={d.speakerPhoto}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) upload(ti, si, file);
            }}
          />
        </label>
        <input value={sp.name} onChange={(e) => setSpeaker(ti, si, { name: e.target.value })} placeholder={d.speakerName} aria-label={d.speakerName} className="field min-w-0 col-start-2 row-start-1" maxLength={80} />
        <input value={sp.role} onChange={(e) => setSpeaker(ti, si, { role: e.target.value })} placeholder={d.speakerRole} aria-label={d.speakerRole} className="field min-w-0 col-start-2 row-start-2 sm:col-start-3 sm:row-start-1" maxLength={120} />
        <button type="button" onClick={() => removeSpeaker(ti, si)} title={d.removeSpeaker} aria-label={d.removeSpeaker} className="col-start-3 row-start-1 row-span-2 sm:col-start-4 sm:row-span-3 flex items-center justify-center text-muted hover:text-magenta border border-line">
          <Trash2 size={16} />
        </button>
        <input type="url" value={sp.linkedin} onChange={(e) => setSpeaker(ti, si, { linkedin: e.target.value })} placeholder={d.speakerLinkedin} aria-label={d.speakerLinkedin} className="field min-w-0 col-span-3 sm:col-span-1 sm:col-start-2 sm:row-start-2" />
        <input value={sp.instagram} onChange={(e) => setSpeaker(ti, si, { instagram: e.target.value })} placeholder={d.speakerInstagram} aria-label={d.speakerInstagram} className="field min-w-0 col-span-3 sm:col-span-1 sm:col-start-3 sm:row-start-2" maxLength={300} />
        <input value={sp.website} onChange={(e) => setSpeaker(ti, si, { website: e.target.value })} placeholder={d.speakerWebsite} aria-label={d.speakerWebsite} className="field min-w-0 col-span-3 sm:col-span-2 sm:col-start-2 sm:row-start-3" maxLength={300} />
      </div>
    );
  };

  return (
    <div className="min-w-0">
      <p className="text-xs text-muted mb-3">{d.talksHint}</p>
      {!accounts.length && <p className="text-xs text-muted mb-3">{d.pickSpeakerNone}</p>}

      <div className="space-y-4">
        {talks.map((tk, ti) => {
          const canAdd = tk.speakers.length < MAX_SPEAKERS_PER_TALK && !full;
          return (
            <fieldset key={ti} className="border border-line min-w-0">
              <legend className="sr-only">{fmt(d.talkLabel, { n: String(ti + 1) })}</legend>
              <div className="flex items-center justify-between gap-2 px-3 h-10 border-b border-line min-w-0">
                <span className="label !text-xs uppercase tracking-widest text-primary truncate">{fmt(d.talkLabel, { n: String(ti + 1) })}</span>
                <button type="button" onClick={() => onChange(talks.filter((_, i) => i !== ti))} className="shrink-0 flex items-center gap-1.5 text-xs text-muted hover:text-magenta">
                  <Trash2 size={13} /> {d.removeTalk}
                </button>
              </div>
              <div className="p-3 space-y-3 min-w-0">
                <input
                  value={tk.topic}
                  onChange={(e) => setTalk(ti, { topic: e.target.value })}
                  placeholder={d.speakerTopic}
                  aria-label={`${d.speakerTopic} (${fmt(d.talkLabel, { n: String(ti + 1) })})`}
                  className="field"
                  maxLength={160}
                />
                <p className="text-xs text-muted">{d.talkSpeakers}</p>
                <div className="space-y-2">{tk.speakers.map((sp, si) => speakerRow(ti, si, sp))}</div>
                {canAdd && (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {accounts.length > 0 && (
                      <div className="relative min-w-0">
                        <UserPlus size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary pointer-events-none" aria-hidden="true" />
                        <select
                          value=""
                          onChange={(e) => {
                            const account = accounts.find((a) => a.id === e.target.value);
                            if (account) addSpeaker(ti, fromAccount(emptySpeaker(), account));
                          }}
                          aria-label={`${d.pickSpeaker} (${fmt(d.talkLabel, { n: String(ti + 1) })})`}
                          className="field !pl-11 w-full min-w-0 cursor-pointer"
                        >
                          <option value="">{d.pickSpeaker}</option>
                          {PICK_GROUPS.map((role) => {
                            const group = accounts.filter((a) => (a.role ?? 'speaker') === role);
                            if (!group.length) return null;
                            return (
                              <optgroup key={role} label={d.roleLabels[role]}>
                                {group.map((a) => (
                                  <option key={a.id} value={a.id} disabled={usedIds.has(a.id)}>
                                    {a.full_name || '—'}{a.headline ? ` · ${a.headline}` : ''}
                                  </option>
                                ))}
                              </optgroup>
                            );
                          })}
                        </select>
                      </div>
                    )}
                    <button type="button" onClick={() => addSpeaker(ti, emptySpeaker())} className={`gbtn gbtn-line !justify-center ${accounts.length ? '' : 'sm:col-span-2'}`}>
                      <Pencil size={16} /> {d.typeSpeaker}
                    </button>
                  </div>
                )}
              </div>
            </fieldset>
          );
        })}
      </div>

      {!full && (
        <button type="button" onClick={() => onChange([...talks, emptyTalk()])} className="gbtn gbtn-line w-full !justify-center mt-3">
          <Plus size={16} /> {d.addTalk}
        </button>
      )}
    </div>
  );
};

export default TalksEditor;
