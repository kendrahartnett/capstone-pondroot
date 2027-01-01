import 'server-only';
import { auth } from '@clerk/nextjs/server';
import { headers } from 'next/headers';
import { Pool } from 'pg';
import { adminAuthConfigured, adminAuthProvider } from '../../lib/rn5-release';
import { ownedAdminAuth } from '../../lib/admin-owned-auth';

export type AdminAccess = 'configuration' | 'sign-in' | 'mfa' | 'not-authorized' | 'ready';

function hasSecondFactor(claims: unknown) {
  if (!claims || typeof claims !== 'object') return false;
  const age = (claims as { fva?: unknown }).fva;
  return Array.isArray(age) && typeof age[1] === 'number' && age[1] >= 0;
}

async function identity(): Promise<{ subject: string | null; status: 'sign-in' | 'mfa' | 'ready' }> {
  if (adminAuthProvider(process.env) === 'owned') {
    const session = await ownedAdminAuth.api.getSession({ headers: await headers() });
    if (!session?.user?.id) return { subject: null, status: 'sign-in' };
    if (session.user.twoFactorEnabled !== true) return { subject: null, status: 'mfa' };
    return { subject: `owned:${session.user.id}`, status: 'ready' };
  }
  const session = await auth();
  if (!session.isAuthenticated || session.sessionStatus !== 'active' || !session.userId) return { subject: null, status: 'sign-in' };
  if (!hasSecondFactor(session.sessionClaims)) return { subject: null, status: 'mfa' };
  return { subject: session.userId, status: 'ready' };
}

export async function adminSubject(): Promise<string | null> {
  if (!adminAuthConfigured(process.env)) return null;
  try { return (await identity()).subject; } catch { return null; }
}

export async function adminAccess(): Promise<AdminAccess> {
  if (!adminAuthConfigured(process.env)) return 'configuration';
  let current;
  try { current = await identity(); } catch { return 'configuration'; }
  if (current.status !== 'ready') return current.status;
  if (!process.env.NETWORK_DATABASE_URL) return 'configuration';
  const pool = new Pool({ connectionString: process.env.NETWORK_DATABASE_URL, max: 1, connectionTimeoutMillis: 3000 });
  try {
    const result = await pool.query<{ active: boolean }>('select pondroot_network.is_admin($1) as active', [current.subject]);
    return result.rows[0]?.active === true ? 'ready' : 'not-authorized';
  } catch {
    return 'configuration';
  } finally {
    await pool.end();
  }
}
