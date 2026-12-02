import { readFileSync } from 'node:fs';
import pg from 'pg';
import { betterAuth } from 'better-auth';
import { getMigrations } from 'better-auth/db/migration';
import { PostgresDialect } from 'kysely';

// Operator-only, one-time setup for the dedicated candidate Neon project.
// Credentials live in an ignored local file and are never printed.
if (process.argv[2] !== '--apply') throw new Error('Pass --apply after reviewing the target database.');
const env = Object.fromEntries(readFileSync('.env.candidate-provision.local', 'utf8').split(/\r?\n/).filter(Boolean).map(line => {
  const equals = line.indexOf('=');
  return [line.slice(0, equals), line.slice(equals + 1)];
}));
const admin = new URL(env.CANDIDATE_DATABASE_ADMIN_URL);
const runtime = new URL(env.CANDIDATE_DATABASE_URL);
if (admin.hostname !== runtime.hostname || admin.pathname !== runtime.pathname || runtime.username !== 'pondroot_candidate_runtime' || admin.pathname !== '/pondroot') throw new Error('Candidate database target mismatch.');

const pool = new pg.Pool({connectionString: admin.toString(), max: 1});
try {
  await pool.query('CREATE SCHEMA IF NOT EXISTS pondroot_candidate');
  const auth = betterAuth({
    database: {dialect: new PostgresDialect({pool}), type: 'postgres', schemaName: 'pondroot_candidate'},
    secret: 'candidate-provisioning-only-secret-00000000',
    baseURL: 'https://capstone-pondroot.vercel.app',
    emailAndPassword: {enabled: true, requireEmailVerification: true},
    user: {changeEmail: {enabled: true}, deleteUser: {enabled: true}},
    rateLimit: {enabled: true, window: 60, max: 20, storage: 'database'},
  });
  const {runMigrations} = await getMigrations(auth.options);
  await runMigrations();
  await pool.query(readFileSync('db/candidate-data.sql', 'utf8'));
  await pool.query('REVOKE ALL ON ALL TABLES IN SCHEMA pondroot_candidate FROM PUBLIC');
  await pool.query('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pondroot_candidate TO pondroot_candidate_runtime');
  const check = new pg.Pool({connectionString: runtime.toString(), max: 1});
  try {
    const result = await check.query('SELECT current_user AS role, (SELECT count(*) FROM pondroot_candidate."user") AS users');
    if (result.rows[0].role !== 'pondroot_candidate_runtime') throw new Error('Runtime role verification failed.');
    console.log('Candidate schema, Better Auth tables, saved-work tables and restricted runtime access verified.');
  } finally { await check.end(); }
} finally { await pool.end(); }
