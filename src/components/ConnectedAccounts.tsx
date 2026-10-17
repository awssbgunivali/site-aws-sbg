import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Link2, Loader2 } from 'lucide-react';
import { FontAwesomeIcon, faGithub, faGoogle, type IconDefinition } from '../lib/brandIcons';
import type { UserIdentity } from '@supabase/supabase-js';
import { Cell, SnapBox } from './grid/Grid';
import { fmt, useI18n } from '../i18n/context';
import { supabase } from '../lib/supabase';

const px = 'px-[calc(var(--cell)*0.3)]';

type Provider = 'github' | 'google';

const PROVIDERS: { id: Provider; name: string; icon: IconDefinition }[] = [
  { id: 'github', name: 'GitHub', icon: faGithub },
  { id: 'google', name: 'Google', icon: faGoogle },
];

// Guarda qual conta estava sendo conectada, para avisar quando o provedor devolver para /perfil
const PENDING_KEY = 'sbg-linking';

/** Nome de usuário ou e-mail que o provedor devolveu para a identidade */
const identityLabel = (identity: UserIdentity) => {
  const data = identity.identity_data ?? {};
  return (data.user_name as string) || (data.preferred_username as string) || (data.email as string) || '';
};

// Contas de login do usuário (o site só entra por SSO): conectar o GitHub e o Google à mesma
// conta do site, ou desconectar uma delas. Usa a vinculação manual de identidades do Supabase
// (precisa estar ligada em Authentication > Sign In / Providers > "Allow manual linking").
const ConnectedAccounts = () => {
  const { t } = useI18n();
  const p = t.profile;
  const [identities, setIdentities] = useState<UserIdentity[] | null>(null);
  const [busy, setBusy] = useState<Provider | null>(null);

  const load = async () => {
    const { data, error } = await supabase.auth.getUserIdentities();
    if (error) {
      toast.error(p.accountsError + error.message);
      setIdentities([]);
      return [];
    }
    setIdentities(data.identities);
    return data.identities;
  };

  useEffect(() => {
    // Volta do provedor: erro vem na URL (?error_code=...); sucesso = a identidade agora existe
    const params = new URLSearchParams(window.location.search + window.location.hash.replace(/^#/, '&'));
    const errorCode = params.get('error_code');
    const pending = sessionStorage.getItem(PENDING_KEY) as Provider | null;
    sessionStorage.removeItem(PENDING_KEY);
    const pendingName = PROVIDERS.find((x) => x.id === pending)?.name ?? '';

    load().then((list) => {
      if (errorCode) {
        toast.error(errorCode === 'identity_already_exists' ? fmt(p.accountsTaken, { provider: pendingName }) : p.accountsError + (params.get('error_description') ?? errorCode));
        window.history.replaceState(null, '', window.location.pathname);
      } else if (pending && list.some((i) => i.provider === pending)) {
        toast.success(fmt(p.accountsLinked, { provider: pendingName }));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // O login por e-mail foi desligado: só as identidades de SSO dão acesso
  const ssoCount = (identities ?? []).filter((i) => PROVIDERS.some((x) => x.id === i.provider)).length;

  const connect = async (provider: Provider) => {
    setBusy(provider);
    sessionStorage.setItem(PENDING_KEY, provider);
    const { error } = await supabase.auth.linkIdentity({ provider, options: { redirectTo: `${window.location.origin}/perfil` } });
    if (error) {
      sessionStorage.removeItem(PENDING_KEY);
      toast.error(/manual linking/i.test(error.message) ? p.accountsManualOff : p.accountsError + error.message);
      setBusy(null);
    }
  };

  const disconnect = async (identity: UserIdentity, name: string) => {
    if (!window.confirm(fmt(p.accountsConfirm, { provider: name }))) return;
    setBusy(identity.provider as Provider);
    const { error } = await supabase.auth.unlinkIdentity(identity);
    if (error) toast.error(p.accountsError + error.message);
    else {
      toast.success(fmt(p.accountsUnlinked, { provider: name }));
      await load();
    }
    setBusy(null);
  };

  return (
    <Cell c={[1, 2, 3]} s={[8, 14, 12]} panel reveal={0.12}>
      <div className="h-[var(--cell)] flex items-center gap-3 shadow-[inset_0_-1px_0_var(--line)]">
        <span className="w-[var(--cell)] h-full flex items-center justify-center text-primary-strong shadow-[inset_-1px_0_0_var(--line)]"><Link2 size={18} /></span>
        <h3 className="title">{p.accountsTitle}</h3>
      </div>
      <SnapBox className={`${px} py-3`}><p className="text-xs text-muted leading-relaxed">{p.accountsHint}</p></SnapBox>

      {identities === null ? (
        <div className="h-[calc(var(--cell)*2)] flex items-center justify-center"><Loader2 className="animate-spin text-primary-strong" /></div>
      ) : (
        PROVIDERS.map(({ id, name, icon }) => {
          const identity = identities.find((i) => i.provider === id);
          const isLast = Boolean(identity) && ssoCount <= 1;
          return (
            <div key={id} className="flex items-stretch min-h-[var(--cell)] shadow-[inset_0_1px_0_var(--line)]">
              <span className="w-[var(--cell)] shrink-0 flex items-center justify-center text-lg shadow-[inset_-1px_0_0_var(--line)]">
                <FontAwesomeIcon icon={icon} />
              </span>
              <div className={`flex-1 min-w-0 self-center ${px} py-2`}>
                <p className="text-sm font-medium">{name}</p>
                <p className="text-xs text-muted truncate">
                  {identity ? (
                    <><span className="text-primary-strong font-semibold">{p.accountsConnected}</span>{identityLabel(identity) && ` · ${identityLabel(identity)}`}</>
                  ) : (
                    p.accountsNotConnected
                  )}
                </p>
              </div>
              {identity ? (
                <button
                  onClick={() => disconnect(identity, name)}
                  disabled={busy !== null || isLast}
                  title={isLast ? p.accountsLast : undefined}
                  className={`shrink-0 w-[calc(var(--cell)*2)] flex items-center justify-center label !text-xs shadow-[inset_1px_0_0_var(--line)] transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-inherit disabled:cursor-not-allowed`}
                >
                  {busy === id ? <Loader2 size={14} className="animate-spin" /> : p.accountsDisconnect}
                </button>
              ) : (
                <button onClick={() => connect(id)} disabled={busy !== null} className="gbtn gbtn-ink shrink-0 !h-auto !text-xs w-[calc(var(--cell)*2)] !justify-center">
                  {busy === id ? <Loader2 size={14} className="animate-spin" /> : p.accountsConnect}
                </button>
              )}
            </div>
          );
        })
      )}
      {ssoCount === 1 && <div className="shadow-[inset_0_1px_0_var(--line)]"><SnapBox className={`${px} py-3`}><p className="text-xs text-muted">{p.accountsLast}</p></SnapBox></div>}
    </Cell>
  );
};

export default ConnectedAccounts;
