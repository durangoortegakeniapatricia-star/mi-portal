import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Building2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { AuthApiError, loginUser, registerUser } from '../services/authApi.ts';
import type { AuthSessionPayload, FieldValidationErrors } from '../types/auth.ts';
import type { AuthMode } from './TopBar.tsx';

interface AuthViewProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSuccess: (session: AuthSessionPayload) => void;
  noticeMessage: string | null;
  onDismissNotice: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function AuthView({
  mode,
  onModeChange,
  onSuccess,
  noticeMessage,
  onDismissNotice,
}: AuthViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldValidationErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageError, setImageError] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    onModeChange(nextMode);
    setFieldErrors({});
    setFormError(null);
    onDismissNotice();
  };

  const clearFieldError = (field: keyof FieldValidationErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (formError) {
      setFormError(null);
    }
  };

  const validateForm = (): boolean => {
    const errors: FieldValidationErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (mode === 'register') {
      if (!trimmedName) {
        errors.name = 'Ingresa tu nombre completo.';
      } else if (trimmedName.length < 2) {
        errors.name = 'El nombre debe tener al menos 2 caracteres.';
      } else if (trimmedName.length > 80) {
        errors.name = 'El nombre no puede superar los 80 caracteres.';
      }
    }

    if (!trimmedEmail) {
      errors.email = 'Ingresa tu correo electrónico.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Escribe un correo electrónico válido (ejemplo: ana@correo.com).';
    }

    if (!password) {
      errors.password =
        mode === 'register' ? 'Crea una contraseña para tu cuenta.' : 'Ingresa tu contraseña.';
    } else if (mode === 'register' && password.length < 6) {
      errors.password = 'La contraseña debe tener al menos 6 caracteres.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormError(
        mode === 'register'
          ? 'Revisa los campos señalados antes de registrarte.'
          : 'Completa correctamente tu correo y contraseña.',
      );
      return false;
    }
    return true;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onDismissNotice();
    setFormError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const payload =
        mode === 'register'
          ? await registerUser({
              name: name.trim(),
              email: email.trim().toLowerCase(),
              password,
            })
          : await loginUser({
              email: email.trim().toLowerCase(),
              password,
            });
      onSuccess(payload);
    } catch (error) {
      if (error instanceof AuthApiError) {
        setFormError(error.message);
        if (Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors(error.fieldErrors);
        }
      } else {
        setFormError('No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main id="inicio" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="hidden lg:block lg:col-span-6">
          <div className="relative h-full min-h-[580px] overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
            {!imageError ? (
              <img
                src="/src/assets/images/portal_architectural_welcome_1797183213609.jpg"
                alt="Espacio de trabajo luminoso y minimalista de Mi Portal"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 p-10 text-slate-200">
                <Building2 className="mb-4 h-12 w-12 text-blue-400" aria-hidden="true" />
                <p className="font-display text-xl font-semibold">Mi Portal</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-8 text-white">
              <p className="text-xs font-medium tracking-wide text-slate-300">
                Acceso privado · PostgreSQL y autenticación en servidor
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-white">
                Tu espacio personal, organizado y seguro.
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200">
                Regístrate en segundos o inicia sesión para consultar tu perfil, tu fecha de ingreso
                y el historial reciente de accesos a tu cuenta.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="flex w-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10">
            <div>
              <div className="mb-6">
                <p className="text-xs font-medium text-slate-500">
                  Mi Portal · Acceso de usuarios
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900 sm:text-3xl">
                  {mode === 'login' ? 'Inicia sesión en tu cuenta' : 'Crea tu cuenta personal'}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {mode === 'login'
                    ? 'Ingresa con tu correo electrónico y contraseña para acceder a tu panel privado.'
                    : 'Completa tus datos para registrarte y comenzar a usar Mi Portal.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Seleccionar acción de acceso"
                className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`min-h-[44px] rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    mode === 'login'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`min-h-[44px] rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Crear cuenta
                </button>
              </div>

              {noticeMessage && (
                <div
                  role="status"
                  className="mb-5 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
                >
                  <span className="font-medium">Listo:</span>
                  <span>{noticeMessage}</span>
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="register-name"
                      className="mb-1.5 block text-sm font-medium text-slate-800"
                    >
                      Nombre completo
                    </label>
                    <div className="relative">
                      <User
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="register-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        placeholder="Ej. Sofía Ramírez"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          clearFieldError('name');
                        }}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? 'error-name' : undefined}
                        className={`min-h-[44px] w-full rounded-lg border bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-blue-700 ${
                          fieldErrors.name ? 'border-red-500' : 'border-slate-300'
                        }`}
                      />
                    </div>
                    {fieldErrors.name && (
                      <p id="error-name" className="mt-1.5 text-xs font-medium text-red-700">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-sm font-medium text-slate-800"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="nombre@correo.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError('email');
                      }}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'error-email' : undefined}
                      className={`min-h-[44px] w-full rounded-lg border bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-blue-700 ${
                        fieldErrors.email ? 'border-red-500' : 'border-slate-300'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="error-email" className="mt-1.5 text-xs font-medium text-red-700">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-sm font-medium text-slate-800"
                  >
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      placeholder={
                        mode === 'register'
                          ? 'Mínimo 6 caracteres'
                          : 'Escribe tu contraseña'
                      }
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearFieldError('password');
                      }}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'error-password' : undefined}
                      className={`min-h-[44px] w-full rounded-lg border bg-white py-2.5 pl-10 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-blue-700 ${
                        fieldErrors.password ? 'border-red-500' : 'border-slate-300'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="error-password" className="mt-1.5 text-xs font-medium text-red-700">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <span>
                    {isSubmitting
                      ? mode === 'login'
                        ? 'Verificando acceso...'
                        : 'Creando cuenta...'
                      : mode === 'login'
                        ? 'Entrar a Mi Portal'
                        : 'Registrarme y entrar'}
                  </span>
                  {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              </form>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-600">
              {mode === 'login' ? (
                <p>
                  ¿Todavía no tienes cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Regístrate aquí
                  </button>
                </p>
              ) : (
                <p>
                  ¿Ya tienes una cuenta creada?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Inicia sesión
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="caracteristicas" className="mt-12 border-t border-slate-200 pt-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              01. Registro y validación clara
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Cada campo valida formato y requisitos de contraseña antes de enviarse y en el
              servidor, mostrando mensajes comprensibles si algún dato necesita corrección.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              02. Protección en el servidor
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Las contraseñas se protegen con cifrado criptográfico en el servidor y las sesiones se
              verifican mediante tokens firmados sin exponer credenciales en el navegador.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              03. Panel privado e historial
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Al iniciar sesión accedes a tu saludo personalizado, la fecha exacta de ingreso, tu
              tarjeta de información y los últimos accesos guardados en PostgreSQL.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
