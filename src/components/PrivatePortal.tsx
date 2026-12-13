import { RefreshCw } from 'lucide-react';
import type { LoginRecordItem, PublicUser } from '../types/auth.ts';
import { formatDateTime, formatFullDate, formatShortDate, formatTime } from '../utils/dateFormat.ts';
import type { PortalSection } from './TopBar.tsx';

interface PrivatePortalProps {
  user: PublicUser;
  loginAt: string;
  totalLogins: number;
  recentLogins: LoginRecordItem[];
  activeSection: PortalSection;
  onSelectSection: (section: PortalSection) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  refreshError: string | null;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function PrivatePortal({
  user,
  loginAt,
  totalLogins,
  recentLogins,
  activeSection,
  onSelectSection,
  onRefresh,
  isRefreshing,
  refreshError,
  onLogout,
  isLoggingOut,
}: PrivatePortalProps) {
  const showResumen = activeSection === 'resumen';
  const showTarjeta = activeSection === 'resumen' || activeSection === 'tarjeta';
  const showHistorial = activeSection === 'resumen' || activeSection === 'historial';

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Sección privada · {user.email}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
            Hola, {user.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Bienvenido a Mi Portal. Tu fecha de ingreso actual es el{' '}
            <span className="font-medium text-slate-900 tabular-nums">
              {formatFullDate(loginAt)}
            </span>{' '}
            a las{' '}
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              {formatTime(loginAt)}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? 'Actualizando...' : 'Actualizar'}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap cursor-pointer md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {isLoggingOut ? 'Cerrando...' : 'Cerrar sesión'}
          </button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Vistas del portal"
        className="mb-6 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 md:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'resumen'}
          onClick={() => onSelectSection('resumen')}
          className={`min-h-[44px] rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSection === 'resumen' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Resumen
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'tarjeta'}
          onClick={() => onSelectSection('tarjeta')}
          className={`min-h-[44px] rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSection === 'tarjeta' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Información
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'historial'}
          onClick={() => onSelectSection('historial')}
          className={`min-h-[44px] rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeSection === 'historial' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Historial
        </button>
      </div>

      {refreshError && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {refreshError}
        </div>
      )}

      <div className="space-y-8">
        {showTarjeta && (
          <section
            aria-labelledby="titulo-tarjeta-info"
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-5 sm:flex-row sm:items-end">
              <div>
                <h2
                  id="titulo-tarjeta-info"
                  className="font-display text-xl font-semibold text-slate-900"
                >
                  Tarjeta de información
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Datos de tu cuenta autenticada y detalles de tu sesión actual en Mi Portal.
                </p>
              </div>
              <p className="font-mono text-xs text-slate-500 tabular-nums">
                Cuenta #{String(user.id).padStart(4, '0')}
              </p>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="border-b border-slate-100 pb-4 sm:border-b-0 sm:pb-0">
                <dt className="text-xs font-medium text-slate-500">Nombre del usuario</dt>
                <dd className="mt-1.5 text-base font-semibold text-slate-900">{user.name}</dd>
              </div>

              <div className="border-b border-slate-100 pb-4 sm:border-b-0 sm:pb-0">
                <dt className="text-xs font-medium text-slate-500">Correo electrónico</dt>
                <dd className="mt-1.5 break-all text-base font-medium text-slate-900">
                  {user.email}
                </dd>
              </div>

              <div className="border-b border-slate-100 pb-4 lg:border-b-0 lg:pb-0">
                <dt className="text-xs font-medium text-slate-500">Fecha de ingreso</dt>
                <dd className="mt-1.5 text-base font-medium text-slate-900 tabular-nums">
                  {formatDateTime(loginAt)}
                </dd>
              </div>

              <div className="border-b border-slate-100 pb-4 sm:border-b-0 sm:pb-0">
                <dt className="text-xs font-medium text-slate-500">Fecha de registro</dt>
                <dd className="mt-1.5 text-sm font-medium text-slate-800 tabular-nums">
                  {formatFullDate(user.createdAt)}
                </dd>
              </div>

              <div className="border-b border-slate-100 pb-4 sm:border-b-0 sm:pb-0">
                <dt className="text-xs font-medium text-slate-500">Ingresos registrados</dt>
                <dd className="mt-1.5 font-mono text-base font-semibold text-blue-700 tabular-nums">
                  {totalLogins} {totalLogins === 1 ? 'ingreso' : 'ingresos'}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-500">Estado de acceso</dt>
                <dd className="mt-1.5 text-sm font-medium text-emerald-700">
                  Sesión verificada en el servidor
                </dd>
              </div>
            </dl>
          </section>
        )}

        {showHistorial && (
          <section
            aria-labelledby="titulo-historial"
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-5 sm:flex-row sm:items-end">
              <div>
                <h2
                  id="titulo-historial"
                  className="font-display text-xl font-semibold text-slate-900"
                >
                  Historial reciente de ingresos
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Registro de los últimos accesos guardados para tu cuenta.
                </p>
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                Mostrando {recentLogins.length} de {totalLogins} registros
              </p>
            </div>

            {isRefreshing && recentLogins.length === 0 ? (
              <div className="mt-6 space-y-3" aria-busy="true">
                <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
              </div>
            ) : recentLogins.length === 0 ? (
              <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center">
                <p className="text-sm font-medium text-slate-800">
                  Aún no hay registros de ingreso anteriores.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Cada vez que inicies sesión aparecerá aquí la fecha y hora exacta.
                </p>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th scope="col" className="py-3 pr-4">
                        Fecha
                      </th>
                      <th scope="col" className="py-3 pr-4">
                        Hora
                      </th>
                      <th scope="col" className="py-3">
                        Navegador y dispositivo
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentLogins.map((entry, idx) => (
                      <tr key={entry.id} className="h-11 hover:bg-slate-50">
                        <td className="py-2.5 pr-4 font-medium text-slate-900 tabular-nums whitespace-nowrap">
                          {formatShortDate(entry.loggedInAt)}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {formatTime(entry.loggedInAt)}
                        </td>
                        <td className="py-2.5 text-slate-600">
                          {entry.deviceSummary}
                          {idx === 0 ? ' · Sesión actual' : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {showResumen && (
          <section className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-600">
              Para proteger tu información en equipos compartidos, recuerda cerrar tu sesión al
              terminar.
            </p>
            <button
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {isLoggingOut ? 'Cerrando sesión...' : 'Cerrar sesión ahora'}
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
