import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';

import { useNavigate, useSearchParams } from 'react-router-dom';

import { ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { FontAwesomeIcon, faGithub, faGoogle } from '../lib/brandIcons';

import { toast } from 'sonner';
import SbgIcon from '../components/SbgIcon';
import { Block, Cell, GridSection, SnapBox, Spacer } from '../components/grid/Grid';
import CellFlashes from '../components/anim/CellFlashes';
import { useI18n } from '../i18n/context';
import { joinGroup } from '../lib/members';
import { useHostSlug } from '../groups/host';
import { usePlatform } from '../platform/context';
import { useGroupsText } from '../i18n/groups';

/** Só caminhos do próprio site (evita redirecionar para outro endereço) */
const safeNext = (value: string | null) => (value && /^\/(?!\/)/.test(value) ? value : null);

type Provider = 'github' | 'google';

// Login só por SSO (GitHub e Google), sem e-mail e senha. No primeiro acesso o Supabase cria a
// conta sozinho; quem já tinha conta por e-mail entra na mesma conta se o e-mail for o mesmo
// (vinculação automática de identidades com e-mail verificado).
const Auth: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const platform = usePlatform();
  const a = t.auth;
  const g = useGroupsText();
  const [searchParams] = useSearchParams();
  // ?join=<grupo>: quem entra por aqui passa a participar do grupo; ?next=<caminho>: para onde voltar depois
  const joinSlug = searchParams.get('join');
  const hostSlug = useHostSlug();
  // Início do grupo: "/<slug>", ou "/" no domínio próprio do grupo
  const groupHome = hostSlug ? '/' : joinSlug ? `/${joinSlug}` : null;
  const next = safeNext(searchParams.get('next'));
  const isSignup = !!joinSlug;
  const [loading, setLoading] = useState<Provider | null>(null);
  const [groupName, setGroupName] = useState<string | null>(null);

  // Nome do grupo que a pessoa quer participar (para a marca no topo)
  useEffect(() => {
    if (!joinSlug) return;
    supabase.from('groups').select('name').eq('slug', joinSlug).maybeSingle().then(({ data }) => setGroupName(data?.name ?? null));
  }, [joinSlug]);

  // Já logado (ou voltando do GitHub/Google): entra no grupo, se for o caso, e segue para o destino
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return;
      if (joinSlug) {
        const { data: group } = await supabase.from('groups').select('id').eq('slug', joinSlug).maybeSingle();
        if (group) {
          try {
            await joinGroup(group.id);
            toast.success(g.join.done);
          } catch {
            toast.error(a.errGeneric);
          }
        }
      }
      navigate(next ?? groupHome ?? '/perfil', { replace: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, joinSlug, next, groupHome]);

  const signIn = async (provider: Provider) => {
    setLoading(provider);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/login${window.location.search}` },
    });
    // Sem erro o navegador já está indo para o provedor; só volta o botão se algo falhou
    if (error) {
      toast.error(a.errGeneric);
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-ink text-white">
      <GridSection theme="dark" pt={[1, 2, 2]} pb={2} className="min-h-screen overflow-hidden content-start">
        <CellFlashes />
        <Cell c={[1, 2, 5]} s={[3, 3, 3]} rows={1} panel>
          <button
            onClick={() => navigate(groupHome ?? '/')}
            className="cell-btn gap-2 label !text-sm hover:bg-[var(--bg-hover)] hover:text-primary group"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> {a.back}
          </button>
        </Cell>
        {/* Marca ao lado do "Voltar" */}
        <Cell c={[4, 5, 8]} s={[5, 5, 5]} rows={1} panel>
          <div className="h-full flex items-stretch">
            <span className="w-[var(--cell)] shrink-0 flex items-center justify-center bg-primary text-ink">
              <SbgIcon className="w-[calc(var(--cell)*0.5)] h-[calc(var(--cell)*0.5)]" />
            </span>
            <span className="self-center px-3 leading-tight min-w-0">
              <span className="block title !text-base truncate">{groupName ?? platform.fullName}</span>
              <span className="block label text-muted truncate">Student Builder Group</span>
            </span>
          </div>
        </Cell>
        <Spacer />

        {/* Painel de boas-vindas */}
        <Cell c={[1, 2, 5]} s={[8, 14, 7]} show={[false, false, true]} panel reveal={0} innerClassName="p-[calc(var(--cell)*0.5)]">
          <SbgIcon className="w-[calc(var(--cell)*0.8)] h-[calc(var(--cell)*0.8)] text-primary mb-[var(--cell)]" />
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 className="display mb-6">
              {isSignup ? <>Start there.<br />Go anywhere.</> : <>Sign in.<br />Level up.</>}
            </h2>
            <p className="text-muted leading-relaxed">{isSignup ? a.signupIntro : a.loginIntro}</p>
          </motion.div>
        </Cell>

        {/* Formulário */}
        <Cell c={[1, 2, 12]} s={[8, 14, 9]} panel reveal={0.15} className="t-light">
          <div className="h-[var(--cell)] flex items-center px-[calc(var(--cell)*0.3)] shadow-[inset_0_-1px_0_var(--line)]">
            <h3 className="title">{isSignup ? a.signup : a.login}</h3>
          </div>

          <SnapBox className="p-[calc(var(--cell)*0.3)]">
            <p className="text-sm text-muted leading-relaxed flex gap-2 mb-5">
              <KeyRound size={15} className="shrink-0 mt-0.5 text-primary-strong" /> {a.ssoHint}
            </p>

            <div className="space-y-3">
              <button onClick={() => signIn('github')} disabled={loading !== null} className="gbtn gbtn-ink w-full">
                {a.github}
                {loading === 'github' ? <Loader2 size={18} className="animate-spin" /> : <FontAwesomeIcon icon={faGithub} className="text-lg" />}
              </button>
              <button onClick={() => signIn('google')} disabled={loading !== null} className="gbtn gbtn-line w-full">
                {a.google}
                {loading === 'google' ? <Loader2 size={18} className="animate-spin" /> : <FontAwesomeIcon icon={faGoogle} className="text-lg" />}
              </button>
            </div>

            <p className="mt-6 text-sm text-muted">{a.firstAccess}</p>
          </SnapBox>
        </Cell>

        <Block x={[0, 0, 21]} y={3} w={2} h={2} show={[false, false, true]} className="bg-magenta" />
        <Block x={[0, 0, 20]} y={5} w={1} h={1} show={[false, false, true]} className="bg-magenta" />
        <Block x={[0, 0, 1]} y={2} w={1} h={1} fromBottom show={[false, false, true]} className="bg-primary" />
        <Block x={[0, 0, 2]} y={1} w={1} h={1} fromBottom show={[false, false, true]} className="bg-primary" />
        <Block x={[7, 15, 0]} y={0} w={1} h={1} fromBottom show={[true, true, false]} className="bg-magenta" />
        <Block x={[6, 14, 0]} y={1} w={1} h={1} fromBottom show={[true, true, false]} className="bg-magenta" />
      </GridSection>
    </div>
  );
};

export default Auth;