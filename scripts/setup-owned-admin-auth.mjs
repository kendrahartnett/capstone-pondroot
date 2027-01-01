import { randomBytes } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import nextEnv from '@next/env';
import { getMigrations } from 'better-auth/db/migration';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.NODE_ENV === 'production' || process.env.VERCEL) throw new Error('Local setup only.');
const file = '.env.local';
const current = readFileSync(file, 'utf8');
const additions = [];
if (!/^PONDROOT_ADMIN_AUTH_PROVIDER=/m.test(current)) additions.push('PONDROOT_ADMIN_AUTH_PROVIDER=owned');
if (!/^ADMIN_AUTH_URL=/m.test(current)) additions.push('ADMIN_AUTH_URL=http://localhost:3000');
if (!/^ADMIN_AUTH_SECRET=.+/m.test(current)) additions.push(`ADMIN_AUTH_SECRET=${randomBytes(32).toString('base64url')}`);
if (additions.length) appendFileSync(file, `\n# Local Pondroot administrator login\n${additions.join('\n')}\n`);

nextEnv.loadEnvConfig(process.cwd(), true);
if (process.env.ADMIN_AUTH_DATABASE_URL) throw new Error('This local setup only prepares an isolated SQLite database. Remove ADMIN_AUTH_DATABASE_URL before running it.');
const { createOwnedAdminAuth } = await import('../lib/admin-owned-auth-factory.ts');
const directory = join(process.cwd(), 'local-data');
mkdirSync(directory, { recursive: true });
const database = new DatabaseSync(join(directory, 'admin-auth.sqlite'));
const options = { database, secret: process.env.ADMIN_AUTH_SECRET, baseURL: process.env.ADMIN_AUTH_URL, production: false };
const ownedAdminAuth = createOwnedAdminAuth(options);
const { runMigrations } = await getMigrations(ownedAdminAuth.options);
await runMigrations();

const email = process.env.ADMIN_BOOTSTRAP_EMAIL;
const password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
if (email || password) {
  if (!email || !password || password.length < 12) throw new Error('Set both ADMIN_BOOTSTRAP_EMAIL and a 12+ character ADMIN_BOOTSTRAP_PASSWORD in ignored .env.local.');
  const bootstrap = createOwnedAdminAuth({ ...options, allowBootstrapSignup: true });
  const result = await bootstrap.api.signUpEmail({ body: { email, password, name: 'Pondroot administrator' } });
  if (!result?.user?.id) throw new Error('Administrator bootstrap did not return an identity.');
  console.log(`Local administrator identity created: owned:${result.user.id}`);
  console.log('Grant this exact subject in the isolated RN5 development admin_member table using a migration-owner connection. No email-based grant is permitted.');
} else {
  console.log('Local administrator auth tables are ready. Add ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD to ignored .env.local, then run setup again to create an identity.');
}
console.log('No credentials were printed. Production configuration was not changed.');
