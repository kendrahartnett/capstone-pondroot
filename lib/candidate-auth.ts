import { betterAuth } from 'better-auth';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Candidate identity is isolated from the Clerk administrator and RN5 databases.
export function candidateAuthConfigured(env: NodeJS.ProcessEnv) {
  return env.NODE_ENV !== 'production' && env.CANDIDATE_AUTH_ENABLED === 'true'
    && Boolean(env.BETTER_AUTH_SECRET && env.BETTER_AUTH_SECRET.length >= 32);
}

const directory = join(process.cwd(), 'local-data');
if (candidateAuthConfigured(process.env)) mkdirSync(directory, { recursive: true });

export const candidateAuth = betterAuth({
  database: new DatabaseSync(candidateAuthConfigured(process.env) ? join(directory, 'candidate-auth.sqlite') : ':memory:'),
  secret: process.env.BETTER_AUTH_SECRET || 'disabled-candidate-auth-local-only-placeholder',
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  basePath: '/api/candidate-auth',
  emailAndPassword: { enabled: true, minPasswordLength: 12, maxPasswordLength: 128 },
  rateLimit: { enabled: true, window: 60, max: 20 },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
});
