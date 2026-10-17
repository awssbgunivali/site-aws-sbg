import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import TeamSection from '../components/sections/TeamSection';
import { useI18n } from '../i18n/context';

// Líder e core team, com o seletor de gestões por ano
const Equipe = () => {
  const { t } = useI18n();
  const h = t.home;

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <PageHero eyebrow={h.teamEyebrow} title={h.teamTitle} subtitle={h.teamSubtitle} accent="bg-primary" pb={0} />
      <TeamSection intro={false} />
      <Footer />
    </div>
  );
};

export default Equipe;
