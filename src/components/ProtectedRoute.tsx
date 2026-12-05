import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

function FullScreenLoading() {
  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-3 px-5">
      <Loader2 className="w-8 h-8 text-primary animate-spin" aria-hidden="true" />
      <p className="font-body text-body-md text-on-surface-variant">
        Verificando sua sessão...
      </p>
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, session, isConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullScreenLoading />;
  }

  if (!isConfigured || !session) {
    const redirectTarget = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: redirectTarget }}
      />
    );
  }

  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { loading, session, isConfigured, isAdmin, user, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullScreenLoading />;
  }

  if (!isConfigured || !session) {
    const redirectTarget = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: redirectTarget }}
      />
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center px-5 py-8">
        <div className="w-full max-w-md bg-surface-container-low rounded-lg p-6 border border-outline-variant/50 flex flex-col items-center text-center gap-5 animate-vozes-enter">
          <div className="w-14 h-14 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Acesso restrito à administração
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              A conta conectada (<span className="text-on-surface">{user?.email}</span>) não possui permissão de administração. Somente a conta administradora configurada no banco de dados pode gerenciar músicas e guias vocais.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <Link
              to="/inicio"
              className="inline-flex items-center justify-center gap-2 min-h-12 flex-1 px-4 py-3 rounded-md bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-lg"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              <span>Voltar ao início</span>
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center justify-center gap-2 min-h-12 px-4 py-3 rounded-md bg-surface-container-high text-on-surface border border-outline-variant hover:border-primary/60 font-label text-label-md"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Trocar conta</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
