import 'server-only';
import { auth } from '@clerk/nextjs/server';
import { Pool } from 'pg';

export type AdminAccess = 'configuration' | 'sign-in' | 'mfa' | 'not-authorized' | 'ready';

function hasSecondFactor(claims: unknown) {
  if (!claims || typeof claims !== 'object') return false;
  const age = (claims as { fva?: unknown }).fva;
  return Array.isArray(age) && typeof age[1] === 'number' && age[1] >= 0;
}

export async function adminAccess(): Promise<AdminAccess> {
  if (process.env.NODE_ENV === 'production') return 'configuration';
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test_') || !process.env.CLERK_SECRET_KEY?.startsWith('sk_test_')) return 'configuration';
  const session = await auth();
  if (!session.isAuthenticated || session.sessionStatus !== 'active' || !session.userId) return 'sign-in';
  if (!hasSecondFactor(session.sessionClaims)) return 'mfa';
  if (!process.env.NETWORK_DATABASE_URL) return 'configuration';
  const pool = new Pool({ connectionString: process.env.NETWORK_DATABASE_URL, max: 1, connectionTimeoutMillis: 3000 });
  try {
    const result = await pool.query<{ active: boolean }>('select pondroot_network.is_admin($1) as active', [session.userId]);
    return result.rows[0]?.active === true ? 'ready' : 'not-authorized';
  } catch {
    return 'configuration';
  } finally {
    await pool.end();
  }
}
