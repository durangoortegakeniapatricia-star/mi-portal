import type { PublicUser } from '../types/auth.ts';

export type AuthMode = 'login' | 'register';
export type PortalSection = 'resumen' | 'tarjeta' | 'historial';

interface TopBarProps {
  user: PublicUser | null;
  authMode: AuthMode;
  activeSection: PortalSection;
  onSelectAuthMode: (mode: AuthMode) => void;
  onSelectSection: (section: PortalSection) => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function TopBar({
  user,
  authMode,
  activeSection,
  onSelectAuthMode,
  onSelectSection,
  onLogout,
  isLoggingOut,
}: TopBarProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            if (user) {
              onSelectSection('resumen');
            } else {
              onSelectAuthMode('login');
            }
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
        >
          Mi Portal
        </a>

        {user ? (
          <nav
            aria-label="Navegación del portal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => onSelectSection('resumen')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${
                activeSection === 'resumen'
                  ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8'
                  : 'hover:text-slate-900'
              }`}
            >
              Resumen
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('tarjeta')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${
                activeSection === 'tarjeta'
                  ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8'
                  : 'hover:text-slate-900'
              }`}
            >
              Información
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('historial')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${
                activeSection === 'historial'
                  ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8'
                  : 'hover:text-slate-900'
              }`}
            >
              Historial
            </button>
          </nav>
        ) : (
          <nav
            aria-label="Navegación de acceso"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => onSelectAuthMode('login')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${
                authMode === 'login'
                  ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8'
                  : 'hover:text-slate-900'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => onSelectAuthMode('register')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${
                authMode === 'register'
                  ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8'
                  : 'hover:text-slate-900'
              }`}
            >
              Registro
            </button>
            <a
              href="#caracteristicas"
              className="whitespace-nowrap shrink-0 py-1 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
            >
              Características
            </a>
          </nav>
        )}

        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {isLoggingOut ? 'Cerrando...' : 'Cerrar sesión'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {authMode === 'login' ? 'Crear cuenta' : 'Iniciar sesión'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
