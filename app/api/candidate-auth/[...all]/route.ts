import { toNextJsHandler } from 'better-auth/next-js';
import { candidateAuth, candidateAuthConfigured } from '../../../../lib/candidate-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const handler = toNextJsHandler(candidateAuth);
const unavailable = () => Response.json({ error: 'Candidate accounts are unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
export const GET = candidateAuthConfigured(process.env) ? handler.GET : unavailable;
export const POST = candidateAuthConfigured(process.env) ? handler.POST : unavailable;
