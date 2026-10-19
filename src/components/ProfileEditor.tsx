import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Award, Globe, Hammer, Loader2, Mail, Megaphone, Plus, Save, Trash2, User } from 'lucide-react';
import { FontAwesomeIcon, faGithub, faInstagram, faLinkedinIn } from '../lib/brandIcons';
import { Cell, SnapBox } from './grid/Grid';
import { useI18n } from '../i18n/context';
import { notifyAvatarChanged } from '../lib/useMyProfile';
import { fetchMyWallProfile, saveMyWallProfile, uploadAvatar, type MyWallProfile } from '../lib/members';
import { AWS_CERTS, CERT_LEVELS, certById, certImage, certTitle, type Cert } from '../data/awsCerts';
import { safeUrl } from '../lib/safeUrl';
import { removePublicFile } from '../lib/storageCleanup';

const BIO_MAX = 400;
/** Quantas certificações cabem no perfil (o banco aceita até 12) */
const CERTS_MAX = 10;

// Perfil inteiro num formulário só: nome e e-mail (usados no site) + foto, título, bio, redes e a
// opção de aparecer no mural de membros. Um botão de salvar. Âncora: /perfil#mural
const ProfileEditor = ({ userId, email, onSaved }: { userId: string; email: string; onSaved: (fullName: string) => void }) => {
  const { t } = useI18n();
  const p = t.profile;
  const location = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState<MyWallProfile | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMyWallProfile(userId)
      .then(setForm)
      .catch((err) => toast.error(p.wallError + (err as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Vindo de "Editar meu perfil no mural", rola até aqui
  useEffect(() => {
    if (form && location.hash === '#mural') setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }, [form, location.hash]);

  if (!form) return null;

  const set = <K extends keyof MyWallProfile>(key: K, value: MyWallProfile[K]) => setForm({ ...form, [key]: value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error(p.wallNameRequired);
      return;
    }
    // Link da badge: precisa ser um endereço http(s) válido (completa "https://" se colou só o domínio)
    const badLink = form.certifications.find((c) => c.url?.trim() && !safeUrl(/^https?:\/\//i.test(c.url.trim()) ? c.url.trim() : `https://${c.url.trim()}`));
    if (badLink) {
      toast.error(p.certsUrlInvalid);
      return;
    }
    // Builder Center: só endereços do builder.aws.com (completa "https://" se colou sem)
    const bc = form.builder_center.trim();
    if (bc && !/^(https:\/\/)?([a-z0-9-]+\.)*builder\.aws\.com\//i.test(bc)) {
      toast.error(p.builderCenterInvalid);
      return;
    }
    setSaving(true);
    try {
      const next = { ...form, full_name: form.full_name.trim() };
      if (avatarFile) next.avatar_url = await uploadAvatar(userId, avatarFile);
      await saveMyWallProfile(userId, next);
      setForm(next);
      if (next.avatar_url !== form.avatar_url) {
        notifyAvatarChanged(next.avatar_url || null);
        await removePublicFile('avatars', form.avatar_url);
      }
      setAvatarFile(null);
      onSaved(next.full_name);
      toast.success(p.wallSaved);
    } catch (err) {
      toast.error(p.wallError + (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const preview = avatarFile ? URL.createObjectURL(avatarFile) : form.avatar_url;
  const setCert = (i: number, patch: Partial<Cert>) => set('certifications', form.certifications.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const chosen = new Set(form.certifications.map((c) => c.id).filter(Boolean));
  const input = (key: 'headline' | 'linkedin' | 'github' | 'instagram' | 'website' | 'builder_center', label: React.ReactNode, placeholder?: string) => (
    <div>
      <label htmlFor={`profile-${key}`} className="field-label">{label}</label>
      <input id={`profile-${key}`} type="text" value={form[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} maxLength={key === 'headline' ? 80 : 300} className="field" />
    </div>
  );

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel reveal={0}>
      <div ref={ref} id="mural" className="scroll-mt-[calc(var(--cell)*1.5)] flex items-center gap-3 h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><User size={18} /></span>
        <h3 className="title flex-1">{p.wallTitle}</h3>
      </div>

      <form onSubmit={save}>
        <SnapBox className="p-[calc(var(--cell)*0.3)]">
          <p className="text-xs text-muted mb-5">{p.wallHint}</p>

          <div className="grid md:grid-cols-[auto_1fr] gap-6">
            {/* Foto */}
            <div>
              <label htmlFor="profile-avatar" className="field-label">{p.wallAvatar}</label>
              <div className="w-[calc(var(--cell)*3)] h-[calc(var(--cell)*3)] bg-mist overflow-hidden mb-2">
                {preview && <img src={preview} alt="" className="w-full h-full object-cover" />}
              </div>
              <input
                id="profile-avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
                className="text-xs max-w-[calc(var(--cell)*3.5)] file:mr-2 file:border-0 file:bg-ink file:text-white file:px-2 file:py-1 file:font-mono file:text-xs file:cursor-pointer"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4 content-start">
              <div>
                <label htmlFor="profile-name" className="field-label"><User size={12} /> {p.fullName}</label>
                <input id="profile-name" required type="text" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} maxLength={80} className="field" autoComplete="name" />
              </div>
              <div>
                <label htmlFor="profile-email" className="field-label"><Mail size={12} /> {p.email}</label>
                <input id="profile-email" disabled type="email" value={email} className="field" />
              </div>
              <div className="md:col-span-2">{input('headline', p.wallHeadline, p.wallHeadlinePh)}</div>
              <div className="md:col-span-2">
                <label htmlFor="profile-bio" className="field-label">{p.wallBio} <span className="ml-auto">{form.bio.length}/{BIO_MAX}</span></label>
                <textarea id="profile-bio" value={form.bio} placeholder={p.wallBioPh} maxLength={BIO_MAX} onChange={(e) => set('bio', e.target.value)} className="field h-28" />
              </div>
              {input('linkedin', <><FontAwesomeIcon icon={faLinkedinIn} /> LinkedIn</>, 'https://www.linkedin.com/in/…')}
              {input('github', <><FontAwesomeIcon icon={faGithub} /> GitHub</>, 'https://github.com/…')}
              {input('instagram', <><FontAwesomeIcon icon={faInstagram} /> Instagram</>, p.wallInstagramPh)}
              {input('website', <><Globe size={12} /> {p.wallWebsite}</>, 'https://…')}
              <div className="md:col-span-2">{input('builder_center', <><Hammer size={12} /> AWS Builder Center</>, 'https://builder.aws.com/community/@usuario')}</div>

              {/* Certificações AWS: escolhe na lista (a badge aparece ao lado) e cola o link da credencial */}
              {(
                <div className="md:col-span-2">
                  <span className="field-label"><Award size={12} /> {p.certsTitle}</span>
                  <p className="text-xs text-muted mb-3">{p.certsHint}</p>
                  <div className="space-y-3">
                    {form.certifications.map((c, i) => {
                      const cert = certById(c.id);
                      return (
                        <div key={i} className="grid gap-x-3 gap-y-2 items-center grid-cols-[calc(var(--cell)*0.9)_minmax(0,1fr)_var(--cell)] md:grid-cols-[calc(var(--cell)*0.9)_minmax(0,1fr)_minmax(0,1.2fr)_var(--cell)]">
                          <span className="w-[calc(var(--cell)*0.9)] h-[calc(var(--cell)*0.9)] flex items-center justify-center bg-mist" aria-hidden="true">
                            {cert ? <img src={certImage(cert.id)} alt="" className="w-full h-full object-contain" /> : <Award size={18} className="text-muted" />}
                          </span>
                          <select
                            value={c.id}
                            onChange={(e) => setCert(i, { id: e.target.value })}
                            aria-label={`${p.certsTitle} ${i + 1}`}
                            className="field min-w-0"
                          >
                            <option value="">{p.certsPick}</option>
                            {CERT_LEVELS.map((level) => (
                              <optgroup key={level.id} label={level.label}>
                                {AWS_CERTS.filter((x) => x.level === level.id).map((x) => (
                                  <option key={x.id} value={x.id} disabled={chosen.has(x.id) && x.id !== c.id}>{certTitle(x)}</option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => set('certifications', form.certifications.filter((_, j) => j !== i))}
                            aria-label={`${p.certsRemove}: ${cert ? certTitle(cert) : i + 1}`}
                            title={p.certsRemove}
                            className="w-[var(--cell)] h-[var(--cell)] flex items-center justify-center text-muted hover:text-magenta-strong shadow-[inset_0_0_0_1px_var(--line)] md:order-last"
                          >
                            <Trash2 size={16} />
                          </button>
                          <input
                            type="text"
                            inputMode="url"
                            value={c.url ?? ''}
                            onChange={(e) => setCert(i, { url: e.target.value })}
                            placeholder="https://www.credly.com/badges/…"
                            aria-label={`${p.certsUrl} ${i + 1}`}
                            className="field min-w-0 col-span-2 col-start-2 md:col-span-1 md:col-start-auto"
                            maxLength={300}
                          />
                        </div>
                      );
                    })}
                  </div>
                  {form.certifications.length < CERTS_MAX && (
                    <button type="button" onClick={() => set('certifications', [...form.certifications, { id: '' }])} className="gbtn gbtn-line mt-3 !justify-center">
                      <Plus size={16} /> {p.certsAdd}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {(
            <label className="mt-3 flex items-center gap-3 text-sm font-medium cursor-pointer">
              <input type="checkbox" checked={form.email_news} onChange={(e) => set('email_news', e.target.checked)} className="w-5 h-5 accent-[#7300E5]" />
              <Megaphone size={15} className="text-primary-strong" /> {p.emailNews}
            </label>
          )}
        </SnapBox>
        <button type="submit" disabled={saving} className="gbtn gbtn-primary w-full">
          {saving ? <Loader2 className="animate-spin mx-auto" size={18} /> : <>{p.wallSave} <Save size={16} /></>}
        </button>
      </form>
    </Cell>
  );
};

export default ProfileEditor;
