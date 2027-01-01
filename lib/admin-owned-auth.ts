import 'server-only';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';
import { PostgresDialect } from 'kysely';
import { adminAuthConfigured, adminAuthProvider } from './rn5-release.ts';
import { createOwnedAdminAuth } from './admin-owned-auth-factory.ts';

const enabled = adminAuthProvider(process.env) === 'owned' && adminAuthConfigured(process.env);
const production = process.env.NODE_ENV === 'production';
const localDirectory = join(process.cwd(), 'local-data');
if (enabled && !production && !process.env.ADMIN_AUTH_DATABASE_URL) mkdirSync(localDirectory, { recursive: true });

const database = enabled && process.env.ADMIN_AUTH_DATABASE_URL
  ? { dialect: new PostgresDialect({ pool: new Pool({ connectionString: process.env.ADMIN_AUTH_DATABASE_URL, max: 3, connectionTimeoutMillis: 3000 }) }), type: 'postgres' as const, schemaName: 'pondroot_admin_auth' }
  : new DatabaseSync(enabled && !production ? join(localDirectory, 'admin-auth.sqlite') : ':memory:');

export const ownedAdminAuth = createOwnedAdminAuth({
  database,
  secret: process.env.ADMIN_AUTH_SECRET || 'disabled-admin-auth-local-only-placeholder',
  baseURL: process.env.ADMIN_AUTH_URL || 'http://localhost:3000',
  production,
});
