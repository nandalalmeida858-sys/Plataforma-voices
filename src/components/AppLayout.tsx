import { type ReactNode, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Icon } from './Icon';

interface AppLayoutProps {
  children: ReactNode;
  hideBottomNav?: boolean;
}

export function AppLayout({ children, hideBottomNav = false }: AppLayoutProps) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const displayName =
    profile?.full_name?.trim() ||
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split('@')[0] ||
    'Cantor(a)';

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    navigate('/login', { replace: true });
  };

  const navItems = [
    { to: '/', label: 'Início', icon: 'home', end: true },
    { to: '/musicas', label: 'Músicas', icon: 'library_music', end: false },
    { to: '/treinos', label: 'Treinos', icon: 'mic', end: false },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Navegação lateral Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-surface-container-lowest border-r border-outline-variant/40 p-5 justify-between min-h-screen max-h-screen sticky top-0">
        <div className="flex flex-col gap-8">
          <Link to="/" className="flex items-center gap-3 px-2 group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-md">
            <div className="w-10 h-10 rounded-md bg-secondary-container text-primary flex items-center justify-center transition-transform duration-state-change group-hover:scale-105">
              <Icon name="graphic_eq" filled className="text-2xl" />
            </div>
            <span className="font-headline text-headline-sm text-on-surface">Vozes</span>
          </Link>

          <nav aria-label="Navegação principal" className="flex flex-col gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? 'flex items-center gap-3 min-h-12 px-4 py-3 rounded-md bg-secondary-container text-on-secondary-container font-label text-label-lg transition-colors duration-state-change'
                    : 'flex items-center gap-3 min-h-12 px-4 py-3 rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-label text-label-lg transition-colors duration-state-change'
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon name={item.icon} filled={isActive} className="text-2xl" />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-outline-variant/40 flex flex-col gap-3 px-2">
          {isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-2 min-h-10 px-3 py-2 rounded-md bg-surface-container text-tertiary hover:bg-surface-container-high border border-outline-variant/40 font-label text-label-md transition-colors duration-state-change"
            >
              <Icon name="admin_panel_settings" className="text-lg" />
              <span>Administração</span>
            </Link>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-md text-on-surface truncate">{displayName}</span>
              <span className="font-label text-label-sm text-on-surface-variant truncate">
                {user?.email ?? ''}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Sair da conta"
              title="Sair da conta"
              className="inline-flex items-center justify-center w-10 h-10 rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface shrink-0 transition-colors duration-state-change disabled:opacity-50"
            >
              <Icon name="logout" className="text-xl" />
            </button>
          </div>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className={`flex-1 flex flex-col ${hideBottomNav ? 'pb-10' : 'pb-24 lg:pb-10'}`}>
        {/* Cabeçalho mobile */}
        <header className="lg:hidden flex items-center justify-between px-5 pt-5 pb-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-secondary-container text-primary flex items-center justify-center">
              <Icon name="graphic_eq" filled className="text-xl" />
            </div>
            <span className="font-headline text-headline-sm text-on-surface">Vozes</span>
          </Link>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                to="/admin"
                aria-label="Administração"
                className="inline-flex items-center gap-1 min-h-10 px-3 py-1.5 rounded-full bg-surface-container text-tertiary hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change"
              >
                <Icon name="admin_panel_settings" className="text-lg" />
                <span>Admin</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-full bg-surface-container text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors duration-state-change disabled:opacity-50"
            >
              <Icon name="logout" className="text-lg" />
              <span>Sair</span>
            </button>
          </div>
        </header>

        {children}
      </div>

      {/* Barra de navegação inferior (Celular) */}
      {!hideBottomNav && (
        <nav
          aria-label="Navegação inferior"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-high/95 backdrop-blur-sm border-t border-outline-variant/50 px-2 py-2"
        >
          <div className="grid grid-cols-3 gap-1 max-w-md mx-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? 'flex flex-col items-center justify-center gap-1 py-1.5 rounded-md text-primary transition-colors duration-state-change'
                    : 'flex flex-col items-center justify-center gap-1 py-1.5 rounded-md text-on-surface-variant hover:text-on-surface transition-colors duration-state-change'
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon name={item.icon} filled={isActive} className="text-2xl" />
                    <span className="font-label text-label-sm">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
