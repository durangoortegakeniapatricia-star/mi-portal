import type { FieldValidationErrors } from '../../types/auth.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface ValidatedRegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface ValidatedLoginInput {
  email: string;
  password: string;
}

export type ValidationOutcome<T> =
  | { valid: true; data: T }
  | { valid: false; error: string; fieldErrors: FieldValidationErrors };

export function validateRegisterBody(body: unknown): ValidationOutcome<ValidatedRegisterInput> {
  if (!body || typeof body !== 'object') {
    return {
      valid: false,
      error: 'Los datos enviados no tienen el formato esperado.',
      fieldErrors: {},
    };
  }

  const record = body as Record<string, unknown>;
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const password = typeof record.password === 'string' ? record.password : '';
  const confirmPassword =
    typeof record.confirmPassword === 'string' && record.confirmPassword.length > 0
      ? record.confirmPassword
      : undefined;

  const fieldErrors: FieldValidationErrors = {};

  if (!name) {
    fieldErrors.name = 'Ingresa tu nombre completo.';
  } else if (name.length < 2) {
    fieldErrors.name = 'El nombre debe tener al menos 2 caracteres.';
  } else if (name.length > 80) {
    fieldErrors.name = 'El nombre no puede superar los 80 caracteres.';
  }

  if (!email) {
    fieldErrors.email = 'Ingresa tu correo electrónico.';
  } else if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = 'Escribe un correo electrónico válido (por ejemplo, nombre@dominio.com).';
  }

  if (!password) {
    fieldErrors.password = 'Crea una contraseña para tu cuenta.';
  } else if (password.length < 6) {
    fieldErrors.password = 'La contraseña debe tener al menos 6 caracteres.';
  } else if (password.length > 128) {
    fieldErrors.password = 'La contraseña no puede superar los 128 caracteres.';
  }

  if (confirmPassword !== undefined && password && confirmPassword !== password) {
    fieldErrors.confirmPassword = 'Las contraseñas no coinciden.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      valid: false,
      error: 'Revisa los campos marcados antes de crear tu cuenta.',
      fieldErrors,
    };
  }

  return {
    valid: true,
    data: { name, email, password },
  };
}

export function validateLoginBody(body: unknown): ValidationOutcome<ValidatedLoginInput> {
  if (!body || typeof body !== 'object') {
    return {
      valid: false,
      error: 'Los datos enviados no tienen el formato esperado.',
      fieldErrors: {},
    };
  }

  const record = body as Record<string, unknown>;
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const password = typeof record.password === 'string' ? record.password : '';

  const fieldErrors: FieldValidationErrors = {};

  if (!email) {
    fieldErrors.email = 'Ingresa tu correo electrónico.';
  } else if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = 'El formato del correo electrónico no es válido.';
  }

  if (!password) {
    fieldErrors.password = 'Ingresa tu contraseña.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      valid: false,
      error: 'Completa tu correo y contraseña para continuar.',
      fieldErrors,
    };
  }

  return {
    valid: true,
    data: { email, password },
  };
}
