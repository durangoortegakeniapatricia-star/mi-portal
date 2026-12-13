import type { NextFunction, Request, Response } from 'express';
import { readSessionCookie } from '../auth/cookie.ts';
import { verifySessionToken } from '../auth/token.ts';
import { findUserById, isTokenRevoked, toPublicUser } from '../db/userRepository.ts';
import type { PublicUser } from '../../types/auth.ts';

export interface AuthenticatedRequest extends Request {
  auth?: {
    user: PublicUser;
    loginAt: string;
    jti: string;
    expiresAtIso: string;
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = readSessionCookie(req);
  if (!token) {
    res.status(401).json({ error: 'Tu sesión no está activa. Inicia sesión para continuar.' });
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.' });
    return;
  }

  try {
    const revoked = await isTokenRevoked(payload.jti);
    if (revoked) {
      res.status(401).json({ error: 'Esta sesión ya fue cerrada. Inicia sesión nuevamente.' });
      return;
    }

    const user = await findUserById(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'No encontramos una cuenta asociada a esta sesión.' });
      return;
    }

    req.auth = {
      user: toPublicUser(user),
      loginAt: payload.loginAt,
      jti: payload.jti,
      expiresAtIso: new Date(payload.exp * 1000).toISOString(),
    };
    next();
  } catch (error) {
    console.error('Error en middleware de autenticación:', error);
    res.status(500).json({ error: 'No fue posible validar tu sesión en este momento.' });
  }
}
