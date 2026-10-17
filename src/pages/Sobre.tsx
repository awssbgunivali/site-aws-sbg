import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import GroupAboutSection from '../components/sections/GroupAboutSection';
import TimelineSection from '../components/sections/TimelineSection';
import MascotSection from '../components/sections/MascotSection';
import { useI18n } from '../i18n/context';

// O grupo: apresentação, linha do tempo e mascote (o programa em si fica na página inicial da plataforma)
const Sobre = () => {
  const { t } = useI18n();
  const p = t.pages;

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <PageHero eyebrow={p.aboutEyebrow} title={p.aboutTitle} subtitle={p.aboutSubtitle} accent="bg-magenta" />
      <GroupAboutSection />
      <TimelineSection />
      <MascotSection />
      <Footer />
    </div>
  );
};

export default Sobre;
