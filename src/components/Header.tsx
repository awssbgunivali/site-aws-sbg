import React, { useEffect, useState, useRef } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Link } from '../groups/GroupLink';
import { useGroupNavigate } from '../groups/paths';
import { useGroupBase, useGroupOptional } from '../groups/context';
import { useHostSlug } from '../groups/host';
import { PLATFORM_URL, STUDIO_URL } from '../config/platform';
import { featureOn, memberAreaEnabled } from '../groups/config';
import { useGroupsText } from '../i18n/groups';
import JoinGroupButton from './JoinGroupButton';
import { LogOut, User, LayoutDashboard, ShieldCheck, Menu, X, ArrowRight, Check, Palette } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import SbgIcon from './SbgIcon';
import UserAvatar from './UserAvatar';
import { useMyProfile } from '../lib/useMyProfile';
import { Cell } from './grid/Grid';
import { useI18n, LANGS } from '../i18n/context';
import { isSpeaker, isStaff } from '../lib/roles';
import { pt } from '../i18n/pt';
import { en } from '../i18n/en';
import { usePlatform } from '../platform/context';
import { es } from '../i18n/es';

const LANG_NAMES = { pt: pt.langName, en: en.langName, es: es.langName };

/** Fecha o menu ao clicar fora do elemento */
function useClickOutside(ref: React.RefObject<HTMLElement | null>, onOutside: () => void) {
  useEffect(() => {
    const handle = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onOutside();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [ref, onOutside]);
}

const Header: React.FC = () => {
  const navigate = useGroupNavigate();
  const group = useGroupOptional();
  const base = useGroupBase() ?? '';
  const hostSlug = useHostSlug();
  const MEMBER_AREA_ENABLED = group ? memberAreaEnabled(group) : false;
  const location = useLocation();
  const { t, lang, setLang } = useI18n();
  const pn = useGroupsText().program.nav;
  const platform = usePlatform();
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [userName, setUserName] = useState<string>('');
  const { avatarUrl, role: myRole, platformAdmin } = useMyProfile();
  // Quem é líder ou core team de ALGUM grupo (qualquer um, com cargo de verdade) pode usar o Studio; guarda de quem é a resposta
  const [studioFor, setStudioFor] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false); // Menu do usuário
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  // Dentro de um grupo: as páginas do grupo. Fora (página do programa, grupos, login, perfil): o programa e a lista de grupos
  const navItems = group
    ? [
        { label: t.nav.about, to: '/sobre' },
        { label: t.nav.team, to: '/equipe' },
        { label: t.nav.events, to: '/eventos' },
        { label: t.nav.gallery, to: '/galeria' },
        ...(featureOn(group, 'member_wall') ? [{ label: t.nav.members, to: '/membros' }] : []),
      ]
    : [
        { label: pn.program, to: '/' },
        { label: pn.groups, to: '/grupos' },
        { label: pn.events, to: '/eventos' },
        { label: pn.gallery, to: '/galeria' },
        { label: pn.members, to: '/membros' },
      ];
  const joinTo = group ? `/login?join=${group.slug}&next=${base || '/'}` : '/grupos';
  // Colunas livres para o nome do grupo no desktop (o menu ocupa 2 células por item, até a coluna 20)
  const nameCols = Math.min(7, 21 - navItems.length * 2 - 2);
  const fullName = nameCols >= 7;

  useEffect(() => {
    if (!user || !STUDIO_URL) return undefined;
    let alive = true;
    import('../lib/supabase').then(({ supabase }) => {
      supabase.rpc('has_group_staff_role').then(({ data }) => { if (alive) setStudioFor(data === true ? user.id : null); });
    });
    return () => { alive = false; };
  }, [user]);

  useEffect(() => {
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    // O SDK do Supabase entra por import dinâmico: fica fora do JavaScript inicial das páginas públicas.
    import('../lib/supabase').then(({ supabase }) => {
      if (!alive) return;
      // Busca sessão inicial
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (alive && session) {
          setUser(session.user);
          setUserName(session.user.user_metadata?.full_name || 'Builder');
        }
      });

      // Escuta mudanças de auth
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setUserName(session?.user.user_metadata?.full_name ?? '');
      });
      unsubscribe = () => subscription.unsubscribe();
    });

    return () => {
      alive = false;
      unsubscribe?.();
    };
  }, []);

  useClickOutside(menuRef, () => setIsOpen(false));
  useClickOutside(langRef, () => setIsLangOpen(false));

  const handleLogout = async () => {
    const { supabase } = await import('../lib/supabase');
    await supabase.auth.signOut();
    setIsOpen(false);
    navigate('/login');
  };

  // Cada item é uma página (o FAQ fica na Comece aqui, com atalho no topo dela)
  const isActive = (to: string) =>
    group ? location.pathname.replace(/\/$/, '') === `${base}${to.split('#')[0]}` : !to.includes('#') && location.pathname === to;

  return (
    <header className="fixed top-0 left-0 w-full z-50">
      <div className="gsec grid-lines t-dark shadow-[0_1px_0_var(--line)]" style={{ '--pt-sm': 0, '--pt-md': 0, '--pt-lg': 0, '--pb-sm': 0, '--pb-md': 0, '--pb-lg': 0 } as React.CSSProperties}>
        <Cell c={1} s={1} rows={1} panel>
          {/* O ícone volta sempre para a página inicial do programa; o nome ao lado leva ao início do grupo */}
          {hostSlug ? (
            // No domínio próprio do grupo, o ícone leva à plataforma (se o endereço dela estiver configurado)
            <a href={PLATFORM_URL || '/'} className="cell-btn text-primary hover:bg-[var(--bg-hover)] group" aria-label={platform.fullName}>
              <SbgIcon className="w-[45%] h-[45%] transition-transform duration-500 group-hover:rotate-90" />
            </a>
          ) : (
            <RouterLink to="/" className="cell-btn text-primary hover:bg-[var(--bg-hover)] group" aria-label={platform.fullName}>
              <SbgIcon className="w-[45%] h-[45%] transition-transform duration-500 group-hover:rotate-90" />
            </RouterLink>
          )}
        </Cell>

        <Cell c={2} s={[1, 6, nameCols]} rows={1} show={[false, true, true]} panel>
          <Link to="/" className="h-full flex items-center gap-3 px-4 label !text-sm text-white whitespace-nowrap overflow-hidden">
            {group?.logo_url && <img src={group.logo_url} alt="" className="h-[60%] w-auto max-w-[2.5rem] object-contain shrink-0" />}
            <span className={fullName ? 'hidden xl:inline' : 'hidden'}>{group ? 'AWS Student Builder Group' : platform.name}</span>
            <span className={fullName ? 'xl:hidden' : ''}>AWS SBG</span>
            {(group || platform.region) && <span className="text-primary ml-2">{group ? group.short_name : platform.region}</span>}
          </Link>
        </Cell>

        {navItems.map((item, i) => (
          <Cell key={item.to} c={21 - (navItems.length - i) * 2} s={2} rows={1} show={[false, false, true]} panel>
            <Link
              to={item.to}
              className={`cell-btn label !text-[0.8rem] hover:bg-[var(--bg-hover)] hover:text-primary relative group whitespace-nowrap ${isActive(item.to) ? 'text-primary' : 'text-gray-200'}`}
            >
              {item.label}
              <span className={`absolute left-0 bottom-0 h-[3px] bg-primary transition-all duration-300 ${isActive(item.to) ? 'w-full' : 'w-0 group-hover:w-full'}`} />
            </Link>
          </Cell>
        ))}

        {/* Idioma */}
        <Cell c={[2, 11, 21]} s={1} rows={1} panel>
          <div className="relative h-full" ref={langRef}>
            <button
              onClick={() => setIsLangOpen(!isLangOpen)}
              aria-label={`${lang.toUpperCase()}: ${t.nav.language}`}
              aria-expanded={isLangOpen}
              className="cell-btn label !text-xs uppercase tracking-widest hover:bg-[var(--bg-hover)] hover:text-primary"
            >
              {lang}
            </button>
            <AnimatePresence>
              {isLangOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute left-0 xl:left-auto xl:right-0 top-full w-[calc(var(--cell)*4)] t-dark card shadow-2xl"
                >
                  {LANGS.map((code, i) => (
                    <button
                      key={code}
                      onClick={() => { setLang(code); setIsLangOpen(false); }}
                      className={`w-full h-[var(--cell)] flex items-center gap-3 px-4 label !text-sm hover:bg-[var(--bg-hover)] ${i > 0 ? 'border-t border-[var(--line)]' : ''} ${code === lang ? 'text-primary' : ''}`}
                    >
                      <span className="uppercase w-6 text-left">{code}</span>
                      <span className="flex-1 text-left">{LANG_NAMES[code]}</span>
                      {code === lang && <Check size={14} />}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Cell>

        <Cell c={[4, 12, 22]} s={[4, 4, 3]} rows={1}>
          {user ? (
            <div className="relative h-full" ref={menuRef}>
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full h-full flex items-center gap-3 px-3 panel hover:[--panel-fill:var(--bg-hover)]"
              >
                <UserAvatar url={avatarUrl} name={userName} className="w-[calc(var(--cell)*0.55)] h-[calc(var(--cell)*0.55)] shrink-0" textClass="text-sm" />
                <span className="min-w-0 flex flex-col text-left leading-tight">
                  <span className="label !text-sm text-white truncate">{userName.split(' ')[0]}</span>
                  {myRole && <span className="label !text-[0.65rem] uppercase tracking-widest text-primary truncate">{t.nav.roles[myRole]}</span>}
                </span>
              </button>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute right-0 top-full w-[max(100%,calc(var(--cell)*4))] t-dark card shadow-2xl"
                  >
                    <Link to="/perfil" onClick={() => setIsOpen(false)} className="h-[var(--cell)] flex items-center gap-3 px-4 label !text-sm hover:bg-[var(--bg-hover)]">
                      <User size={16} className="text-primary" /> {t.nav.profile}
                    </Link>
                    {/* Entrar no grupo da página (conta já criada, mas ainda sem participação) */}
                    {group && !myRole && (
                      <JoinGroupButton
                        groupId={group.id}
                        slug={group.slug}
                        loggedIn
                        isMember={false}
                        className="w-full h-[var(--cell)] flex items-center gap-3 px-4 label !text-sm text-left border-t border-[var(--line)] hover:bg-[var(--bg-hover)]"
                      >
                        <ArrowRight size={16} className="text-primary" /> {t.nav.participate}
                      </JoinGroupButton>
                    )}
                    {/* Painel só para quem tem o que fazer lá (core, líder e palestrante) */}
                    {group && (isStaff(myRole) || isSpeaker(myRole) || (MEMBER_AREA_ENABLED && myRole)) && (
                      <Link to="/dashboard" onClick={() => setIsOpen(false)} className="h-[var(--cell)] flex items-center gap-3 px-4 label !text-sm border-t border-[var(--line)] hover:bg-[var(--bg-hover)]">
                        <LayoutDashboard size={16} className="text-primary" /> {t.nav.dashboard}
                      </Link>
                    )}
                    {/* Studio: só para quem está logado e é líder ou core team de algum grupo (o banco confere de novo lá) */}
                    {STUDIO_URL && user && studioFor === user.id && (
                      <a
                        href={group && isStaff(myRole) ? `${STUDIO_URL}/?grupo=${encodeURIComponent(group.slug)}` : STUDIO_URL}
                        onClick={() => setIsOpen(false)}
                        className="h-[var(--cell)] flex items-center gap-3 px-4 label !text-sm border-t border-[var(--line)] hover:bg-[var(--bg-hover)]"
                      >
                        <Palette size={16} className="text-primary" /> {t.nav.studio}
                      </a>
                    )}
                    {platformAdmin && (
                      <Link to="/admin" onClick={() => setIsOpen(false)} className="h-[var(--cell)] flex items-center gap-3 px-4 label !text-sm border-t border-[var(--line)] hover:bg-[var(--bg-hover)]">
                        <ShieldCheck size={16} className="text-primary" /> Admin
                      </Link>
                    )}
                    <button onClick={handleLogout} className="w-full h-[var(--cell)] flex items-center gap-3 px-4 label !text-sm text-red-400 border-t border-[var(--line)] hover:bg-red-500/10">
                      <LogOut size={16} /> {t.nav.logout}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link to={joinTo} className="gbtn gbtn-primary w-full !text-[0.8rem] sm:!text-[0.9rem]">
              <span className="truncate">{t.nav.participate}</span> <ArrowRight size={16} className="shrink-0" />
            </Link>
          )}
        </Cell>

        <Cell c={[8, 16, 24]} s={1} rows={1} show={[true, true, false]} panel>
          <button
            className="cell-btn text-gray-200 hover:text-primary hover:bg-[var(--bg-hover)]"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            aria-label={isMobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={isMobileOpen}
          >
            {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </Cell>
      </div>

      <AnimatePresence>
        {isMobileOpen && (
          <motion.nav
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="xl:hidden overflow-hidden t-dark bg-[var(--bg)] shadow-[0_1px_0_var(--line)]"
          >
            {navItems.map((item, i) => (
              <motion.div key={item.to} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                <Link
                  to={item.to}
                  onClick={() => setIsMobileOpen(false)}
                  className="h-[var(--cell)] flex items-center justify-between px-[calc(var(--cell)*0.35)] label !text-sm border-t border-[var(--line)] hover:bg-[var(--bg-hover)] hover:text-primary"
                >
                  {item.label} <ArrowRight size={14} className="text-primary" />
                </Link>
              </motion.div>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
