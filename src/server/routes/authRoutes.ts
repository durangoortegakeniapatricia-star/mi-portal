import { Router } from 'express';
import {
  clearSessionCookie,
  readSessionCookie,
  setSessionCookie,
  verifyCsrfProtection,
} from '../auth/cookie.ts';
import { hashPassword, verifyPassword } from '../auth/password.ts';
import { createSessionToken, verifySessionToken } from '../auth/token.ts';
import { validateLoginBody, validateRegisterBody } from '../auth/validators.ts';
import {
  createUser,
  DuplicateEmailError,
  findUserByEmail,
  getLoginSummary,
  recordLogin,
  revokeToken,
  toPublicUser,
} from '../db/userRepository.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/requireAuth.ts';

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  if (!verifyCsrfProtection(req)) {
    res.status(403).json({ error: 'Solicitud rechazada por verificación de origen.' });
    return;
  }

  const validation = validateRegisterBody(req.body);
  if (!validation.valid) {
    res.status(400).json({
      error: validation.error,
      fieldErrors: validation.fieldErrors,
    });
    return;
  }

  try {
    const existing = await findUserByEmail(validation.data.email);
    if (existing) {
      res.status(409).json({
        error: 'Ya existe una cuenta registrada con este correo electrónico.',
        fieldErrors: {
          email: 'Este correo ya está en uso. Prueba iniciar sesión.',
        },
      });
      return;
    }

    const passwordHash = await hashPassword(validation.data.password);
    const createdUser = await createUser({
      name: validation.data.name,
      email: validation.data.email,
      passwordHash,
    });

    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
    const loginEntry = await recordLogin({
      usuarioId: createdUser.id,
      userAgent,
    });
    const summary = await getLoginSummary(createdUser.id);
    const token = createSessionToken(createdUser.id, loginEntry.fechaHora);

    setSessionCookie(req, res, token);

    res.status(201).json({
      user: toPublicUser(createdUser),
      loginAt: loginEntry.fechaHora,
      totalLogins: summary.totalLogins,
      recentLogins: summary.recentLogins,
    });
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      res.status(409).json({
        error: 'Ya existe una cuenta registrada con este correo electrónico.',
        fieldErrors: {
          email: 'Este correo ya está en uso. Prueba iniciar sesión.',
        },
      });
      return;
    }
    console.error('Error en /api/auth/register:', error);
    res.status(500).json({
      error: 'No pudimos completar tu registro en este momento. Inténtalo de nuevo.',
    });
  }
});

authRouter.post('/login', async (req, res) => {
  if (!verifyCsrfProtection(req)) {
    res.status(403).json({ error: 'Solicitud rechazada por verificación de origen.' });
    return;
  }

  const validation = validateLoginBody(req.body);
  if (!validation.valid) {
    res.status(400).json({
      error: validation.error,
      fieldErrors: validation.fieldErrors,
    });
    return;
  }

  try {
    const user = await findUserByEmail(validation.data.email);
    if (!user) {
      res.status(401).json({
        error: 'El correo electrónico o la contraseña son incorrectos.',
      });
      return;
    }

    const passwordMatches = await verifyPassword(validation.data.password, user.passwordHash);
    if (!passwordMatches) {
      res.status(401).json({
        error: 'El correo electrónico o la contraseña son incorrectos.',
      });
      return;
    }

    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '';
    const loginEntry = await recordLogin({
      usuarioId: user.id,
      userAgent,
    });
    const summary = await getLoginSummary(user.id);
    const token = createSessionToken(user.id, loginEntry.fechaHora);

    setSessionCookie(req, res, token);

    res.status(200).json({
      user: toPublicUser(user),
      loginAt: loginEntry.fechaHora,
      totalLogins: summary.totalLogins,
      recentLogins: summary.recentLogins,
    });
  } catch (error) {
    console.error('Error en /api/auth/login:', error);
    res.status(500).json({
      error: 'No pudimos verificar tus credenciales en este momento. Inténtalo de nuevo.',
    });
  }
});

authRouter.post('/logout', async (req, res) => {
  if (!verifyCsrfProtection(req)) {
    res.status(403).json({ error: 'Solicitud rechazada por verificación de origen.' });
    return;
  }

  try {
    const token = readSessionCookie(req);
    if (token) {
      const payload = verifySessionToken(token);
      if (payload) {
        await revokeToken(payload.jti, new Date(payload.exp * 1000).toISOString());
      }
    }
    clearSessionCookie(req, res);
    res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Error en /api/auth/logout:', error);
    clearSessionCookie(req, res);
    res.status(500).json({
      error: 'Ocurrió un problema al cerrar la sesión.',
    });
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const auth = req.auth!;
    const summary = await getLoginSummary(auth.user.id);
    res.status(200).json({
      user: auth.user,
      loginAt: auth.loginAt,
      totalLogins: summary.totalLogins,
      recentLogins: summary.recentLogins,
    });
  } catch (error) {
    console.error('Error en /api/auth/me:', error);
    res.status(500).json({
      error: 'No pudimos cargar los datos de tu cuenta.',
    });
  }
});
