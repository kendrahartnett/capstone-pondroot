import { betterAuth } from 'better-auth';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PostgresDialect } from 'kysely';
import { candidatePool } from './candidate-db';

// Candidate identity never uses Clerk's administrator instance or RN5 storage.
export function candidateAuthConfigured(env: NodeJS.ProcessEnv) {
  const base = env.CANDIDATE_AUTH_ENABLED === 'true' && Boolean(env.BETTER_AUTH_SECRET && env.BETTER_AUTH_SECRET.length >= 32 && env.BETTER_AUTH_URL);
  return base && (env.NODE_ENV !== 'production' || Boolean(env.CANDIDATE_DATABASE_URL && (env.CANDIDATE_RESEND_API_KEY || env.RESEND_API_KEY) && (env.CANDIDATE_FROM_EMAIL || env.CONTACT_FROM_EMAIL) && env.BETTER_AUTH_URL?.startsWith('https://')));
}
export function candidateSessionAccepted(emailVerified: boolean, env: NodeJS.ProcessEnv) {
  return env.NODE_ENV !== 'production' || emailVerified;
}

const configured = candidateAuthConfigured(process.env);
const production = process.env.NODE_ENV === 'production';
const directory = join(process.cwd(), 'local-data');
if (configured && !production) mkdirSync(directory, { recursive: true });
const database = configured && process.env.CANDIDATE_DATABASE_URL
  ? { dialect: new PostgresDialect({pool: candidatePool()}), type: 'postgres' as const, schemaName: 'pondroot_candidate' }
  : new DatabaseSync(configured ? join(directory, 'candidate-auth.sqlite') : ':memory:');

async function sendCandidateEmail(to: string, subject: string, url: string) {
  if (!configured || !production) return;
  const target = new URL(url);
  if (target.origin !== new URL(process.env.BETTER_AUTH_URL!).origin) throw new Error('Invalid candidate email destination');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.CANDIDATE_RESEND_API_KEY || process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.CANDIDATE_FROM_EMAIL || process.env.CONTACT_FROM_EMAIL, to: [to], subject, text: `Open this Pondroot link to continue / Abre este enlace de Pondroot para continuar:\n${url}\n\nIf you did not request this, ignore this message. / Si no solicitaste esto, ignora este mensaje.` }),
    signal: AbortSignal.timeout(10000), cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Candidate email delivery failed: ${response.status}`);
}

export const candidateAuth = betterAuth({
  database,
  secret: process.env.BETTER_AUTH_SECRET || 'disabled-candidate-auth-local-only-placeholder',
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  basePath: '/api/candidate-auth',
  trustedOrigins: [process.env.BETTER_AUTH_URL || 'http://localhost:3000'],
  emailVerification: {
    sendOnSignUp: production,
    sendOnSignIn: production,
    autoSignInAfterVerification: production,
    sendVerificationEmail: async ({ user, url }) => sendCandidateEmail(user.email, 'Pondroot: verify your email / Verifica tu correo', url),
  },
  emailAndPassword: {
    enabled: true, minPasswordLength: 12, maxPasswordLength: 128,
    requireEmailVerification: production,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => sendCandidateEmail(user.email, 'Pondroot: reset your password / Restablece tu contraseña', url),
  },
  user: {
    changeEmail: { enabled: production },
    deleteUser: { enabled: true },
  },
  rateLimit: { enabled: true, window: 60, max: 20, storage: production ? 'database' : 'memory' },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
});
