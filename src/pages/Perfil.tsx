import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Block, Cell, GridSection, SnapBox, Spacer } from '../components/grid/Grid';
import { useI18n } from '../i18n/context';
import MyGroups from '../components/MyGroups';
import ProfileEditor from '../components/ProfileEditor';
import ConnectedAccounts from '../components/ConnectedAccounts';
import UserAvatar from '../components/UserAvatar';
import { useMyProfile } from '../lib/useMyProfile';

const Profile: React.FC = () => {
  const { t } = useI18n();
  const p = t.profile;
  const { avatarUrl } = useMyProfile();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ id: '', full_name: '', email: '' });

  useEffect(() => {
    const getProfile = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const { data, error } = await supabase.from('profiles').select('full_name').eq('id', session.user.id).single();
          if (error) throw error;
          setProfile({ id: session.user.id, full_name: data.full_name || '', email: session.user.email || '' });
        }
      } catch {
        toast.error(p.toastLoadError);
      } finally {
        setLoading(false);
      }
    };
    getProfile();
  }, [p.toastLoadError]);

  if (loading) return <div className="min-h-screen bg-ink grid-lines t-dark flex items-center justify-center"><Loader2 className="animate-spin text-primary" size={36} /></div>;

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />

      <GridSection theme="dark" pt={1} pb={2} className="overflow-hidden">
        <Spacer rows={[1, 2, 2]} />
        {/* Foto em 3x3 células; self-start para não esticar junto com o bloco do nome */}
        <Cell c={[1, 2, 3]} s={3} rows={3} className="self-start">
          <UserAvatar url={avatarUrl} name={profile.full_name} className="absolute inset-0 w-full h-full" textClass="display-xl !leading-none" />
        </Cell>
        <Cell c={[1, 5, 6]} s={[8, 11, 14]} innerClassName="px-[calc(var(--cell)*0.3)]">
          <div className="h-[var(--cell)] flex items-center"><span className="eyebrow text-primary">{p.eyebrow}</span></div>
          <SnapBox><h1 className="display break-words">{profile.full_name || p.userFallback}</h1></SnapBox>
        </Cell>

        <Block x={[0, 14, 21]} y={[0, 1, 1]} w={2} h={2} show={[false, true, true]} className="bg-orange" />
        <Block x={[0, 13, 20]} y={3} w={1} h={1} show={[false, true, true]} className="bg-orange" />
      </GridSection>

      <GridSection theme="light">
        {profile.id && (
          <>
            <MyGroups userId={profile.id} />
            <Spacer />
          </>
        )}
        {/* Perfil inteiro (nome, e-mail e mural) num formulário só, com um botão de salvar */}
        {profile.id && <ProfileEditor userId={profile.id} email={profile.email} onSaved={(full_name) => setProfile((pr) => ({ ...pr, full_name }))} />}
        <Spacer />
        {/* Login só por SSO: em vez de senha, as contas (GitHub/Google) conectadas */}
        <ConnectedAccounts />
      </GridSection>

      <Footer />
    </div>
  );
};

export default Profile;