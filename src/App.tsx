import type { ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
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

function PageTransition({ children }: { children: ReactNode }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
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
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageTransition>
              <WelcomePage />
            </PageTransition>
          }
        />
        <Route
          path="/boas-vindas"
          element={
            <PageTransition>
              <WelcomePage />
            </PageTransition>
          }
        />
        <Route
          path="/login"
          element={
            <PageTransition>
              <LoginPage />
            </PageTransition>
          }
        />
        <Route
          path="/redefinir-senha"
          element={
            <PageTransition>
              <ResetPasswordPage />
            </PageTransition>
          }
        />

        <Route
          path="/inicio"
          element={
            <RequireAuth>
              <PageTransition>
                <HomePage />
              </PageTransition>
            </RequireAuth>
          }
        />
        <Route
          path="/musicas"
          element={
            <RequireAuth>
              <PageTransition>
                <LibraryPage />
              </PageTransition>
            </RequireAuth>
          }
        />
        <Route
          path="/musicas/:id"
          element={
            <RequireAuth>
              <PageTransition>
                <PracticePage />
              </PageTransition>
            </RequireAuth>
          }
        />
        <Route
          path="/treinos"
          element={
            <RequireAuth>
              <PageTransition>
                <TrainingsPage />
              </PageTransition>
            </RequireAuth>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <PageTransition>
                <AdminSongsPage />
              </PageTransition>
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/musicas/nova"
          element={
            <RequireAdmin>
              <PageTransition>
                <AdminSongEditorPage />
              </PageTransition>
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/musicas/:id"
          element={
            <RequireAdmin>
              <PageTransition>
                <AdminSongEditorPage />
              </PageTransition>
            </RequireAdmin>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AnimatedRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
