import { useEffect, useState } from 'react';
import { AuthView } from './components/AuthView.tsx';
import { PrivatePortal } from './components/PrivatePortal.tsx';
import { TopBar, type AuthMode, type PortalSection } from './components/TopBar.tsx';
import { AuthApiError, fetchCurrentProfile, logoutUser } from './services/authApi.ts';
import type { AuthSessionPayload } from './types/auth.ts';

export default function App() {
  const [session, setSession] = useState<AuthSessionPayload | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [activeSection, setActiveSection] = useState<PortalSection>('resumen');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCurrentProfile()
      .then((profile) => {
        if (active) {
          setSession(profile);
        }
      })
      .catch(() => {
        // Sin sesión activa al cargar la página
      })
      .finally(() => {
        if (active) {
          setIsCheckingSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAuthSuccess = (newSession: AuthSessionPayload) => {
    setSession(newSession);
    setActiveSection('resumen');
    setRefreshError(null);
    setNoticeMessage(null);
  };

  const handleRefreshProfile = async () => {
    if (!session) return;
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      const updated = await fetchCurrentProfile();
      setSession(updated);
    } catch (error) {
      if (error instanceof AuthApiError && error.status === 401) {
        setSession(null);
        setAuthMode('login');
        setNoticeMessage('Tu sesión expiró. Inicia sesión nuevamente para continuar.');
      } else if (error instanceof AuthApiError) {
        setRefreshError(error.message);
      } else {
        setRefreshError('No fue posible actualizar los datos en este momento.');
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutUser();
    } catch {
      // Aunque falle la red, limpiamos el estado local de la interfaz.
    } finally {
      setSession(null);
      setAuthMode('login');
      setActiveSection('resumen');
      setRefreshError(null);
      setIsLoggingOut(false);
      setNoticeMessage('Has cerrado sesión correctamente.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <TopBar
        user={session?.user ?? null}
        authMode={authMode}
        activeSection={activeSection}
        onSelectAuthMode={(nextMode) => {
          setAuthMode(nextMode);
          setNoticeMessage(null);
        }}
        onSelectSection={setActiveSection}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <div className="flex-1">
        {isCheckingSession ? (
          <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8" aria-busy="true">
            <div className="space-y-4">
              <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
              <div className="h-44 w-full animate-pulse rounded-xl bg-slate-200" />
            </div>
          </main>
        ) : session ? (
          <PrivatePortal
            user={session.user}
            loginAt={session.loginAt}
            totalLogins={session.totalLogins}
            recentLogins={session.recentLogins}
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            onRefresh={handleRefreshProfile}
            isRefreshing={isRefreshing}
            refreshError={refreshError}
            onLogout={handleLogout}
            isLoggingOut={isLoggingOut}
          />
        ) : (
          <AuthView
            mode={authMode}
            onModeChange={setAuthMode}
            onSuccess={handleAuthSuccess}
            noticeMessage={noticeMessage}
            onDismissNotice={() => setNoticeMessage(null)}
          />
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>Mi Portal · Espacio personal seguro</p>
          <p>Datos gestionados exclusivamente en el servidor</p>
        </div>
      </footer>
    </div>
  );
}
