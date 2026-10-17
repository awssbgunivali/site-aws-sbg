import { Component, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

const TEXT = {
  pt: { title: 'Algo não saiu como esperado', text: 'Recarregue a página. Se o problema continuar, tente de novo em alguns minutos.', button: 'Recarregar' },
  en: { title: 'Something went wrong', text: 'Reload the page. If the problem persists, try again in a few minutes.', button: 'Reload' },
  es: { title: 'Algo salió mal', text: 'Recarga la página. Si el problema continúa, inténtalo de nuevo en unos minutos.', button: 'Recargar' },
};

class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const lang = (document.documentElement.lang.slice(0, 2) as keyof typeof TEXT) || 'pt';
    const t = TEXT[lang] ?? TEXT.pt;
    return (
      <div className="min-h-screen bg-ink text-white grid-lines t-dark flex items-center justify-center p-6 text-center">
        <div className="panel max-w-md p-8">
          <p className="eyebrow text-primary mb-3">Erro</p>
          <h1 className="title !text-2xl mb-3">{t.title}</h1>
          <p className="text-muted mb-6">{t.text}</p>
          <button onClick={() => window.location.reload()} className="gbtn gbtn-primary w-full">{t.button}</button>
        </div>
      </div>
    );
  }
}

/** Evita a tela em branco: um erro de renderização vira uma mensagem. Reinicia a cada troca de página. */
const ErrorBoundary = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  return <Boundary key={pathname}>{children}</Boundary>;
};

export default ErrorBoundary;
