import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import GallerySection from '../components/sections/GallerySection';
import { useI18n } from '../i18n/context';
import { useGroupOptional } from '../groups/context';
import { useGroupsText } from '../i18n/groups';

const Galeria = () => {
  const { t } = useI18n();
  const h = t.home;
  const group = useGroupOptional();
  const pg = useGroupsText().program.gallery;

  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <PageHero eyebrow={group ? h.galleryEyebrow : pg.eyebrow} title={group ? h.galleryTitle : pg.title} subtitle={group ? h.gallerySubtitle : pg.subtitle} accent="bg-orange" />
      <GallerySection intro={false} />
      <Footer />
    </div>
  );
};

export default Galeria;
