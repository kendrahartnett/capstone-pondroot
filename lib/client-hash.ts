import 'server-only';
import { createHmac } from 'node:crypto';

let warned = false;

export function clientHash(request: Request): string | null {
  const secret = process.env.AI_CLIENT_HASH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production' && !warned) {
      console.warn('[Pondroot] AI_CLIENT_HASH_SECRET is missing; per-client limits are disabled.');
      warned = true;
    }
    return null;
  }
  const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')?.trim()
    || 'unknown';
  return createHmac('sha256', secret).update(address).digest('hex');
}
