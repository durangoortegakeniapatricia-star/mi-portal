import {
  ensurePostgresSchema,
  getNeonSql,
  isPostgresConfigured,
  mutateLocalStore,
  readLocalStore,
  type StoredLoginRecord,
  type StoredUserRecord,
} from './client.ts';
import type { LoginRecordItem, PublicUser } from '../../types/auth.ts';

interface PgUserRow {
  id: number;
  nombre: string;
  correo: string;
  password_hash: string;
  creado_en: string | Date;
}

interface PgLoginRow {
  id: number;
  fecha_hora: string | Date;
  user_agent: string;
}

interface PgCountRow {
  total: string | number;
}

export class DuplicateEmailError extends Error {
  constructor() {
    super('El correo electrónico ya está registrado.');
    this.name = 'DuplicateEmailError';
  }
}

function toIsoString(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function toPublicUser(user: StoredUserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export function summarizeUserAgent(rawAgent: string): string {
  const ua = rawAgent.toLowerCase();
  if (!ua) {
    return 'Navegador web';
  }

  let browser = 'Navegador web';
  if (ua.includes('edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('opr/') || ua.includes('opera')) browser = 'Opera';
  else if (ua.includes('chrome/') && !ua.includes('edg/')) browser = 'Google Chrome';
  else if (ua.includes('firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('safari/') && !ua.includes('chrome/')) browser = 'Safari';

  let platform = 'Computador';
  if (ua.includes('iphone') || ua.includes('ipad')) platform = 'iOS';
  else if (ua.includes('android')) platform = 'Android';
  else if (ua.includes('mac os') || ua.includes('macintosh')) platform = 'macOS';
  else if (ua.includes('windows')) platform = 'Windows';
  else if (ua.includes('linux')) platform = 'Linux';

  return `${browser} · ${platform}`;
}

export async function findUserByEmail(email: string): Promise<StoredUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  try {
    if (isPostgresConfigured()) {
      await ensurePostgresSchema();
      const sql = getNeonSql();
      const rows = (await sql`
        SELECT id, nombre, correo, password_hash, creado_en
        FROM usuarios
        WHERE correo = ${normalized}
        LIMIT 1
      `) as PgUserRow[];
      const row = rows[0];
      if (!row) return null;
      return {
        id: Number(row.id),
        name: row.nombre,
        email: row.correo,
        passwordHash: row.password_hash,
        createdAt: toIsoString(row.creado_en),
      };
    }

    const store = await readLocalStore();
    return store.usuarios.find((u) => u.email === normalized) ?? null;
  } catch (error) {
    console.error('Error buscando usuario por correo:', error);
    throw new Error('No se pudo consultar la base de datos en este momento.', { cause: error });
  }
}

export async function findUserById(id: number): Promise<StoredUserRecord | null> {
  try {
    if (isPostgresConfigured()) {
      await ensurePostgresSchema();
      const sql = getNeonSql();
      const rows = (await sql`
        SELECT id, nombre, correo, password_hash, creado_en
        FROM usuarios
        WHERE id = ${id}
        LIMIT 1
      `) as PgUserRow[];
      const row = rows[0];
      if (!row) return null;
      return {
        id: Number(row.id),
        name: row.nombre,
        email: row.correo,
        passwordHash: row.password_hash,
        createdAt: toIsoString(row.creado_en),
      };
    }

    const store = await readLocalStore();
    return store.usuarios.find((u) => u.id === id) ?? null;
  } catch (error) {
    console.error('Error buscando usuario por id:', error);
    throw new Error('No se pudo consultar la base de datos en este momento.', { cause: error });
  }
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<StoredUserRecord> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const trimmedName = input.name.trim();

  try {
    if (isPostgresConfigured()) {
      await ensurePostgresSchema();
      const sql = getNeonSql();
      const rows = (await sql`
        INSERT INTO usuarios (nombre, correo, password_hash)
        VALUES (${trimmedName}, ${normalizedEmail}, ${input.passwordHash})
        RETURNING id, nombre, correo, password_hash, creado_en
      `) as PgUserRow[];
      const row = rows[0];
      return {
        id: Number(row.id),
        name: row.nombre,
        email: row.correo,
        passwordHash: row.password_hash,
        createdAt: toIsoString(row.creado_en),
      };
    }

    return await mutateLocalStore((store) => {
      if (store.usuarios.some((u) => u.email === normalizedEmail)) {
        throw new DuplicateEmailError();
      }
      const user: StoredUserRecord = {
        id: store.nextUserId++,
        name: trimmedName,
        email: normalizedEmail,
        passwordHash: input.passwordHash,
        createdAt: new Date().toISOString(),
      };
      store.usuarios.push(user);
      return user;
    });
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      throw error;
    }
    const pgCode = (error as { code?: string })?.code;
    if (pgCode === '23505') {
      throw new DuplicateEmailError();
    }
    console.error('Error creando usuario:', error);
    throw new Error('No se pudo completar el registro en la base de datos.', { cause: error });
  }
}

export async function recordLogin(input: {
  usuarioId: number;
  userAgent: string;
}): Promise<StoredLoginRecord> {
  const safeAgent = input.userAgent.slice(0, 240);
  try {
    if (isPostgresConfigured()) {
      await ensurePostgresSchema();
      const sql = getNeonSql();
      const rows = (await sql`
        INSERT INTO inicios_sesion (usuario_id, fecha_hora, user_agent)
        VALUES (${input.usuarioId}, NOW(), ${safeAgent})
        RETURNING id, fecha_hora, user_agent
      `) as PgLoginRow[];
      const row = rows[0];
      return {
        id: Number(row.id),
        usuarioId: input.usuarioId,
        fechaHora: toIsoString(row.fecha_hora),
        userAgent: row.user_agent,
      };
    }

    return await mutateLocalStore((store) => {
      const entry: StoredLoginRecord = {
        id: store.nextLoginId++,
        usuarioId: input.usuarioId,
        fechaHora: new Date().toISOString(),
        userAgent: safeAgent,
      };
      store.iniciosSesion.push(entry);
      return entry;
    });
  } catch (error) {
    console.error('Error registrando en inicios_sesion:', error);
    throw new Error('No se pudo registrar el inicio de sesión.', { cause: error });
  }
}

export async function getLoginSummary(
  usuarioId: number,
  limit = 6,
): Promise<{ totalLogins: number; recentLogins: LoginRecordItem[] }> {
  try {
    if (isPostgresConfigured()) {
      await ensurePostgresSchema();
      const sql = getNeonSql();
      const countRows = (await sql`
        SELECT COUNT(*)::int AS total
        FROM inicios_sesion
        WHERE usuario_id = ${usuarioId}
      `) as PgCountRow[];
      const recentRows = (await sql`
        SELECT id, fecha_hora, user_agent
        FROM inicios_sesion
        WHERE usuario_id = ${usuarioId}
        ORDER BY fecha_hora DESC
        LIMIT ${limit}
      `) as PgLoginRow[];

      return {
        totalLogins: Number(countRows[0]?.total ?? 0),
        recentLogins: recentRows.map((row) => ({
          id: Number(row.id),
          loggedInAt: toIsoString(row.fecha_hora),
          deviceSummary: summarizeUserAgent(row.user_agent),
        })),
      };
    }

    const store = await readLocalStore();
    const userLogins = store.iniciosSesion
      .filter((record) => record.usuarioId === usuarioId)
      .sort((a, b) => new Date(b.fechaHora).getTime() - new Date(a.fechaHora).getTime());

    return {
      totalLogins: userLogins.length,
      recentLogins: userLogins.slice(0, limit).map((record) => ({
        id: record.id,
        loggedInAt: record.fechaHora,
        deviceSummary: summarizeUserAgent(record.userAgent),
      })),
    };
  } catch (error) {
    console.error('Error consultando inicios_sesion:', error);
    throw new Error('No se pudo obtener el historial de ingresos.', { cause: error });
  }
}

export async function revokeToken(jti: string, expiresAtIso: string): Promise<void> {
  try {
    if (isPostgresConfigured()) {
      await ensurePostgresSchema();
      const sql = getNeonSql();
      await sql`
        INSERT INTO revoked_tokens (jti, expires_at)
        VALUES (${jti}, ${expiresAtIso})
        ON CONFLICT (jti) DO NOTHING
      `;
      await sql`DELETE FROM revoked_tokens WHERE expires_at < NOW()`;
      return;
    }

    await mutateLocalStore((store) => {
      const now = Date.now();
      store.revokedTokens = store.revokedTokens.filter(
        (item) => new Date(item.expiresAt).getTime() > now,
      );
      if (!store.revokedTokens.some((item) => item.jti === jti)) {
        store.revokedTokens.push({ jti, expiresAt: expiresAtIso });
      }
    });
  } catch (error) {
    console.error('Error revocando sesión:', error);
    throw new Error('No se pudo cerrar la sesión correctamente.', { cause: error });
  }
}

export async function isTokenRevoked(jti: string): Promise<boolean> {
  try {
    if (isPostgresConfigured()) {
      await ensurePostgresSchema();
      const sql = getNeonSql();
      const rows = (await sql`
        SELECT jti FROM revoked_tokens WHERE jti = ${jti} LIMIT 1
      `) as Array<{ jti: string }>;
      return rows.length > 0;
    }

    const store = await readLocalStore();
    return store.revokedTokens.some((item) => item.jti === jti);
  } catch (error) {
    console.error('Error verificando estado de sesión:', error);
    throw new Error('No se pudo validar la sesión.', { cause: error });
  }
}
