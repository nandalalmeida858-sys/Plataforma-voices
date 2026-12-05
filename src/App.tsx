import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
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

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="/boas-vindas" element={<WelcomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/redefinir-senha" element={<ResetPasswordPage />} />

            <Route
              path="/inicio"
              element={
                <RequireAuth>
                  <HomePage />
                </RequireAuth>
              }
            />
            <Route
              path="/musicas"
              element={
                <RequireAuth>
                  <LibraryPage />
                </RequireAuth>
              }
            />
            <Route
              path="/musicas/:id"
              element={
                <RequireAuth>
                  <PracticePage />
                </RequireAuth>
              }
            />
            <Route
              path="/treinos"
              element={
                <RequireAuth>
                  <TrainingsPage />
                </RequireAuth>
              }
            />

            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminSongsPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/musicas/nova"
              element={
                <RequireAdmin>
                  <AdminSongEditorPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/musicas/:id"
              element={
                <RequireAdmin>
                  <AdminSongEditorPage />
                </RequireAdmin>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
