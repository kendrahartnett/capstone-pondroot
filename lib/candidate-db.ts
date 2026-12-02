import { Pool } from 'pg';

let pool: Pool | undefined;
export function candidatePool() {
  if (!process.env.CANDIDATE_DATABASE_URL) throw new Error('Candidate database unavailable');
  return pool ??= new Pool({
    connectionString: process.env.CANDIDATE_DATABASE_URL,
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 5000,
  });
}
