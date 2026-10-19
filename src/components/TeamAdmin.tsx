import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { Eye, EyeOff, Link2, Loader2, Pencil, Plus, Save, Trash2, Users, X } from 'lucide-react';
import { Cell, SnapBox } from './grid/Grid';
import { fmt, useI18n } from '../i18n/context';
import { asset } from '../i18n/localized';
import { useGroup } from '../groups/context';
import { useGroupsText } from '../i18n/groups';
import { RowText } from './grid/Rows';
import { removePublicFile } from '../lib/storageCleanup';
import { ROLE_PRESETS, deleteTeamRow, setMemberRole, fetchHiddenTeamYears, fetchProfiles, fetchTeamRows, saveTeamRow, setTeamYearHidden, uploadTeamPhoto, type ProfileRow, type TeamPrefill, type TeamRow, type TeamRowInput } from '../lib/team';

const px = 'px-[calc(var(--cell)*0.3)]';

/** Cargos prontos, já nos 3 idiomas (o texto vem de i18n/groups.ts); 'custom' = o líder escreve */
type RoleKey = 'leader' | 'core' | 'custom';
const roleKeyOf = (r: TeamRow): RoleKey => (r.role?.pt === ROLE_PRESETS.leader.pt ? 'leader' : r.role?.pt === ROLE_PRESETS.core.pt ? 'core' : r.role?.pt ? 'custom' : r.is_leader ? 'leader' : 'core');

type Form = {
  roleKey: RoleKey;
  /** Perfil do membro ('' = sem vínculo) */
  profile_id: string;
  year: number;
  is_leader: boolean;
  name: string;
  rolePt: string; roleEn: string; roleEs: string;
  bioPt: string; bioEn: string; bioEs: string;
  photo_url: string;
  certifications: string;
  linkedin: string; github: string; builder_center: string;
  sort_order: number;
};

const emptyForm = (year: number): Form => ({
  roleKey: 'core', profile_id: '', year, is_leader: false, name: '',
  rolePt: '', roleEn: '', roleEs: '', bioPt: '', bioEn: '', bioEs: '',
  photo_url: '', certifications: '', linkedin: '', github: '', builder_center: '', sort_order: 0,
});

const rowToForm = (r: TeamRow): Form => ({
  roleKey: roleKeyOf(r), profile_id: r.profile_id ?? '', year: r.year, is_leader: r.is_leader, name: r.name,
  rolePt: r.role?.pt ?? '', roleEn: r.role?.en ?? '', roleEs: r.role?.es ?? '',
  bioPt: r.bio?.pt ?? '', bioEn: r.bio?.en ?? '', bioEs: r.bio?.es ?? '',
  photo_url: r.photo_url ?? '', certifications: (r.certifications ?? []).join(', '),
  linkedin: r.linkedin ?? '', github: r.github ?? '', builder_center: r.builder_center ?? '', sort_order: r.sort_order ?? 0,
});

const clean = (v: string) => v.trim() || null;

const formToInput = (f: Form): Omit<TeamRowInput, "group_id"> => {
  const trio = (pt: string, en: string, es: string) => {
    const out: { pt?: string; en?: string; es?: string } = {};
    if (pt.trim()) out.pt = pt.trim();
    if (en.trim()) out.en = en.trim();
    if (es.trim()) out.es = es.trim();
    return out;
  };
  const bio = trio(f.bioPt, f.bioEn, f.bioEs);
  return {
    profile_id: clean(f.profile_id),
    year: f.year,
    is_leader: f.roleKey === 'leader' ? true : f.roleKey === 'core' ? false : f.is_leader,
    name: f.name.trim(),
    role: f.roleKey === 'custom' ? trio(f.rolePt, f.roleEn, f.roleEs) : { ...ROLE_PRESETS[f.roleKey] },
    bio: bio.pt ? bio : null,
    photo_url: clean(f.photo_url),
    certifications: f.certifications.split(',').map((c) => c.trim()).filter(Boolean),
    linkedin: clean(f.linkedin),
    github: clean(f.github),
    builder_center: clean(f.builder_center),
    sort_order: Number(f.sort_order) || 0,
  };
};

interface TeamAdminProps {
  /** Vem do botão "Adicionar à Equipe" no painel de Membros: abre o formulário já preenchido
   * com o que a pessoa já tem no perfil, em vez de recadastrar tudo do zero. */
  prefill?: TeamPrefill | null;
  onPrefillHandled?: () => void;
}

