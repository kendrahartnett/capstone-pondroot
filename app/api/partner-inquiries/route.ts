import 'server-only';
import { neon } from '@neondatabase/serverless';
import { z } from 'zod';
import { inquiryIntakeConfigured } from '../../../lib/rn5-release';
import { clientHash, verifyTurnstile } from '../../../lib/inquiry-abuse';

export const runtime = 'nodejs';
const requestSchema = z.strictObject({
  organizationName: z.string().trim().min(2).max(160),
  contactName: z.string().trim().min(2).max(120),
  workEmail: z.email().max(254),
  website: z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(300)]),
  contactRole: z.string().trim().min(2).max(120),
  partnershipInterest: z.string().trim().min(5).max(500),
  message: z.string().trim().min(10).max(1500),
  website_confirm: z.string().max(200).optional(),
  turnstileToken: z.string().max(2048).optional(),
});
const reply = (status: number, body: object) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  const intakeUrl = process.env.NETWORK_INTAKE_DATABASE_URL;
  if (!inquiryIntakeConfigured(process.env, 'PARTNER') || !intakeUrl)
    return reply(503, { error: 'Inquiries are not open yet.' });
  const origin = request.headers.get('origin');
  const expected = new URL(request.url).origin;
  if (origin !== expected) return reply(403, { error: 'Request not allowed.' });
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return reply(415, { error: 'Use JSON.' });
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400, { error: 'Missing inquiry.' });
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 4096) {
        await reader.cancel();
        return reply(413, { error: 'Request too large.' });
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    const parsed = requestSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    if (!parsed.success) return reply(400, { error: 'Check the form fields.' });
    const data = parsed.data;
    if (data.website_confirm) return reply(202, { received: true });
    if (!(await verifyTurnstile(data.turnstileToken ?? '')))
      return reply(400, { error: 'Please verify and try again.' });
    const sql = neon(intakeUrl);
    const hash = clientHash(request);
    if (hash) {
      const limit =
        await sql`SELECT pondroot_network.throttle_inquiry(${hash},'partner') AS allowed`;
      if (limit[0]?.allowed !== true)
        return reply(429, { error: 'Too many messages. Please try again in about an hour.' });
    }
    await sql`SELECT pondroot_network.submit_partnership_inquiry(${data.organizationName},${data.contactName},${data.workEmail},${data.website || null},${data.contactRole},${data.partnershipInterest},${data.message})`;
    return reply(202, { received: true });
  } catch {
    return reply(503, { error: 'Inquiry is temporarily unavailable.' });
  }
}
