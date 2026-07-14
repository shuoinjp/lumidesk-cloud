import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const DEVELOPMENT_SECRET = 'local-development-only-change-before-production';

export function jwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 32) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must contain at least 32 characters in production');
  }
  return DEVELOPMENT_SECRET;
}

export function signAccessToken(userId: number, email: string): string {
  return jwt.sign({ userId, email, tokenType: 'access' }, jwtSecret(), {
    algorithm: 'HS256',
    expiresIn: '30d',
    issuer: 'sureos-cloud',
    audience: 'sureos-capture',
  });
}

export function signOAuthState(): string {
  return jwt.sign(
    { tokenType: 'google-oauth-state', nonce: crypto.randomBytes(24).toString('base64url') },
    jwtSecret(),
    { algorithm: 'HS256', expiresIn: '10m', issuer: 'sureos-cloud', audience: 'google-oauth' },
  );
}

export function verifyOAuthState(state: string): void {
  const payload = jwt.verify(state, jwtSecret(), {
    algorithms: ['HS256'],
    issuer: 'sureos-cloud',
    audience: 'google-oauth',
  }) as jwt.JwtPayload;
  if (payload.tokenType !== 'google-oauth-state') throw new Error('invalid oauth state');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}