// Painel do líder: edita a equipe mostrada no site (tabela team_members).
const TeamAdmin = ({ prefill, onPrefillHandled }: TeamAdminProps) => {
  const { t } = useI18n();
  const { group } = useGroup();
  const ta = t.dashboard.teamAdmin;
  const tt = useGroupsText().team;
  const [rows, setRows] = useState<TeamRow[]>([]);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [editing, setEditing] = useState<{ id?: string; form: Form } | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  // Gestões ocultas: cadastradas aqui, mas fora da página da Equipe (ex.: a próxima, antes da virada)
  const [hiddenYears, setHiddenYears] = useState<Set<number>>(new Set());
  const [togglingYear, setTogglingYear] = useState(false);
  // Contas para vincular (a policy só libera a lista para core e líder)
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  useEffect(() => {
    fetchProfiles(group.id).then(setProfiles).catch(() => setProfiles([]));
  }, [group.id]);

  useEffect(() => {
    if (!prefill) return;
    setPhotoFile(null);
    // Vem de um membro: já fica vinculado ao perfil; o cargo é escolhido aqui (líder ou core team)
    setEditing({ form: { ...emptyForm(year), ...prefill, rolePt: '', roleKey: prefill.is_leader && year !== new Date().getFullYear() ? 'leader' : 'core' } });
    onPrefillHandled?.();
    // Só quando o pai manda um novo pré-preenchimento; "year" mudar sozinho não deve reabrir o form
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);

  const load = () =>
    Promise.all([fetchTeamRows(group.id), fetchHiddenTeamYears(group.id)])
      .then(([r, hidden]) => {
        setRows(r);
        setHiddenYears(hidden);
        if (r.length && !r.some((x) => x.year === year)) setYear(r[0].year);
      })
      .catch((err) => toast.error(ta.error + err.message));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const years = useMemo(() => [...new Set([...rows.map((r) => r.year), year])].sort((a, b) => b - a), [rows, year]);
  const ofYear = rows.filter((r) => r.year === year);
  // Gestão atual: o líder é o líder do grupo (cargo no grupo), mostrado automaticamente
  const currentYear = new Date().getFullYear();
  const isCurrent = year === currentYear;
  const groupLeader = profiles.find((x) => !x.pending && x.role === 'leader');

  const yearHidden = hiddenYears.has(year);

  const toggleYearHidden = async (y: number, hidden: boolean, quiet = false) => {
    setTogglingYear(true);
    try {
      await setTeamYearHidden(group.id, y, hidden);
      setHiddenYears((cur) => {
        const next = new Set(cur);
        if (hidden) next.add(y);
        else next.delete(y);
        return next;
      });
      if (!quiet) toast.success(fmt(hidden ? ta.yearHidden : ta.yearShown, { year: String(y) }));
    } catch (err) {
      if (!quiet) toast.error(ta.error + (err as Error).message);
    } finally {
      setTogglingYear(false);
    }
  };

  // Gestão nova já nasce oculta: dá para cadastrar e dar acesso antes da virada sem aparecer no site
  const addYear = () => {
    const next = Math.max(...years, new Date().getFullYear()) + 1;
    setYear(next);
    toggleYearHidden(next, true, true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const form = { ...editing.form };
      // Com vínculo, o nome vem do perfil do membro (a foto e o resto, também, na hora de exibir)
      const linked = profiles.find((x) => x.id === form.profile_id);
      if (linked) form.name = linked.full_name || linked.email || form.name;
      if (!linked && photoFile) form.photo_url = await uploadTeamPhoto(group.id, photoFile);
      const previous = editing.id ? rows.find((r) => r.id === editing.id)?.photo_url : null;
      await saveTeamRow({ ...formToInput(form), group_id: group.id }, editing.id);
      // Foto trocada: apaga a antiga do armazenamento
      if (previous && previous !== form.photo_url) await removePublicFile('team', previous);
      toast.success(ta.saved);
      setEditing(null);
      setPhotoFile(null);
      load();
    } catch (err) {
      toast.error(ta.error + (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: TeamRow) => {
    if (!window.confirm(fmt(ta.removeConfirm, { name: row.name }))) return;
    try {
      await deleteTeamRow(row.id);
      await removePublicFile('team', row.photo_url);
      // Tirar da página da Equipe NÃO tira o acesso: o cargo (Dashboard e Studio) é um à parte, em Membros.
      // Se a pessoa ainda é core team, pergunta se o acesso também deve sair.
      const person = row.profile_id ? profiles.find((x) => x.id === row.profile_id) : undefined;
      if (person?.role === 'core' && window.confirm(fmt(ta.removeAccessConfirm, { name: row.name }))) {
        await setMemberRole(group.id, person.id, 'member');
        toast.success(fmt(ta.accessRemoved, { name: row.name }));
      } else {
        toast.success(ta.removed);
      }
      load();
    } catch (err) {
      toast.error(ta.error + (err as Error).message);
    }
  };

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setEditing((cur) => (cur ? { ...cur, form: { ...cur.form, [key]: value } } : cur));

  const linked = editing ? profiles.find((x) => x.id === editing.form.profile_id) : undefined;

  const field = (key: keyof Form, label: string, opts: { textarea?: boolean; required?: boolean; type?: string } = {}) => (
    <div>
      <label htmlFor={`team-${key}`} className="field-label">{label}</label>
      {opts.textarea ? (
        <textarea id={`team-${key}`} value={String(editing!.form[key])} onChange={(e) => set(key, e.target.value as never)} className="field h-24" />
      ) : (
        <input
          id={`team-${key}`}
          type={opts.type ?? 'text'}
          required={opts.required}
          value={String(editing!.form[key])}
          onChange={(e) => set(key, (opts.type === 'number' ? Number(e.target.value) : e.target.value) as never)}
          className="field"
        />
      )}
    </div>
  );

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
      <div className="flex items-stretch min-h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Users size={18} /></span>
        <h3 className={`title flex-1 self-center ${px}`}>{ta.title}</h3>
        <button
          onClick={() => toggleYearHidden(year, !yearHidden)}
          disabled={togglingYear}
          title={`${yearHidden ? ta.showYear : ta.hideYear} (${year})`}
          aria-label={`${yearHidden ? ta.showYear : ta.hideYear} (${year})`}
          aria-pressed={yearHidden}
          className={`w-[var(--cell)] shrink-0 flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] transition-colors ${yearHidden ? 'bg-ink text-white' : 'text-primary-strong hover:bg-[var(--bg-hover)]'}`}
        >
          {togglingYear ? <Loader2 size={16} className="animate-spin" /> : yearHidden ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
        <button onClick={() => { setPhotoFile(null); setEditing({ form: emptyForm(year) }); }} className="gbtn gbtn-primary">
          <span className="hidden sm:inline">{ta.add}</span> <Plus size={16} />
        </button>
      </div>

      {/* Seletor de gestão */}
      <div className="flex overflow-x-auto shadow-[inset_0_-1px_0_var(--line)]">
        {years.map((y) => (
          <button
            key={y}
            onClick={() => setYear(y)}
            className={`shrink-0 h-[var(--cell)] px-[calc(var(--cell)*0.4)] label !text-sm flex items-center gap-2 shadow-[inset_-1px_0_0_var(--line)] ${y === year ? 'bg-ink text-white' : 'hover:bg-[var(--bg-hover)]'}`}
          >
            {ta.year} {y}
            {hiddenYears.has(y) && <EyeOff size={13} aria-label={t.dashboard.hiddenBadge} />}
          </button>
        ))}
        <button onClick={addYear} className="shrink-0 h-[var(--cell)] px-[calc(var(--cell)*0.4)] label !text-sm flex items-center gap-2 hover:bg-[var(--bg-hover)]">
          <Plus size={14} /> {ta.newYear}
        </button>
      </div>

      {yearHidden && (
        <SnapBox className={`${px} py-3 bg-mist shadow-[inset_0_-1px_0_var(--line)]`}>
          <p className="text-xs text-muted flex items-start gap-2"><EyeOff size={14} className="shrink-0 mt-0.5" /> {ta.hiddenYearHint}</p>
        </SnapBox>
      )}

      {isCurrent && (
        <div className="flex items-stretch min-h-[var(--cell)] bg-mist/50 shadow-[inset_0_-1px_0_var(--line)]">
          <span className="w-[var(--cell)] shrink-0 bg-mist overflow-hidden">
            {groupLeader?.avatar_url && <img src={asset(groupLeader.avatar_url)} alt="" className="w-full h-full object-cover" />}
          </span>
          <RowText>
            <p className="title !text-sm sm:!text-base truncate">
              {groupLeader ? groupLeader.full_name || groupLeader.email : tt.noLeader}
              <span className="badge bg-primary text-ink ml-2 align-middle">{ta.leaderTag}</span>
              <span className="badge bg-ink text-white ml-1 align-middle">{tt.autoLeader}</span>
            </p>
            <p className="text-xs text-muted">{tt.autoLeaderHint}</p>
          </RowText>
        </div>
      )}
      {ofYear.length === 0 && !isCurrent ? (
        <SnapBox className={`${px} py-[calc(var(--cell)*0.3)]`}><p className="text-sm text-muted">{ta.empty}</p></SnapBox>
      ) : (
        ofYear.map((row, i) => (
          <div key={row.id} className={`flex items-stretch min-h-[var(--cell)] ${i > 0 ? 'shadow-[inset_0_1px_0_var(--line)]' : ''}`}>
            <span className="w-[var(--cell)] shrink-0 bg-mist overflow-hidden">
              {(() => {
                const photo = profiles.find((x) => x.id === row.profile_id)?.avatar_url || row.photo_url;
                return photo ? <img src={asset(photo)} alt="" className="w-full h-full object-cover" /> : null;
              })()}
            </span>
            <div className={`flex-1 min-w-0 self-center ${px} py-2`}>
              <p className="title !text-sm sm:!text-base truncate">
                {row.name} {row.is_leader && <span className="badge bg-primary text-ink ml-2 align-middle">{ta.leaderTag}</span>}
                {row.is_leader && isCurrent && <span className="block text-xs text-muted font-normal mt-0.5">{tt.ignored}</span>}
                {row.profile_id && <Link2 size={13} className="inline ml-2 align-middle text-primary-strong" aria-label={ta.linked} />}
              </p>
              <p className="text-xs text-muted truncate">{row.role?.pt}</p>
            </div>
            <button onClick={() => { setPhotoFile(null); setEditing({ id: row.id, form: rowToForm(row) }); }} aria-label={ta.edit} className="w-[var(--cell)] shrink-0 flex items-center justify-center shadow-[inset_1px_0_0_var(--line)] hover:bg-[var(--bg-hover)]">
              <Pencil size={16} />
            </button>
            <button onClick={() => remove(row)} aria-label={fmt(ta.removeConfirm, { name: row.name })} className="w-[var(--cell)] shrink-0 flex items-center justify-center text-red-600 shadow-[inset_1px_0_0_var(--line)] hover:bg-red-600 hover:text-white transition-colors">
              <Trash2 size={16} />
            </button>
          </div>
        ))
      )}

      {/* Formulário (modal) */}
      <AnimatePresence>
        {editing && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditing(null)} className="absolute inset-0 bg-ink/90" />
            <motion.form
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
              onSubmit={save}
              className="relative card t-dark w-full max-w-2xl max-h-[88vh] overflow-y-auto"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between h-[var(--cell)] bg-[var(--bg)] shadow-[inset_0_-1px_0_var(--line)]">
                <h2 className={`title ${px}`}>{editing.id ? ta.edit : ta.add} · {ta.year} {editing.form.year}</h2>
                <button type="button" onClick={() => setEditing(null)} className="w-[var(--cell)] h-full flex items-center justify-center hover:text-primary"><X size={20} /></button>
              </div>

              <div className="p-[calc(var(--cell)*0.4)] grid md:grid-cols-2 gap-4">
                {/* Vínculo com o perfil do membro: nome, foto, bio, redes e certificações passam a vir de lá */}
                <div className="md:col-span-2">
                  <label htmlFor="team-link" className="field-label"><Link2 size={12} /> {ta.linkProfile}</label>
                  <select
                    id="team-link"
                    value={editing.form.profile_id}
                    onChange={(e) => {
                      const picked = profiles.find((x) => x.id === e.target.value);
                      setEditing((cur) => {
                        if (!cur) return cur;
                        // Membro escolhido: o cargo já sugere líder/core pelo cargo dele no grupo
                        const roleKey: RoleKey = picked ? (picked.role === 'leader' ? 'leader' : cur.form.roleKey === 'custom' ? 'custom' : cur.form.roleKey) : cur.form.roleKey;
                        return { ...cur, form: { ...cur.form, profile_id: e.target.value, roleKey, name: picked?.full_name || picked?.email || cur.form.name } };
                      });
                    }}
                    className="field"
                  >
                    <option value="">{ta.linkProfileNone}</option>
                    {(['leader', 'core', 'speaker', 'member'] as const).map((role) => {
                      const members = profiles.filter((x) => !x.pending && x.role === role);
                      if (!members.length) return null;
                      return (
                        <optgroup key={role} label={t.dashboard.roleLabels[role]}>
                          {[...members]
                            .sort((x, y) => (x.full_name ?? '').localeCompare(y.full_name ?? ''))
                            .map((x) => <option key={x.id} value={x.id}>{x.full_name || x.email}</option>)}
                        </optgroup>
                      );
                    })}
                  </select>
                  <p className="text-xs text-muted mt-1.5">{linked ? tt.linkedInfo.replace('{name}', linked.full_name || linked.email || '') : `${ta.linkProfileHint} ${tt.manualHint}`}</p>
                </div>

                {/* Sem vínculo: nome digitado à mão. Com vínculo, vem do perfil. */}
                {!linked && <div className="md:col-span-2">{field('name', ta.name, { required: true })}</div>}

                {/* Cargo: lista pronta (já traduzida); "Outro" libera o texto nos 3 idiomas */}
                <div className="md:col-span-2">
                  <label htmlFor="team-roleKey" className="field-label">{tt.roleLabel}</label>
                  <select id="team-roleKey" value={editing.form.roleKey} onChange={(e) => set('roleKey', e.target.value as RoleKey)} className="field">
                    {editing.form.year !== currentYear && <option value="leader">{tt.roleLeader}</option>}
                    <option value="core">{tt.roleCore}</option>
                    <option value="custom">{tt.roleCustom}</option>
                  </select>
                  <p className="text-xs text-muted mt-1.5">{tt.roleHint}</p>
                </div>
                {editing.form.roleKey === 'custom' && (
                  <>
                    <div className="md:col-span-2">{field('rolePt', ta.rolePt, { required: true })}</div>
                    {field('roleEn', ta.roleEn)}
                    {field('roleEs', ta.roleEs)}
                    <label className="md:col-span-2 flex items-center gap-3 text-sm cursor-pointer">
                      <input type="checkbox" checked={editing.form.is_leader} onChange={(e) => set('is_leader', e.target.checked)} className="w-4 h-4 accent-[#AD5CFF]" />
                      {ta.isLeader}
                    </label>
                  </>
                )}

                {/* Só sem vínculo: foto, bio, certificações e redes digitadas à mão */}
                {!linked && (
                  <>
                    <div className="md:col-span-2">
                      <label className="field-label">{ta.photo}</label>
                      <div className="flex items-center gap-4">
                        {(photoFile || editing.form.photo_url) && (
                          <img
                            src={photoFile ? URL.createObjectURL(photoFile) : asset(editing.form.photo_url)}
                            alt=""
                            className="w-[var(--cell)] h-[var(--cell)] object-cover shrink-0"
                          />
                        )}
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)} className="field file:mr-3 file:border-0 file:bg-primary file:text-ink file:px-3 file:py-1.5 file:font-mono file:text-xs file:cursor-pointer" />
                      </div>
                    </div>
                    <div className="md:col-span-2">{field('bioPt', ta.bioPt, { textarea: true })}</div>
                    {field('bioEn', ta.bioEn, { textarea: true })}
                    {field('bioEs', ta.bioEs, { textarea: true })}
                    <div className="md:col-span-2">{field('certifications', ta.certifications)}</div>
                    {field('linkedin', ta.linkedin, { type: 'url' })}
                    {field('github', ta.github, { type: 'url' })}
                  </>
                )}
                {field('builder_center', ta.builderCenter, { type: 'url' })}
                {field('sort_order', ta.order, { type: 'number' })}
              </div>

              <button type="submit" disabled={saving} className="gbtn gbtn-primary w-full sticky bottom-0">
                {saving ? <Loader2 className="animate-spin mx-auto" size={18} /> : <>{ta.save} <Save size={16} /></>}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </Cell>
  );
};

export default TeamAdmin;
