import { type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Icon } from './Icon';

function FullScreenLoading({ label }: { label: string }) {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-5">
      <div className="bg-surface-container rounded-lg p-6 border border-outline-variant/40 flex items-center gap-4 max-w-sm w-full animate-surface-enter">
        <Icon name="progress_activity" className="text-3xl text-primary animate-spin shrink-0" />
        <div className="flex flex-col gap-0.5">
          <span className="font-title text-title-md text-on-surface">{label}</span>
          <span className="font-body text-body-md text-on-surface-variant">Aguarde um instante...</span>
        </div>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, loading, isConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullScreenLoading label="Verificando sessão..." />;
  }

  if (!isConfigured || !session) {
    const target = `${location.pathname}${location.search}`;
    const loginPath = target && target !== '/' ? `/login?destino=${encodeURIComponent(target)}` : '/login';
    return <Navigate to={loginPath} replace />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: { children: ReactNode }) {
  const { session, profile, isAdmin, loading, isConfigured, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullScreenLoading label="Verificando permissões..." />;
  }

  if (!isConfigured || !session) {
    const target = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?destino=${encodeURIComponent(target)}`} replace />;
  }

  if (session && !profile) {
    return <FullScreenLoading label="Carregando perfil..." />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-5 py-8">
        <div className="w-full max-w-md bg-surface-container-low rounded-lg p-6 border border-error/40 flex flex-col items-center text-center gap-4 animate-surface-enter">
          <div className="w-14 h-14 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
            <Icon name="lock" className="text-3xl" />
          </div>
          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-headline-sm text-on-surface">
              Acesso restrito à administração
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Esta área é exclusiva para a conta administradora autorizada no banco de dados. Sua conta atual possui acesso de cantor(a).
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full pt-2">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 min-h-12 flex-1 px-5 py-3 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change"
            >
              <Icon name="home" className="text-xl" />
              <span>Ir para o início</span>
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center justify-center gap-2 min-h-12 px-4 py-3 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary/60 font-label text-label-md transition-colors duration-state-change"
            >
              <Icon name="logout" className="text-lg" />
              <span>Trocar conta</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
