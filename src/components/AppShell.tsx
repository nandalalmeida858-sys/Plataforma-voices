import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AudioLines,
  Home,
  Library,
  LogOut,
  Mic,
  Play,
  Shield,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DynamicPageBackground } from './DynamicPageBackground';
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
    <div className="relative min-h-screen flex flex-col lg:flex-row text-on-surface">
      <DynamicPageBackground />

      {/* Navegação lateral Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-surface-container-lowest/90 backdrop-blur-md border-r border-outline-variant/60 p-5 justify-between h-screen sticky top-0 z-20">
        <div className="flex flex-col gap-7">
          <Link
            to="/inicio"
            className="flex items-center gap-3 px-2 py-1 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <div
              className="h-10 w-10 rounded-lg text-white flex items-center justify-center shrink-0 shadow-md"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, #1D63FF 0%, #FF5722 55%, #FF9100 100%)',
              }}
            >
              <AudioLines className="h-5 w-auto" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-on-surface leading-tight tracking-wide">
                Voicers
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">
                Treinamento vocal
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
                      ? 'flex items-center gap-3 min-h-12 px-4 py-3 rounded-lg bg-secondary-container text-on-secondary-container border border-primary/40 font-label text-label-lg whitespace-nowrap shadow-sm'
                      : 'flex items-center gap-3 min-h-12 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-label text-label-lg transition-colors whitespace-nowrap'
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
              className="flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-lg bg-surface-container text-tertiary border border-outline-variant/60 hover:border-tertiary/70 font-label text-label-md transition-colors whitespace-nowrap"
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
      <div className="relative z-10 flex-1 flex flex-col min-w-0 pb-28 lg:pb-12">
        {topSlot ?? (
          <header className="lg:hidden flex items-center justify-between gap-2 px-4 sm:px-5 pt-3.5 pb-3 border-b border-outline-variant/40 bg-surface-container-lowest/85 backdrop-blur-md sticky top-0 z-20">
            <Link to="/inicio" className="flex items-center gap-2.5 shrink-0">
              <div
                className="h-10 w-10 rounded-lg text-white flex items-center justify-center shadow-sm shrink-0"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, #1D63FF 0%, #FF5722 55%, #FF9100 100%)',
                }}
              >
                <AudioLines className="h-5 w-auto" aria-hidden="true" />
              </div>
              <span className="font-headline text-headline-sm text-on-surface tracking-wide">
                Voicers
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

      {/* Barra de navegação inferior flutuante (Celular) com botão central circular elevado */}
      <nav
        aria-label="Navegação inferior"
        className="lg:hidden fixed bottom-3 inset-x-4 z-30 max-w-md mx-auto rounded-2xl bg-surface-container-low/95 backdrop-blur-md border border-outline-variant/70 px-3 py-1.5 shadow-2xl"
      >
        <div className="grid grid-cols-3 items-center gap-2">
          <NavLink
            to="/musicas"
            className={
              activeNav === 'musicas'
                ? 'flex flex-col items-center justify-center gap-0.5 min-h-12 py-1 rounded-xl text-primary font-semibold'
                : 'flex flex-col items-center justify-center gap-0.5 min-h-12 py-1 rounded-xl text-on-surface-variant hover:text-on-surface'
            }
          >
            <Library className="w-5 h-5" aria-hidden="true" />
            <span className="font-label text-[11px]">Músicas</span>
          </NavLink>

          <div className="flex flex-col items-center justify-center relative">
            <NavLink
              to="/inicio"
              aria-label="Início e acesso rápido ao Player"
              className={`-mt-6 w-14 h-14 rounded-full flex items-center justify-center text-white shadow-xl transition-transform active:scale-95 border-4 border-surface ${
                activeNav === 'inicio' ? 'ring-2 ring-[#FF9100]/70' : ''
              }`}
              style={{
                backgroundImage:
                  'linear-gradient(135deg, #1D63FF 0%, #FF5722 100%)',
                boxShadow:
                  '0 10px 24px -4px rgba(29, 99, 255, 0.55), 0 6px 14px -4px rgba(255, 87, 34, 0.45)',
              }}
            >
              <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
            </NavLink>
            <span
              className={`font-label text-[11px] mt-0.5 ${
                activeNav === 'inicio'
                  ? 'text-primary font-semibold'
                  : 'text-on-surface-variant'
              }`}
            >
              Início
            </span>
          </div>

          <NavLink
            to="/treinos"
            className={
              activeNav === 'treinos'
                ? 'flex flex-col items-center justify-center gap-0.5 min-h-12 py-1 rounded-xl text-primary font-semibold'
                : 'flex flex-col items-center justify-center gap-0.5 min-h-12 py-1 rounded-xl text-on-surface-variant hover:text-on-surface'
            }
          >
            <Mic className="w-5 h-5" aria-hidden="true" />
            <span className="font-label text-[11px]">Treinos</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
