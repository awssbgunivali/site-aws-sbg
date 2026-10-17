import { Link } from '../groups/GroupLink';
import { ArrowRight } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PageHero from '../components/PageHero';
import { Cell, Spacer } from '../components/grid/Grid';
import { useI18n } from '../i18n/context';

const TEXT = {
  pt: { title: 'Página não encontrada', subtitle: 'O endereço pode ter mudado ou o conteúdo não existe mais.', back: 'Voltar ao início' },
  en: { title: 'Page not found', subtitle: 'The address may have changed or the content no longer exists.', back: 'Back to home' },
  es: { title: 'Página no encontrada', subtitle: 'La dirección pudo haber cambiado o el contenido ya no existe.', back: 'Volver al inicio' },
};

const NotFound = () => {
  const { lang } = useI18n();
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <div className="min-h-screen bg-ink text-white">
      <Header />
      <PageHero eyebrow="404" title={t.title} subtitle={t.subtitle} accent="bg-magenta" pb={3}>
        <Spacer />
        <Cell c={[1, 2, 3]} s={[8, 6, 5]} rows={1} reveal={0.2}>
          <Link to="/" className="gbtn gbtn-primary w-full">{t.back} <ArrowRight size={18} /></Link>
        </Cell>
      </PageHero>
      <Footer />
    </div>
  );
};

export default NotFound;
