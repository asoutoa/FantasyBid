import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
export const makeToken = () => randomBytes(32).toString('hex');
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export function sellerAllowed(token: string | null, expected: string): boolean {
  if (!token || !/^[0-9a-f]{64}$/.test(token) || !/^[0-9a-f]{64}$/.test(expected)) return false;
  return timingSafeEqual(Buffer.from(hashToken(token), 'hex'), Buffer.from(expected, 'hex'));
}
