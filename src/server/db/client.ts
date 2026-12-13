import { neon } from '@neondatabase/serverless';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface StoredUserRecord {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface StoredLoginRecord {
  id: number;
  usuarioId: number;
  fechaHora: string;
  userAgent: string;
}

export interface StoredRevokedToken {
  jti: string;
  expiresAt: string;
}

export interface LocalPortalStore {
  nextUserId: number;
  nextLoginId: number;
  usuarios: StoredUserRecord[];
  iniciosSesion: StoredLoginRecord[];
  revokedTokens: StoredRevokedToken[];
}

export type NeonSqlClient = ReturnType<typeof neon>;

let cachedSqlClient: NeonSqlClient | null = null;
let schemaInitPromise: Promise<void> | null = null;
let localWriteQueue: Promise<void> = Promise.resolve();

const LOCAL_STORE_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), 'mi-portal-store.json')
  : path.resolve(process.cwd(), 'data', 'portal-store.json');

function readDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;
  return raw.replace(/^['"]|['"]$/g, '').trim() || undefined;
}

export function isPostgresConfigured(): boolean {
  const url = readDatabaseUrl();
  return Boolean(url && (url.startsWith('postgres://') || url.startsWith('postgresql://')));
}

export function getNeonSql(): NeonSqlClient {
  const url = readDatabaseUrl();
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }
  if (!cachedSqlClient) {
    cachedSqlClient = neon(url);
  }
  return cachedSqlClient;
}

export async function ensurePostgresSchema(): Promise<void> {
  if (!isPostgresConfigured()) {
    return;
  }
  if (!schemaInitPromise) {
    const sql = getNeonSql();
    schemaInitPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS usuarios (
          id SERIAL PRIMARY KEY,
          nombre VARCHAR(120) NOT NULL,
          correo VARCHAR(255) NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS inicios_sesion (
          id SERIAL PRIMARY KEY,
          usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
          fecha_hora TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          user_agent VARCHAR(255) NOT NULL DEFAULT ''
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS revoked_tokens (
          jti VARCHAR(128) PRIMARY KEY,
          expires_at TIMESTAMPTZ NOT NULL
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_usuarios_correo ON usuarios (correo)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_inicios_sesion_usuario_fecha ON inicios_sesion (usuario_id, fecha_hora DESC)`;
    })().catch((err) => {
      schemaInitPromise = null;
      throw err;
    });
  }
  await schemaInitPromise;
}

function createEmptyStore(): LocalPortalStore {
  return {
    nextUserId: 1,
    nextLoginId: 1,
    usuarios: [],
    iniciosSesion: [],
    revokedTokens: [],
  };
}

export async function readLocalStore(): Promise<LocalPortalStore> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalPortalStore>;
    return {
      nextUserId: typeof parsed.nextUserId === 'number' ? parsed.nextUserId : 1,
      nextLoginId: typeof parsed.nextLoginId === 'number' ? parsed.nextLoginId : 1,
      usuarios: Array.isArray(parsed.usuarios) ? parsed.usuarios : [],
      iniciosSesion: Array.isArray(parsed.iniciosSesion) ? parsed.iniciosSesion : [],
      revokedTokens: Array.isArray(parsed.revokedTokens) ? parsed.revokedTokens : [],
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return createEmptyStore();
    }
    throw error;
  }
}

export async function mutateLocalStore<T>(
  mutator: (store: LocalPortalStore) => Promise<T> | T,
): Promise<T> {
  let result!: T;
  const run = localWriteQueue.then(async () => {
    const store = await readLocalStore();
    result = await mutator(store);
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    const tempPath = `${LOCAL_STORE_PATH}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(store, null, 2), 'utf8');
    await fs.rename(tempPath, LOCAL_STORE_PATH);
  });
  localWriteQueue = run.catch(() => undefined);
  await run;
  return result;
}
