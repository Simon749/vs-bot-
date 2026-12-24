import { randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Generate a cryptographically random session token.
 * Returns a 32-byte hex string (64 characters).
 */
export function generateSessionToken(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Constant-time token comparison to prevent timing attacks.
 * Returns true only if both tokens are identical and non-empty.
 */
export function validateToken(received: unknown, expected: string): boolean {
  if (typeof received !== 'string' || received.length === 0) return false;
  if (received.length !== expected.length) return false;
  const a = Buffer.from(received, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return timingSafeEqual(a, b);
}