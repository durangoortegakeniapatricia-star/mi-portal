import type {
  ApiErrorPayload,
  AuthSessionPayload,
  FieldValidationErrors,
  ProfilePayload,
} from '../types/auth.ts';

export class AuthApiError extends Error {
  readonly status: number;
  readonly fieldErrors: FieldValidationErrors;

  constructor(message: string, status: number, fieldErrors: FieldValidationErrors = {}) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new AuthApiError(
      'El servidor respondió en un formato inesperado. Intenta de nuevo.',
      response.status,
    );
  }

  const data = (await response.json()) as T & ApiErrorPayload;
  if (!response.ok) {
    throw new AuthApiError(
      data.error || 'Ocurrió un error al procesar la solicitud.',
      response.status,
      data.fieldErrors ?? {},
    );
  }
  return data;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword?: string;
}): Promise<AuthSessionPayload> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'MiPortal',
    },
    body: JSON.stringify(input),
  });
  return parseApiResponse<AuthSessionPayload>(response);
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthSessionPayload> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'MiPortal',
    },
    body: JSON.stringify(input),
  });
  return parseApiResponse<AuthSessionPayload>(response);
}

export async function fetchCurrentProfile(): Promise<ProfilePayload> {
  const response = await fetch('/api/auth/me', {
    method: 'GET',
    credentials: 'include',
    headers: {
      'X-Requested-With': 'MiPortal',
    },
  });
  return parseApiResponse<ProfilePayload>(response);
}

export async function logoutUser(): Promise<void> {
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-Requested-With': 'MiPortal',
    },
  });
  if (!response.ok) {
    await parseApiResponse<{ ok: boolean }>(response);
  }
}
