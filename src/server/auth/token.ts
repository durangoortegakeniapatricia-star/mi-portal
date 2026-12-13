import crypto from 'node:crypto';

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días

export interface SessionTokenPayload {
  sub: number;
  loginAt: string;
  jti: string;
  iat: number;
  exp: number;
}

function getSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : runtimeFallbackSecret;
}

function encodeBase64Url(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

function signSegment(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionToken(userId: number, loginAt: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    sub: userId,
    loginAt,
    jti: crypto.randomUUID(),
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encodedPayload = encodeBase64Url(JSON.stringify(payload));
  const signature = signSegment(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  const segments = token.split('.');
  if (segments.length !== 2) {
    return null;
  }
  const [encodedPayload, providedSignature] = segments;
  if (!encodedPayload || !providedSignature) {
    return null;
  }

  const expectedSignature = signSegment(encodedPayload);
  const providedBuf = Buffer.from(providedSignature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as Partial<SessionTokenPayload>;

    if (
      typeof parsed.sub !== 'number' ||
      typeof parsed.loginAt !== 'string' ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp <= now) {
      return null;
    }

    return parsed as SessionTokenPayload;
  } catch {
    return null;
  }
}
