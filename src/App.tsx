import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import PageMeta from './components/PageMeta';
import ScrollManager from './components/ScrollManager';
import ErrorBoundary from './components/ErrorBoundary';
import { GroupLayout } from './groups/GroupProvider';
import { HostGate } from './groups/HostGate';
import { PlatformProvider } from './platform/PlatformProvider';
import { Toaster } from 'sonner';

// Só a Home vai no bundle inicial: as outras páginas (inclusive painel e perfil, que só a equipe usa)
// carregam sob demanda, na primeira visita.
const ProgramHome = lazy(() => import('./pages/ProgramHome'));
const Grupos = lazy(() => import('./pages/Grupos'));
const NovoGrupo = lazy(() => import('./pages/NovoGrupo'));
const Sobre = lazy(() => import('./pages/Sobre'));
const Equipe = lazy(() => import('./pages/Equipe'));
const Links = lazy(() => import('./pages/Links'));
const Eventos = lazy(() => import('./pages/Eventos'));
const Galeria = lazy(() => import('./pages/Galeria'));
const Auth = lazy(() => import('./pages/Auth'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Perfil = lazy(() => import('./pages/Perfil'));
const Membros = lazy(() => import('./pages/Membros'));
const Admin = lazy(() => import('./pages/Admin'));
const NotFound = lazy(() => import('./pages/NotFound'));

/** Enquanto a página carrega: fundo da grade, sem "piscar" branco */
const PageFallback = () => <div className="min-h-screen bg-ink grid-lines t-dark" aria-busy="true" />;

import { GridProvider } from './components/grid/GridProvider';
import { I18nProvider } from './i18n/I18nProvider';
import { MotionConfig } from 'framer-motion';

/** Endereço antigo da agenda: .../agenda -> .../eventos (relativo, vale também no domínio próprio do grupo) */
const OldAgenda = () => <Navigate to="../eventos" relative="path" replace />;

/** Páginas de um grupo: as mesmas em /<grupo>/... e no domínio próprio do grupo */
const groupRoutes = (
  <>
    <Route index element={<Home />} />
    <Route path="sobre" element={<Sobre />} />
    <Route path="equipe" element={<Equipe />} />
    <Route path="eventos" element={<Eventos />} />
    <Route path="galeria" element={<Galeria />} />
    <Route path="agenda" element={<OldAgenda />} />
    <Route path="membros" element={<Membros />} />
    <Route path="links" element={<Links />} />
    <Route path="dashboard" element={<Dashboard />} />
    <Route path="*" element={<NotFound />} />
  </>
);

export default function App() {
  return (
    <PlatformProvider>
    <I18nProvider>
    <MotionConfig reducedMotion="user">
    <GridProvider>
      <Toaster 
          theme="dark" 
          position="top-right" 
          richColors 
          toastOptions={{
            style: { 
              background: '#161D26',
              border: '1px solid #2F3742',
              borderRadius: 0,
              color: '#fff',
              fontFamily: '"IBM Plex Mono", monospace'
            },
          }}
        />
      <Router>
        <ScrollManager />
        <ErrorBoundary>
        <Suspense fallback={<PageFallback />}>
        <HostGate fallback={<PageFallback />}>
          {(hostSlug) => (
            <>
              <PageMeta />
              {hostSlug ? (
                // Domínio próprio de um grupo: o site inteiro é o do grupo, sem "/<grupo>" nos endereços
                <Routes>
                  <Route path="/login" element={<Auth />} />
                  <Route path="/perfil" element={<Perfil />} />
                  <Route path="/" element={<GroupLayout fixedSlug={hostSlug} />}>{groupRoutes}</Route>
                </Routes>
              ) : (
                <Routes>
                  {/* Páginas da plataforma: escolha do grupo, conta e administração */}
                  <Route path="/" element={<ProgramHome />} />
                  <Route path="/grupos" element={<Grupos />} />
                  <Route path="/grupos/novo" element={<NovoGrupo />} />
                  {/* Eventos, galeria e mural de TODOS os grupos juntos (os de cada grupo ficam em /<grupo>/eventos, /galeria e /membros) */}
                  <Route path="/eventos" element={<Eventos />} />
                  <Route path="/galeria" element={<Galeria />} />
                  <Route path="/membros" element={<Membros />} />
                  <Route path="/login" element={<Auth />} />
                  <Route path="/perfil" element={<Perfil />} />
                  <Route path="/admin" element={<Admin />} />
                  {/* Cada grupo tem o próprio site em /<slug> */}
                  <Route path="/:slug" element={<GroupLayout />}>{groupRoutes}</Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              )}
            </>
          )}
        </HostGate>
        </Suspense>
        </ErrorBoundary>
      </Router>
    </GridProvider>
    </MotionConfig>
    </I18nProvider>
    </PlatformProvider>
  );
}
