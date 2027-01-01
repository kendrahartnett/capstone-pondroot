import { readFileSync } from 'node:fs';
import pg from 'pg';
import { getMigrations } from 'better-auth/db/migration';
import { PostgresDialect } from 'kysely';
import { createOwnedAdminAuth } from '../lib/admin-owned-auth-factory.ts';

// Operator-only development migration. Never import this from the web application.
const mode = process.argv[2];
if (!['--prepare-development', '--apply-development'].includes(mode) || process.env.VERCEL || process.env.NODE_ENV === 'production') {
  throw new Error('Development-only migration; pass --prepare-development or --apply-development from a local shell.');
}

const config = Object.fromEntries(readFileSync('.env.admin-auth-provision.local', 'utf8')
  .split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => {
    const equal = line.indexOf('=');
    if (equal < 1) throw new Error('Invalid provisioning configuration.');
    return [line.slice(0, equal), line.slice(equal + 1)];
  }));
function parsePrivateUrl(value) {
  try { return new URL(value); } catch { throw new Error('A provisioning URL is missing or invalid.'); }
}
const owner = parsePrivateUrl(config.ADMIN_AUTH_MIGRATION_URL);
const runtime = config.ADMIN_AUTH_DATABASE_URL ? parsePrivateUrl(config.ADMIN_AUTH_DATABASE_URL) : null;
const host = hostname => hostname.replace(/-pooler(?=\.)/, '');
// The read-write compute on the isolated pondroot-rn5-dev project, verified before this change.
const DEVELOPMENT_HOST = 'ep-lingering-sound-bdh7qpb9.c-8.us-east-2.aws.neon.tech';
if (config.ADMIN_AUTH_TARGET !== 'pondroot-rn5-dev'
  || config.ADMIN_AUTH_EXPECTED_HOST !== DEVELOPMENT_HOST
  || host(owner.hostname) !== config.ADMIN_AUTH_EXPECTED_HOST
  || owner.hostname.includes('-pooler')
  || owner.pathname !== '/neondb'
  || !['postgres:', 'postgresql:'].includes(owner.protocol)
  || (mode === '--apply-development' && (!runtime
    || host(runtime.hostname) !== config.ADMIN_AUTH_EXPECTED_HOST
    || owner.pathname !== runtime.pathname
    || runtime.username !== 'pondroot_admin_auth_runtime'
    || owner.username === runtime.username
    || !['postgres:', 'postgresql:'].includes(runtime.protocol)))) {
  throw new Error('Admin auth development database target or role mismatch. No migration was run.');
}

const migrationPool = new pg.Pool({ connectionString: owner.toString(), max: 1, connectionTimeoutMillis: 5000 });
const runtimePool = runtime && mode === '--apply-development'
  ? new pg.Pool({ connectionString: runtime.toString(), max: 1, connectionTimeoutMillis: 5000 }) : null;
try {
  const target = await migrationPool.query('select current_database() as db, current_user as role');
  if (target.rows[0]?.db !== 'neondb' || target.rows[0]?.role !== owner.username) throw new Error('Migration connection identity mismatch.');
  if (mode === '--prepare-development') {
    await migrationPool.query('create schema if not exists pondroot_admin_auth');
    await migrationPool.query('revoke all on schema pondroot_admin_auth from public');
    console.log('Isolated development admin auth schema prepared. Create a schema-scoped restricted runtime role next; no auth tables or identities were created.');
  } else {
  const role = await migrationPool.query(`select rolsuper, rolcreatedb, rolcreaterole,
    coalesce(pg_has_role(oid, to_regrole('neon_superuser'), 'MEMBER'), false) as neon_owner_member,
    coalesce(pg_has_role(oid, to_regrole($2), 'MEMBER'), false) as migration_owner_member
    from pg_roles where rolname = $1`, [runtime.username, owner.username]);
  if (role.rowCount !== 1 || Object.values(role.rows[0]).some(Boolean)) throw new Error('Runtime role is missing or has elevated membership.');

  await migrationPool.query('create schema if not exists pondroot_admin_auth');
  const auth = createOwnedAdminAuth({
    database: { dialect: new PostgresDialect({ pool: migrationPool }), type: 'postgres', schemaName: 'pondroot_admin_auth' },
    secret: 'development-migration-only-secret-00000000',
    baseURL: 'http://localhost:3000',
    production: true,
  });
  await (await getMigrations(auth.options)).runMigrations();
  await migrationPool.query('revoke all on schema pondroot_admin_auth from public');
  await migrationPool.query('revoke all on all tables in schema pondroot_admin_auth from public');
  await migrationPool.query('grant usage on schema pondroot_admin_auth to pondroot_admin_auth_runtime');
  await migrationPool.query('grant select, insert, update, delete on all tables in schema pondroot_admin_auth to pondroot_admin_auth_runtime');
  await migrationPool.query('grant usage, select on all sequences in schema pondroot_admin_auth to pondroot_admin_auth_runtime');

  const check = await runtimePool.query(`select current_user as role,
    has_schema_privilege(current_user, 'pondroot_admin_auth', 'USAGE') as auth_usage,
    has_schema_privilege(current_user, 'pondroot_admin_auth', 'CREATE') as auth_create,
    has_schema_privilege(current_user, 'public', 'CREATE') as public_create,
    has_schema_privilege(current_user, to_regnamespace('pondroot_network'), 'USAGE') as network_usage,
    has_schema_privilege(current_user, to_regnamespace('pondroot_candidate'), 'USAGE') as candidate_usage,
    has_schema_privilege(current_user, to_regnamespace('pondroot_ai'), 'USAGE') as ai_usage,
    has_schema_privilege(current_user, to_regnamespace('pondroot_impact'), 'USAGE') as impact_usage`);
  const access = check.rows[0];
  if (access?.role !== runtime.username || !access.auth_usage || access.auth_create || access.public_create
    || access.network_usage || access.candidate_usage || access.ai_usage || access.impact_usage) {
    throw new Error('Restricted runtime schema permission check failed.');
  }
  await runtimePool.query('select id from pondroot_admin_auth."user" limit 0');
  console.log('Isolated development admin auth migration and restricted runtime checks passed. No identities or memberships were created.');
  }
} finally {
  if (runtimePool) await runtimePool.end();
  await migrationPool.end();
}
