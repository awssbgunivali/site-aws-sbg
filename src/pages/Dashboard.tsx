import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mail, Calendar, Users, Eye, CheckCircle, 
  X, Plus, Save, Loader2, Trash2, AlertTriangle, ArrowRight, Megaphone, EyeOff, Pencil } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import GalleryAdmin from '../components/GalleryAdmin';
import SponsorsAdmin from '../components/SponsorsAdmin';
import EventSponsorsPicker from '../components/EventSponsorsPicker';
import { fetchSponsorRows, type SponsorRow } from '../lib/sponsors';
import TeamAdmin from '../components/TeamAdmin';
import AnnouncementsAdmin from '../components/AnnouncementsAdmin';
import type { AnnounceableEvent } from '../lib/announcements';
import MembersAdmin from '../components/MembersAdmin';
import GroupSettings from '../components/GroupSettings';
import StaffLinks from '../components/StaffLinks';
import { useGroup, useGroupBase } from '../groups/context';
import { memberAreaEnabled, memberWallEnabled } from '../groups/config';
import { useGroupsText } from '../i18n/groups';
import { fetchProfiles } from '../lib/team';
import UserAvatar from '../components/UserAvatar';
import { useMyProfile } from '../lib/useMyProfile';
import { profileToTeamPrefill, type ProfileRow, type TeamPrefill } from '../lib/team';
import { asRole, isLeader, isSpeaker, isStaff } from '../lib/roles';
import { Navigate, useNavigate } from 'react-router-dom';
import { Link } from '../groups/GroupLink';
import { Block, Cell, GridSection, SnapBox, Spacer } from '../components/grid/Grid';
import { useGrid } from '../components/grid/gridContext';
import { tabSpans } from '../lib/tabSpans';
import { usePanelCols } from '../components/grid/formSpans';
import { fmt, useI18n } from '../i18n/context';
import { toast } from 'sonner';
import { eventDate, fromFormFields, isPastEvent, toFormFields } from '../lib/eventDate';
import type { EventSpeakerRow, SpeakerProfile } from '../lib/eventSpeakers';
import { fromTalks, talksProblem, toTalks, type TalkForm } from '../lib/talks';
import TalksEditor from '../components/TalksEditor';
import { DateField, TimeField } from '../components/DateTimeFields';
import type { EventKind } from '../lib/studentDay';

/** Evento como vem do banco (tabela events) */
interface DashEvent {
  id: string;
  group_id: string;
  title: string;
  description: string | null;
  date: string;
  location: string | null;
  meetup_url: string | null;
  video_url: string | null;
  agenda: string | null;
  kind: string | null;
  cfp_url: string | null;
  speakers: EventSpeakerRow[] | null;
  sponsor_ids: string[] | null;
  is_hidden: boolean;
}

/** Quem está logado: conta + perfil + cargo no grupo */
interface DashProfile {
  id: string;
  email?: string | null;
  full_name: string | null;
  role: string | null;
}

/** Inscrito num evento (com o perfil junto) */
interface Attendee {
  created_at: string;
  profiles: { full_name: string | null; email: string | null } | null;
}

/** Mensagem de um erro qualquer (Error, erro do Supabase ou texto) */
const errorMessage = (err: unknown) => (err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : String(err));

// kind: 'meetup' | 'scd' (Student Community Day, que liga o destaque na Home e em Eventos)
const emptyEventForm = () => ({ kind: 'meetup' as EventKind, cfp_url: '', title: '', date: '', time: '', location: '', description: '', meetup_url: '', video_url: '', agenda: '', talks: [] as TalkForm[], sponsor_ids: [] as string[], is_hidden: false });

