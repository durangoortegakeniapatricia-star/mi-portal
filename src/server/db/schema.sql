-- Esquema PostgreSQL compatible con Neon para Mi Portal

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inicios_sesion (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  fecha_hora TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_agent VARCHAR(255) NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti VARCHAR(128) PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_usuarios_correo ON usuarios (correo);
CREATE INDEX IF NOT EXISTS idx_inicios_sesion_usuario_fecha ON inicios_sesion (usuario_id, fecha_hora DESC);
