import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AudioLines,
  Home,
  Library,
  LogOut,
  Mic,
  Shield,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ThemeSelector } from './ThemeSelector';

interface AppShellProps {
  children: ReactNode;
  activeNav?: 'inicio' | 'musicas' | 'treinos';
  topSlot?: ReactNode;
}

export function AppShell({ children, activeNav, topSlot }: AppShellProps) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  const registeredName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    null;

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const navItems = [
    { to: '/inicio', key: 'inicio' as const, label: 'Início', icon: Home },
    { to: '/musicas', key: 'musicas' as const, label: 'Músicas', icon: Library },
    { to: '/treinos', key: 'treinos' as const, label: 'Treinos', icon: Mic },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface vozes-ambient-canvas text-on-surface">
      {/* Navegação lateral Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-surface-container-lowest/90 backdrop-blur-md border-r border-outline-variant/50 p-5 justify-between h-screen sticky top-0">
        <div className="flex flex-col gap-7">
          <Link
            to="/inicio"
            className="flex items-center gap-3 px-2 py-1 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/25 via-secondary-container to-electric/20 border border-primary/30 text-primary flex items-center justify-center shrink-0">
              <AudioLines className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-on-surface leading-tight">
                Vozes
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">
                Apoio vocal
              </span>
            </div>
          </Link>

          <nav aria-label="Navegação principal" className="flex flex-col gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.key;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={
                    isActive
                      ? 'flex items-center gap-3 min-h-12 px-4 py-3 rounded-md bg-secondary-container text-on-secondary-container border border-primary/30 font-label text-label-lg whitespace-nowrap shadow-sm'
                      : 'flex items-center gap-3 min-h-12 px-4 py-3 rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-label text-label-lg transition-colors whitespace-nowrap'
                  }
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${isActive ? 'text-primary' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface-variant px-1">
              Tema
            </span>
            <ThemeSelector className="w-full justify-between" />
          </div>

          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-md bg-surface-container text-tertiary border border-outline-variant/60 hover:border-tertiary/70 font-label text-label-md transition-colors whitespace-nowrap"
            >
              <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Administração</span>
            </Link>
          )}

          <div className="pt-4 border-t border-outline-variant/50 flex items-center justify-between gap-2 px-1">
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-md text-on-surface truncate">
                {registeredName || 'Minha conta'}
              </span>
              <span className="font-label text-label-sm text-on-surface-variant truncate">
                {user?.email ?? ''}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sair da conta"
              title="Sair da conta"
              className="inline-flex items-center justify-center w-11 h-11 rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-12">
        {topSlot ?? (
          <header className="lg:hidden flex items-center justify-between gap-2 px-4 sm:px-5 pt-4 pb-3 border-b border-outline-variant/30 bg-surface-container-lowest/70 backdrop-blur-md sticky top-0 z-20">
            <Link to="/inicio" className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary/25 via-secondary-container to-electric/20 border border-primary/30 text-primary flex items-center justify-center">
                <AudioLines className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="font-headline text-headline-sm text-on-surface">
                Vozes
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <ThemeSelector compact />
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-md bg-surface-container text-tertiary border border-outline-variant/50 font-label text-label-md"
                >
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  <span>Admin</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sair da conta"
                className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-md bg-surface-container text-on-surface-variant hover:text-on-surface border border-outline-variant/40 font-label text-label-md"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </div>
          </header>
        )}

        {children}
      </div>

      {/* Barra de navegação inferior (Celular) */}
      <nav
        aria-label="Navegação inferior"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-low/95 backdrop-blur-md border-t border-outline-variant/50 px-2 py-1.5"
      >
        <div className="grid grid-cols-3 gap-1 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={
                  isActive
                    ? 'flex flex-col items-center justify-center gap-1 min-h-12 py-1 rounded-md bg-secondary-container/70 text-primary'
                    : 'flex flex-col items-center justify-center gap-1 min-h-12 py-1 rounded-md text-on-surface-variant hover:text-on-surface'
                }
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="font-label text-label-sm">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
