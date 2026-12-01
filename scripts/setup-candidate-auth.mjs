import { randomBytes } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import nextEnv from '@next/env';
import { getMigrations } from 'better-auth/db/migration';

if (process.env.NODE_ENV === 'production') throw new Error('Local setup only.');
const file = '.env.local';
const current = readFileSync(file, 'utf8');
const additions = [];
if (!/^BETTER_AUTH_SECRET=.+/m.test(current)) additions.push(`BETTER_AUTH_SECRET=${randomBytes(32).toString('base64url')}`);
if (!/^CANDIDATE_AUTH_ENABLED=/m.test(current)) additions.push('CANDIDATE_AUTH_ENABLED=true');
if (!/^BETTER_AUTH_URL=/m.test(current)) additions.push('BETTER_AUTH_URL=http://localhost:3000');
if (additions.length) appendFileSync(file, `\n# Local candidate account preview\n${additions.join('\n')}\n`);
nextEnv.loadEnvConfig(process.cwd(), true);
const { candidateAuth } = await import('../lib/candidate-auth.ts');
const { runMigrations } = await getMigrations(candidateAuth.options);
await runMigrations();
console.log('Local candidate account database is ready. No credentials were printed.');
