import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { RequireAdmin, RequireAuth } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AdminSongEditorPage } from './pages/AdminSongEditorPage';
import { AdminSongsPage } from './pages/AdminSongsPage';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { LoginPage } from './pages/LoginPage';
import { PracticePage } from './pages/PracticePage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { TrainingsPage } from './pages/TrainingsPage';
import { WelcomePage } from './pages/WelcomePage';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Mantém fallback amigável sem tela vazia em caso de erro inesperado
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-5 py-8">
          <div className="w-full max-w-md bg-surface-container-low rounded-2xl p-6 border border-outline-variant/70 vozes-card flex flex-col items-center text-center gap-4">
            <h1 className="font-headline text-headline-md text-on-surface">
              Algo inesperado aconteceu
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Não foi possível carregar esta visualização no momento. Você pode recarregar a página para continuar usando o Voicers.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/inicio')}
              className="voicers-btn-primary inline-flex items-center justify-center min-h-11 px-5 py-2.5 rounded-xl font-label text-label-md"
            >
              Recarregar plataforma
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

function PageTransition({ children }: { children: ReactNode }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-screen"
    >
      {children}
    </motion.div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <Routes location={location}>
      <Route
        path="/"
        element={
          <PageTransition key={location.pathname}>
            <WelcomePage />
          </PageTransition>
        }
      />
      <Route
        path="/boas-vindas"
        element={
          <PageTransition key={location.pathname}>
            <WelcomePage />
          </PageTransition>
        }
      />
      <Route
        path="/login"
        element={
          <PageTransition key={location.pathname}>
            <LoginPage />
          </PageTransition>
        }
      />
      <Route
        path="/redefinir-senha"
        element={
          <PageTransition key={location.pathname}>
            <ResetPasswordPage />
          </PageTransition>
        }
      />

      <Route
        path="/inicio"
        element={
          <RequireAuth>
            <PageTransition key={location.pathname}>
              <HomePage />
            </PageTransition>
          </RequireAuth>
        }
      />
      <Route
        path="/musicas"
        element={
          <RequireAuth>
            <PageTransition key={location.pathname}>
              <LibraryPage />
            </PageTransition>
          </RequireAuth>
        }
      />
      <Route
        path="/musicas/:id"
        element={
          <RequireAuth>
            <PageTransition key={location.pathname}>
              <PracticePage />
            </PageTransition>
          </RequireAuth>
        }
      />
      <Route
        path="/treinos"
        element={
          <RequireAuth>
            <PageTransition key={location.pathname}>
              <TrainingsPage />
            </PageTransition>
          </RequireAuth>
        }
      />

      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <PageTransition key={location.pathname}>
              <AdminSongsPage />
            </PageTransition>
          </RequireAdmin>
        }
      />
      <Route
        path="/admin/musicas/nova"
        element={
          <RequireAdmin>
            <PageTransition key={location.pathname}>
              <AdminSongEditorPage />
            </PageTransition>
          </RequireAdmin>
        }
      />
      <Route
        path="/admin/musicas/:id"
        element={
          <RequireAdmin>
            <PageTransition key={location.pathname}>
              <AdminSongEditorPage />
            </PageTransition>
          </RequireAdmin>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppErrorBoundary>
              <AnimatedRoutes />
            </AppErrorBoundary>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
