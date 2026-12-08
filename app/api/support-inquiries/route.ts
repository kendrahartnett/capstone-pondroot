import { readBodyWithLimit } from '../../../lib/http-body';
import 'server-only';
import { neon } from '@neondatabase/serverless';
import { z } from 'zod';
import { inquiryIntakeConfigured } from '../../../lib/rn5-release';
import { clientHash, verifyTurnstile } from '../../../lib/inquiry-abuse';
export const runtime = 'nodejs';
const schema = z
  .strictObject({
    name: z.string().trim().max(120),
    email: z.union([z.literal(''), z.email().max(254)]),
    responseRequested: z.boolean(),
    category: z.enum([
      'resume_documents',
      'application',
      'interview',
      'resources',
      'accessibility',
      'other',
    ]),
    message: z.string().trim().min(10).max(1500),
    preferredContactMethod: z.string().trim().max(80),
    website_confirm: z.unknown().optional(),
    turnstileToken: z.string().max(2048).optional(),
  })
  .refine((data) => (data.responseRequested ? Boolean(data.email) : data.email === ''), {
    message: 'Email must match reply choice',
  });
const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export async function POST(request: Request) {
  const intakeUrl = process.env.NETWORK_INTAKE_DATABASE_URL;
  if (!inquiryIntakeConfigured(process.env, 'SUPPORT') || !intakeUrl)
    return reply(503, { error: 'Support inquiries are not open yet.' });
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return reply(403, { error: 'Request not allowed.' });
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return reply(415, { error: 'Use JSON.' });
  try {
    const body = await readBodyWithLimit(request, 16384);
    if (!body.ok) return reply(413, { error: 'Request too large.' });
    const raw = new TextDecoder().decode(body.bytes);
    if (raw.length > 4096) return reply(413, { error: 'Request too large.' });
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return reply(400, { error: 'Check the form fields.' });
    const data = parsed.data;
    if (data.website_confirm) return reply(202, { received: true });
    if (!(await verifyTurnstile(data.turnstileToken ?? '')))
      return reply(400, { error: 'Please verify and try again.' });
    const sql = neon(intakeUrl);
    const hash = clientHash(request);
    if (hash) {
      const limit =
        await sql`SELECT pondroot_network.throttle_inquiry(${hash},'support') AS allowed`;
      if (limit[0]?.allowed !== true)
        return reply(429, { error: 'Too many messages. Please try again in about an hour.' });
    }
    await sql`SELECT pondroot_network.submit_candidate_support(${data.name},${data.email},${data.responseRequested},${data.category},${data.message},${data.preferredContactMethod})`;
    return reply(202, { received: true });
  } catch {
    return reply(503, { error: 'Support inquiry is temporarily unavailable.' });
  }
}