const Dashboard: React.FC = () => {
  const { t } = useI18n();
  const d = t.dashboard;
  const g = useGroupsText().dashboard;
  const { group } = useGroup();
  const base = useGroupBase() ?? '';
  const { cols } = useGrid();
  // Largura do painel em células (chamado antes dos retornos antecipados: regra dos hooks)
  const panelColsHook = usePanelCols();
  const MEMBER_AREA_ENABLED = memberAreaEnabled(group);
  const MEMBER_WALL_ENABLED = memberWallEnabled(group);
  const navigate = useNavigate();
  const { avatarUrl } = useMyProfile();
  const [profile, setProfile] = useState<DashProfile | null>(null);
  const [events, setEvents] = useState<DashEvent[]>([]);
  const [loading, setLoading] = useState(true);
  // "Adicionar à Equipe" no painel de Membros abre o form da Equipe do site já preenchido
  const [teamPrefill, setTeamPrefill] = useState<TeamPrefill | null>(null);
  const [activeTab, setActiveTab] = useState<keyof ReturnType<typeof useGroupsText>['dashboard']['tabs'] | null>(null);

  // Estados para Modais
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);  
  const [selectedEvent, setSelectedEvent] = useState<DashEvent | null>(null);
  const [eventInscritos, setEventInscritos] = useState<Attendee[]>([]);
  const [loadingInscritos, setLoadingInscritos] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // Evento com a visibilidade sendo trocada pelo botão de olho da lista
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Form de Evento
  const [formData, setFormData] = useState(emptyEventForm);
  // "Avisar os membros" num evento: preenche o comunicado por e-mail
  const [announce, setAnnounce] = useState<{ event: AnnounceableEvent; nonce: number } | null>(null);
  // Contas com o cargo Palestrante, para puxar direto do perfil no cadastro do evento
  const [speakerAccounts, setSpeakerAccounts] = useState<SpeakerProfile[]>([]);
  // Apoiadores cadastrados (para vincular ao evento); vazio se a tabela ainda não existe
  const [sponsorOptions, setSponsorOptions] = useState<SponsorRow[]>([]);

  useEffect(() => {
    fetchData();
    fetchSponsorRows(group.id, { all: true }).then(setSponsorOptions).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.id]);

  // Login perdido (saiu em outra aba ou a sessão expirou): o painel continuaria na
  // tela, mas as requisições sairiam como "não logado" e o banco responderia "permission denied".
  // Em vez disso, avisa e volta para o login.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        toast.error(d.sessionLost);
        navigate('/login', { replace: true });
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate, d.sessionLost]);

  const fetchData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const uid = session.user.id;
      const [{ data: profileData }, { data: member }, { data: admin }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, email').eq('id', uid).single(),
        supabase.from('group_members').select('role').eq('group_id', group.id).eq('user_id', uid).maybeSingle(),
        supabase.rpc('is_platform_admin'),
      ]);
      // Administrador da plataforma tem acesso de líder em qualquer grupo
      const role = member?.role ?? (admin === true ? 'leader' : null);
      setProfile({ id: uid, email: profileData?.email ?? session.user.email, full_name: profileData?.full_name ?? null, role });

      if (isStaff(role)) {
        const [{ data }, members] = await Promise.all([
          supabase.from('events').select('*').eq('group_id', group.id).order('date', { ascending: true }),
          // Palestrante, core team e líder do grupo podem aparecer como palestrantes de um evento
          fetchProfiles(group.id).catch(() => []),
        ]);
        setEvents(data || []);
        setSpeakerAccounts(
          members
            .filter((m) => !m.pending && ['speaker', 'core', 'leader'].includes(m.role))
            .map((m) => ({ id: m.id, full_name: m.full_name, headline: m.headline, avatar_url: m.avatar_url, linkedin: m.linkedin, github: m.github, role: m.role }) as SpeakerProfile),
        );
      } else {
        const { data: userEvents } = await supabase.from('registrations').select('*, events!inner(*)').eq('user_id', uid).eq('events.group_id', group.id);
        setEvents(userEvents?.map(r => r.events) || []);
      }
    }
    setLoading(false);
  };

  // --- Lógica de Admin ---

    const handleOpenEventModal = (event: DashEvent | null = null) => {
        if (event) {
            setSelectedEvent(event);
            
            // Data e horário no fuso local (ver lib/eventDate: corrige o formato antigo, só com o dia)
            const { date, time } = toFormFields(event.date);
            setFormData({
              title: event.title,
              date,
              time,
              location: event.location ?? '',
              description: event.description || '',
              kind: event.kind === 'scd' ? 'scd' : 'meetup',
              cfp_url: event.cfp_url || '',
              meetup_url: event.meetup_url || '',
              video_url: event.video_url || '',
              agenda: event.agenda || '',
              talks: toTalks(Array.isArray(event.speakers) ? event.speakers : [], speakerAccounts),
              sponsor_ids: Array.isArray(event.sponsor_ids) ? event.sponsor_ids : [],
              is_hidden: event.is_hidden === true,
            });
        } else {
            setSelectedEvent(null);
            setFormData(emptyEventForm());
        }
        setIsEventModalOpen(true);
    };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
  
    // Se for "Novo", o selectedEvent é null. Se for "Editar", ele tem o ID.
    const id = selectedEvent?.id;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.error(d.sessionLost);
      navigate('/login', { replace: true });
      return;
    }
    const problem = talksProblem(formData.talks);
    if (problem) {
      toast.error(problem === 'needSpeaker' ? d.talkNeedSpeaker : d.talksTooMany);
      return;
    }

    const dataToSave: Record<string, unknown> = {
        group_id: group.id,
        title: formData.title,
        location: formData.location,
        description: formData.description,
        date: fromFormFields(formData.date, formData.time),
        meetup_url: formData.meetup_url || null,
        video_url: formData.video_url || null,
        agenda: formData.agenda.trim() || null,
        // Palestras -> uma linha por palestrante, com tema e número da palestra (lib/talks.ts)
        speakers: fromTalks(formData.talks),
    };
    dataToSave.kind = formData.kind;
    dataToSave.is_hidden = formData.is_hidden;
    dataToSave.sponsor_ids = formData.sponsor_ids;
    dataToSave.cfp_url = formData.kind === 'scd' ? formData.cfp_url.trim() || null : null;

    const query = id 
        ? supabase.from('events').update(dataToSave).eq('id', id)
        : supabase.from('events').insert([dataToSave]);

    const { error } = await query;

    if (error) {
        console.error("Erro completo:", error);
        // "permission denied for table": a requisição chegou sem login (sessão expirada ou encerrada)
        if (/permission denied for table|JWT/i.test(error.message)) {
          toast.error(d.sessionLost);
          navigate('/login', { replace: true });
        } else {
          toast.error(d.toastSaveError + error.message);
        }
    } else {
        toast.success(id ? d.toastUpdated : d.toastCreated);
        setIsEventModalOpen(false);
        fetchData(); // Recarrega a lista
    }
    };

    const handleViewInscritos = async (event: DashEvent) => {
      setSelectedEvent(event);
      setIsUsersModalOpen(true);
      setLoadingInscritos(true);
      
      try {
          const { data, error } = await supabase
          .from('registrations')
          .select(`
              created_at,
              profiles:user_id (
              full_name,
              email
              )
          `)
          .eq('event_id', event.id);
          
          if (error) throw error;

          setEventInscritos((data as unknown as Attendee[]) || []);
      } catch (err) {
          console.error("Erro ao buscar inscritos:", err);
          toast.error(d.toastListError);
      } finally {
          setLoadingInscritos(false);
      }
    };

    // Olho na lista: oculta ou publica o evento sem abrir o formulário
    const handleToggleHidden = async (event: DashEvent) => {
      const hidden = !event.is_hidden;
      setTogglingId(event.id);
      const { error } = await supabase.from('events').update({ is_hidden: hidden }).eq('id', event.id);
      setTogglingId(null);
      if (error) {
        toast.error(d.toastSaveError + error.message);
        return;
      }
      setEvents((list) => list.map((e) => (e.id === event.id ? { ...e, is_hidden: hidden } : e)));
      toast.success(hidden ? d.toastHidden : d.toastShown);
    };

    const confirmDelete = (event: DashEvent) => {
      setSelectedEvent(event);
      setIsDeleteModalOpen(true);
    };

    const handleDeleteEvent = async () => {
        if (!selectedEvent) return;
        setIsDeleting(true);

        try {
          const { error } = await supabase.from('events').delete().eq('id', selectedEvent.id);
          if (error) throw error;
          
          toast.success(d.toastRemoved);
          setIsDeleteModalOpen(false);
          fetchData();
        } catch (error) {
          toast.error(d.toastDeleteError + errorMessage(error));
        } finally {
          setIsDeleting(false);
        }
      };

  // "Adicionar à Equipe": aproveita nome, foto, headline, bio, LinkedIn e GitHub que a
  // pessoa já preencheu no perfil, em vez de o líder digitar tudo de novo na Equipe do site.
  const handleAddToTeam = (p: ProfileRow) => setTeamPrefill(profileToTeamPrefill(p));

  if (loading) return <div className="min-h-screen bg-ink grid-lines t-dark flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;

  // O painel é da equipe do grupo. Sem login vai para o login;
  // membro (sem nada para fazer aqui enquanto a área de membros está desligada) vai para o perfil.
  if (!profile) return <Navigate to={`/login?next=${base}/dashboard`} replace />;
  // Quem não participa do grupo entra primeiro pela página do grupo
  if (!profile.role) return <Navigate to={base || '/'} replace />;
  if (!isStaff(profile.role) && !isSpeaker(profile.role) && !MEMBER_AREA_ENABLED) return <Navigate to="/perfil" replace />;

  // Core team e líder gerenciam eventos e galeria; só o líder edita equipe e cargos
  const isAdmin = isStaff(profile?.role);
  const leader = isLeader(profile?.role);
  const role = asRole(profile?.role);

  // Lista de eventos. Membros (sem cargo) só veem os eventos em que se inscreveram, e só com a área de membros ligada.
  const lists = isAdmin || MEMBER_AREA_ENABLED
    ? [{ key: 'eventos', title: isAdmin ? d.lists.events.admin : d.lists.events.member, newLabel: d.lists.events.new, canDelete: true }]
    : [];

  // Abas do painel, conforme o cargo no grupo. O líder começa em "Grupo" (configurações); os demais, em "Eventos".
  type TabId = keyof typeof g.tabs;
  const tabs: TabId[] = leader
    ? ['grupo', 'equipe', 'membros', 'eventos', 'apoiadores', 'comunicados', 'galeria', 'links']
    : isAdmin
      ? ['eventos', 'apoiadores', 'comunicados', 'galeria', 'links']
      : [...(MEMBER_AREA_ENABLED ? (['eventos'] as TabId[]) : []), ...(MEMBER_WALL_ENABLED ? (['mural'] as TabId[]) : [])];
  const hashTab = window.location.hash.slice(1) as TabId;
  const tab: TabId = (activeTab && tabs.includes(activeTab) ? activeTab : tabs.includes(hashTab) ? hashTab : tabs[0]) ?? 'eventos';
  // Largura do painel em células (24 colunas: 20; 16: 14; 8: 8) e quantas células cada aba ocupa
  const panelCols = panelColsHook;
  const spans = tabSpans(tabs.length, panelCols, cols === 8 ? 4 : 3);
  const selectTab = (next: TabId) => {
    setActiveTab(next);
    window.history.replaceState(null, '', `#${next}`);
  };

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />

      {/* PERFIL */}
      <GridSection theme="dark" pt={1} pb={2} className="overflow-hidden">
        <Spacer rows={[1, 2, 2]} />
        {/* Foto em 3x3 células; self-start para não esticar junto com o bloco do nome */}
        <Cell c={[1, 2, 3]} s={3} rows={3} className="self-start">
          <UserAvatar url={avatarUrl} name={profile?.full_name ?? ''} className="absolute inset-0 w-full h-full" textClass="display-xl !leading-none" />
        </Cell>
        <Cell c={[1, 5, 6]} s={[8, 11, 14]} innerClassName="px-[calc(var(--cell)*0.3)]">
          <div className="h-[var(--cell)] flex items-center"><span className="eyebrow text-primary">{d.eyebrow}</span></div>
          <SnapBox><h1 className="display break-words">{profile?.full_name}</h1></SnapBox>
          <SnapBox className="pt-2">
            <p className="text-muted flex items-center gap-2 text-sm"><Mail size={14} /> {profile?.email}</p>
          </SnapBox>
        </Cell>
        <Spacer />
        <Cell c={[1, 2, 3]} s={[6, 6, 6]} rows={1} className={role === 'leader' ? 'bg-primary text-ink' : role === 'core' ? 'bg-magenta text-ink' : role === 'speaker' ? 'bg-orange text-ink' : 'bg-sky text-ink'}>
          <div className="h-full flex items-center px-[calc(var(--cell)*0.3)] label !text-sm uppercase tracking-widest">
            {d.roleLabels[role]}
          </div>
        </Cell>

        <Block x={[0, 14, 21]} y={[0, 1, 1]} w={2} h={2} show={[false, true, true]} className="bg-magenta" />
        <Block x={[0, 13, 20]} y={3} w={1} h={1} show={[false, true, true]} className="bg-magenta" />
      </GridSection>

      {/* PAINEL: cada assunto numa aba, para o líder achar rápido o que quer configurar */}
      <GridSection theme="light">
        <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel reveal={0}>
          {/* Cada aba ocupa células inteiras da grade e as linhas fecham a largura toda (nada de pedaço sobrando) */}
          <div
            role="tablist"
            aria-label={g.tabsLabel}
            className="grid"
            style={{ gridTemplateColumns: `repeat(${panelCols}, minmax(0, 1fr))` }}
          >
            {tabs.map((tb, i) => (
              <button
                key={tb}
                role="tab"
                aria-selected={tab === tb}
                onClick={() => selectTab(tb)}
                style={{ gridColumn: `span ${spans[i]}` }}
                className={`h-[var(--cell)] px-2 label !text-xs sm:!text-sm truncate transition-colors shadow-[inset_-1px_-1px_0_var(--line)] ${
                  tab === tb ? 'bg-ink text-white' : 'hover:bg-[var(--bg-hover)]'
                }`}
              >
                {g.tabs[tb]}
              </button>
            ))}
          </div>
        </Cell>
        <Spacer />

        {tab === 'grupo' && leader && <GroupSettings />}
        {tab === 'equipe' && leader && <TeamAdmin prefill={teamPrefill} onPrefillHandled={() => setTeamPrefill(null)} />}
        {tab === 'membros' && leader && <MembersAdmin selfId={profile.id} onAddToTeam={(p) => { handleAddToTeam(p); selectTab('equipe'); }} />}
        {tab === 'eventos' && (
          <>
        {lists.map((list) => (
              <React.Fragment key={list.key}>
                            <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel>
                  <div className="flex items-stretch min-h-[var(--cell)] shadow-[inset_0_-1px_0_var(--line)]">
                    <h3 className="title flex-1 self-center px-[calc(var(--cell)*0.3)]">{list.title}</h3>
                    {isAdmin && (
                      <button onClick={() => handleOpenEventModal()} className="gbtn gbtn-primary">
                        <span className="hidden sm:inline">{list.newLabel}</span> <Plus size={16} />
                      </button>
                    )}
                  </div>
    
                  {events.length === 0 && (
                    <SnapBox className="p-[calc(var(--cell)*0.3)]">
                      <p className="text-sm text-muted">{d.empty}</p>
                    </SnapBox>
                  )}
    
                  {events.map((event, i) => (
                    <div key={event.id} className={`group flex flex-col md:flex-row md:items-stretch ${i > 0 ? 'shadow-[inset_0_1px_0_var(--line)]' : ''}`}>
                      <div className="flex flex-1 min-w-0">
                        <div className="w-[var(--cell)] shrink-0 flex items-start justify-center pt-[calc(var(--cell)*0.3)] text-primary-strong">
                          <Calendar size={20} />
                        </div>
                        <SnapBox className="py-[calc(var(--cell)*0.3)] pr-4">
                          <h4 className="title !text-base group-hover:text-primary-strong transition-colors">
                            {event.title}
                          </h4>
                          <p className="text-sm text-muted mt-1">{eventDate(event.date).toLocaleDateString(t.locale)} • {event.location}</p>
                        </SnapBox>
                      </div>
                      <div className="flex md:self-center">
                        {isAdmin ? (
                          <>
                            {/* Inscritos só existem com a área de membros ligada; hoje a presença é confirmada no Meetup */}
                            {MEMBER_AREA_ENABLED && (
                              <button onClick={() => handleViewInscritos(event)} className="gbtn gbtn-line flex-1 md:flex-none">{d.attendees} <Users size={16} /></button>
                            )}
                            {!isPastEvent(event.date) && (
                              <button onClick={() => setAnnounce({ event, nonce: Date.now() })} title={d.news.announce} aria-label={`${d.news.announce}: ${event.title}`} className="w-[var(--cell)] h-[var(--cell)] flex items-center justify-center text-primary-strong shadow-[inset_0_0_0_1px_var(--line)] hover:bg-primary hover:text-ink transition-colors">
                                <Megaphone size={16} />
                              </button>
                            )}
                            <button
                              onClick={() => handleToggleHidden(event)}
                              disabled={togglingId === event.id}
                              title={event.is_hidden ? d.showEvent : d.hideEvent}
                              aria-label={`${event.is_hidden ? d.showEvent : d.hideEvent}: ${event.title}`}
                              aria-pressed={event.is_hidden === true}
                              className={`w-[var(--cell)] h-[var(--cell)] flex items-center justify-center shadow-[inset_0_0_0_1px_var(--line)] transition-colors ${event.is_hidden ? 'bg-ink text-white hover:bg-primary hover:text-ink' : 'text-primary-strong hover:bg-primary hover:text-ink'}`}
                            >
                              {togglingId === event.id ? <Loader2 size={16} className="animate-spin" /> : event.is_hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                            <button onClick={() => handleOpenEventModal(event)} className="gbtn gbtn-line flex-1 md:flex-none">{d.edit} <Pencil size={16} /></button>
                            {list.canDelete && (
                              <button onClick={() => confirmDelete(event)} aria-label={d.deleteLabel} className="w-[var(--cell)] h-[var(--cell)] flex items-center justify-center text-red-600 shadow-[inset_0_0_0_1px_var(--line)] hover:bg-red-600 hover:text-white transition-colors">
                                <Trash2 size={16} />
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="h-[var(--cell)] flex items-center gap-2 px-4 bg-mint text-ink label"><CheckCircle size={14} /> {d.confirmed}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </Cell>
              </React.Fragment>
            ))}
          </>
        )}
        {tab === 'apoiadores' && isAdmin && <SponsorsAdmin />}
        {tab === 'comunicados' && isAdmin && <AnnouncementsAdmin events={events.filter((e) => !isPastEvent(e.date))} prefill={announce} leader={leader} />}
        {tab === 'galeria' && isAdmin && <GalleryAdmin />}
        {tab === 'links' && isAdmin && <StaffLinks />}
        {tab === 'mural' && MEMBER_WALL_ENABLED && (
          <>
            <Cell c={[1, 2, 3]} s={[8, 14, 20]} panel innerClassName="p-[calc(var(--cell)*0.4)]">
              <p className="title mb-2">{t.profile.wallTitle}</p>
              <p className="text-sm text-muted">{d.wallHint}</p>
            </Cell>
            <Cell c={[1, 2, 3]} s={[8, 7, 7]} rows={1}>
              <Link to="/perfil#grupos" className="gbtn gbtn-primary w-full"><span className="truncate">{t.home.wallEdit}</span> <ArrowRight size={16} className="shrink-0" /></Link>
            </Cell>
            <Cell c={[1, 9, 10]} s={[8, 7, 7]} rows={1}>
              <Link to="/membros" className="gbtn gbtn-line w-full"><span className="truncate">{t.home.wallSeeAll}</span> <ArrowRight size={16} className="shrink-0" /></Link>
            </Cell>
          </>
        )}
      </GridSection>

      <Footer />

      {/* --- MODAL DE CONFIRMAÇÃO DE DELEÇÃO (ESTILO APPLE/MODERNO) --- */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsDeleteModalOpen(false)} className="absolute inset-0 bg-ink/90 backdrop-blur-sm" />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative card t-dark p-8 w-full max-w-sm text-center shadow-2xl"
            >
              <div className="w-16 h-16 border border-red-500/40 bg-red-500/10 text-red-400 flex items-center justify-center mx-auto mb-6">
                <AlertTriangle size={30} />
              </div>
              <h2 className="display !text-2xl !leading-tight mb-2">{d.deleteTitle}</h2>
              <p className="text-muted text-sm mb-8">{fmt(d.deleteText, { title: selectedEvent?.title ?? '' })}</p>
              
              <div className="flex flex-col gap-3">
                <button 
                  disabled={isDeleting}
                  onClick={handleDeleteEvent}
                  className="gbtn gbtn-danger w-full !justify-center"
                >
                  {isDeleting ? <Loader2 className="animate-spin" size={18} /> : d.deleteConfirm}
                </button>
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="gbtn gbtn-line w-full !justify-center"
                >
                  {d.cancel}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL DE EVENTO (CRIAR/EDITAR) ---
          Cabeçalho e rodapé fixos; só o miolo rola, e só na vertical. */}
      <AnimatePresence>
        {isEventModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsEventModalOpen(false)} className="absolute inset-0 bg-ink/90 backdrop-blur-sm" />
            <motion.form
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onSubmit={handleSaveEvent}
              aria-label={selectedEvent ? d.editEvent : d.newEvent}
              className="relative card t-dark w-full max-w-4xl max-h-[94dvh] flex flex-col overflow-hidden shadow-2xl"
            >
              <header className="shrink-0 flex items-center justify-between gap-4 px-5 sm:px-8 h-16 shadow-[inset_0_-1px_0_var(--line)]">
                <h2 className="display !text-xl sm:!text-2xl !leading-tight truncate">{selectedEvent ? d.editEvent : d.newEvent}</h2>
                <button type="button" onClick={() => setIsEventModalOpen(false)} aria-label={t.agenda.close} className="w-10 h-10 shrink-0 flex items-center justify-center text-muted hover:text-primary hover:bg-[var(--bg-hover)] transition-colors">
                  <X size={20} />
                </button>
              </header>

              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-5 sm:px-8 py-6 space-y-8 text-left">
                {/* Informações */}
                <section className="space-y-4" aria-labelledby="ev-sec-info">
                  <h3 id="ev-sec-info" className="eyebrow text-primary">{d.sectionInfo}</h3>
                  {/* Tipo: Student Community Day aparece em destaque na Home e em Eventos até a data */}
                  <div>
                    <span className="field-label">{d.fieldKind}</span>
                    <div role="radiogroup" aria-label={d.fieldKind} className="grid grid-cols-2 border border-line">
                      {(['meetup', 'scd'] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          role="radio"
                          aria-checked={formData.kind === k}
                          onClick={() => setFormData((f) => ({ ...f, kind: k }))}
                          className={`h-11 px-2 label !text-xs sm:!text-sm truncate transition-colors ${k === 'scd' ? 'shadow-[inset_1px_0_0_var(--line)]' : ''} ${formData.kind === k ? (k === 'scd' ? 'bg-magenta text-ink' : 'bg-primary text-ink') : 'hover:bg-[var(--bg-hover)]'}`}
                        >
                          {d.kinds[k]}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-muted mt-1.5">{formData.kind === 'scd' ? d.kindScdHint : d.kindMeetupHint}</p>
                  </div>
                  <div>
                    <label htmlFor="ev-title" className="field-label">{d.fieldTitle}</label>
                    <input id="ev-title" required value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="field" />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-[minmax(0,1fr)_9rem_minmax(0,1.6fr)] gap-4">
                    <div className="min-w-0">
                      <label htmlFor="ev-date" className="field-label">{d.fieldDate}</label>
                      <DateField id="ev-date" required value={formData.date} onChange={(date) => setFormData((f) => ({ ...f, date }))} />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="ev-time" className="field-label">{d.fieldTime}</label>
                      <TimeField id="ev-time" value={formData.time} onChange={(time) => setFormData((f) => ({ ...f, time }))} title={d.fieldTimeHint} />
                    </div>
                    <div className="col-span-2 md:col-span-1 min-w-0">
                      <label htmlFor="ev-location" className="field-label">{d.fieldLocation}</label>
                      <input id="ev-location" required value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className="field" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="ev-description" className="field-label">{d.fieldDescription}</label>
                    <textarea id="ev-description" required value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="field h-32" />
                  </div>
                </section>

                {/* Visibilidade: prepare o evento antes de divulgar */}
                <label className="flex items-start gap-3 cursor-pointer p-3 border border-[var(--line)]">
                  <input type="checkbox" checked={formData.is_hidden} onChange={(e) => setFormData((f) => ({ ...f, is_hidden: e.target.checked }))} className="mt-0.5 accent-[var(--primary)]" />
                  <span className="text-sm">
                    {d.fieldHidden}
                    <span className="block text-xs text-muted">{d.fieldHiddenHint}</span>
                  </span>
                </label>

                {/* Links */}
                <section className="space-y-4" aria-labelledby="ev-sec-links">
                  <h3 id="ev-sec-links" className="eyebrow text-primary">{d.sectionLinks}</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="min-w-0">
                      <label htmlFor="ev-meetup" className="field-label">{formData.kind === 'scd' ? d.fieldTickets : d.fieldMeetup}</label>
                      <input id="ev-meetup" type="url" value={formData.meetup_url} onChange={(e) => setFormData({ ...formData, meetup_url: e.target.value })} className="field" placeholder="https://meetup.com/..." />
                    </div>
                    {formData.kind === 'scd' && (
                      <div className="min-w-0">
                        <label htmlFor="ev-cfp" className="field-label">{d.fieldCfp}</label>
                        <input id="ev-cfp" type="url" value={formData.cfp_url} onChange={(e) => setFormData({ ...formData, cfp_url: e.target.value })} className="field" placeholder="https://forms.gle/..." />
                      </div>
                    )}
                    <div className="min-w-0">
                      <label htmlFor="ev-video" className="field-label">{d.fieldVideo}</label>
                      <input id="ev-video" type="url" value={formData.video_url} onChange={(e) => setFormData({ ...formData, video_url: e.target.value })} className="field" placeholder="https://youtube.com/..." />
                    </div>
                  </div>
                  <p className="text-xs text-muted">{d.fieldVideoHint}</p>
                </section>

                {/* Palestras e programação: aparecem no card do evento e na linha do tempo */}
                <section className="space-y-4" aria-labelledby="ev-sec-talks">
                  <div>
                    <h3 id="ev-sec-talks" className="eyebrow text-primary">{d.fieldTalks}</h3>
                    <p className="text-xs text-muted mt-2">{d.eventDataHint}</p>
                  </div>
                  <TalksEditor talks={formData.talks} onChange={(talks) => setFormData((f) => ({ ...f, talks }))} accounts={speakerAccounts} />
                </section>

                {sponsorOptions.length > 0 && (
                  <section className="space-y-4" aria-labelledby="ev-sec-sponsors">
                    <div>
                      <h3 id="ev-sec-sponsors" className="eyebrow text-primary">{d.fieldSponsors}</h3>
                      <p className="text-xs text-muted mt-2">{d.fieldSponsorsHint}</p>
                    </div>
                    <EventSponsorsPicker options={sponsorOptions} value={formData.sponsor_ids} onChange={(sponsor_ids) => setFormData((f) => ({ ...f, sponsor_ids }))} />
                  </section>
                )}

                <section className="space-y-4" aria-labelledby="ev-sec-agenda">
                  <h3 id="ev-sec-agenda" className="eyebrow text-primary">{d.fieldAgenda}</h3>
                  <div>
                    <textarea
                      aria-labelledby="ev-sec-agenda"
                      value={formData.agenda}
                      onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
                      className="field h-32 font-mono text-sm"
                      placeholder={'19:00 - Recepção\n19:30 - Palestra\n21:00 - Encerramento'}
                      maxLength={3000}
                    />
                    <p className="text-xs text-muted mt-1.5">{d.fieldAgendaHint}</p>
                  </div>
                </section>
              </div>

              <footer className="shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 px-5 sm:px-8 py-4 shadow-[inset_0_1px_0_var(--line)]">
                <button type="button" onClick={() => setIsEventModalOpen(false)} className="gbtn gbtn-line !justify-center sm:min-w-40">{d.cancel}</button>
                <button type="submit" className="gbtn gbtn-primary !justify-center sm:min-w-56"><Save size={18} /> {d.saveEvent}</button>
              </footer>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL DE INSCRITOS --- */}
      <AnimatePresence>
        {MEMBER_AREA_ENABLED && isUsersModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsUsersModalOpen(false)} className="absolute inset-0 bg-ink/90 backdrop-blur-sm" />
            <motion.div 
              initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }}
              className="relative card t-dark p-8 w-full max-w-2xl max-h-[80vh] overflow-y-auto shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="display !text-2xl !leading-tight">{d.attendeesTitle} <span className="text-primary">{selectedEvent?.title}</span></h2>
                <button onClick={() => setIsUsersModalOpen(false)} className="p-2 text-gray-400 hover:text-primary"><X size={24} /></button>
              </div>
              
              {loadingInscritos ? <Loader2 className="animate-spin mx-auto my-10" /> : (
                <div className="space-y-3">
                  {eventInscritos.length > 0 ? eventInscritos.map((reg, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-ink/40 border border-line">
                      <div>
                        <p className="font-bold">{reg.profiles?.full_name}</p>
                        <p className="text-xs text-gray-400">{reg.profiles?.email}</p>
                      </div>
                      <span className="text-[10px] text-gray-500 uppercase">{new Date(reg.created_at).toLocaleDateString(t.locale)}</span>
                    </div>
                  )) : <p className="text-center text-muted my-10">{d.noAttendees}</p>}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;