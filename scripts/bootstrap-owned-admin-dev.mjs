import { readFileSync } from 'node:fs';
import nextEnv from '@next/env';
import pg from 'pg';
import { PostgresDialect } from 'kysely';
import { createOwnedAdminAuth } from '../lib/admin-owned-auth-factory.ts';

// An explicit local operator action. This creates an identity only, never network membership.
if (process.argv[2] !== '--create-identity' || process.env.VERCEL || process.env.NODE_ENV === 'production') {
  throw new Error('Development-only identity bootstrap; pass --create-identity from a local shell.');
}
const config = Object.fromEntries(readFileSync('.env.admin-auth-provision.local', 'utf8')
  .split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => {
    const equal = line.indexOf('=');
    if (equal < 1) throw new Error('Invalid provisioning configuration.');
    return [line.slice(0, equal), line.slice(equal + 1)];
  }));
nextEnv.loadEnvConfig(process.cwd(), true);
let url;
try { url = new URL(config.ADMIN_AUTH_DATABASE_URL); } catch { throw new Error('The restricted development URL is missing or invalid.'); }
const host = url.hostname.replace(/-pooler(?=\.)/, '');
const DEVELOPMENT_HOST = 'ep-lingering-sound-bdh7qpb9.c-8.us-east-2.aws.neon.tech';
if (config.ADMIN_AUTH_TARGET !== 'pondroot-rn5-dev'
  || config.ADMIN_AUTH_EXPECTED_HOST !== DEVELOPMENT_HOST || host !== DEVELOPMENT_HOST
  || url.pathname !== '/neondb' || url.username !== 'pondroot_admin_auth_runtime'
  || process.env.ADMIN_AUTH_DATABASE_URL !== config.ADMIN_AUTH_DATABASE_URL
  || !process.env.ADMIN_AUTH_SECRET || process.env.ADMIN_AUTH_SECRET.length < 32
  || !process.env.ADMIN_BOOTSTRAP_EMAIL || !process.env.ADMIN_BOOTSTRAP_PASSWORD
  || process.env.ADMIN_BOOTSTRAP_PASSWORD.length < 12) {
  throw new Error('Development target, runtime URL, secret, or bootstrap inputs are missing or mismatched.');
}

const pool = new pg.Pool({ connectionString: url.toString(), max: 1, connectionTimeoutMillis: 5000 });
try {
  const connection = await pool.query('select current_database() as db, current_user as role');
  if (connection.rows[0]?.db !== 'neondb' || connection.rows[0]?.role !== 'pondroot_admin_auth_runtime') {
    throw new Error('Connected database role mismatch.');
  }
  const auth = createOwnedAdminAuth({
    database: { dialect: new PostgresDialect({ pool }), type: 'postgres', schemaName: 'pondroot_admin_auth' },
    secret: process.env.ADMIN_AUTH_SECRET,
    baseURL: process.env.ADMIN_AUTH_URL || 'http://localhost:3000',
    production: true,
    allowBootstrapSignup: true,
  });
  const result = await auth.api.signUpEmail({ body: {
    email: process.env.ADMIN_BOOTSTRAP_EMAIL,
    password: process.env.ADMIN_BOOTSTRAP_PASSWORD,
    name: 'Pondroot administrator',
  } });
  if (!result?.user?.id) throw new Error('Identity creation did not return an account.');
  console.log(`Development identity created: owned:${result.user.id}`);
  console.log('No administrator membership was granted. Record this exact subject for a separate, reviewed development grant.');
} finally {
  await pool.end();
}
