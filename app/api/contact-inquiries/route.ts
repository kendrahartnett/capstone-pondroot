import { readBodyWithLimit } from '../../../lib/http-body';
import 'server-only';
import { neon } from '@neondatabase/serverless';
import { z } from 'zod';
import { inquiryIntakeConfigured } from '../../../lib/rn5-release';
import { contactNotificationConfigured } from '../../../lib/rn5-release';
import { clientHash, verifyTurnstile } from '../../../lib/inquiry-abuse';
export const runtime = 'nodejs';
const schema = z
  .strictObject({
    name: z.string().trim().max(120),
    email: z.union([z.literal(''), z.email().max(254)]),
    responseRequested: z.boolean(),
    category: z.enum(['general', 'feedback', 'technical', 'partnership', 'other']),
    message: z.string().trim().min(10).max(1500),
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
  if (
    !inquiryIntakeConfigured(process.env, 'CONTACT') ||
    !contactNotificationConfigured(process.env) ||
    !intakeUrl
  )
    return reply(503, { error: 'Contact inquiries are not open yet.' });
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return reply(403, { error: 'Request not allowed.' });
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return reply(415, { error: 'Use JSON.' });
  const body = await readBodyWithLimit(request, 16384);
  if (!body.ok) return reply(413, { error: 'Request too large.' });
  const raw = new TextDecoder().decode(body.bytes);
  if (raw.length > 4096) return reply(413, { error: 'Request too large.' });
  let parsed;
  try {
    parsed = schema.safeParse(JSON.parse(raw));
  } catch {
    return reply(400, { error: 'Check the form fields.' });
  }
  if (!parsed.success) return reply(400, { error: 'Check the form fields.' });
  const data = parsed.data;
  if (data.website_confirm) return reply(202, { received: true });
  if (!(await verifyTurnstile(data.turnstileToken ?? '')))
    return reply(400, { error: 'Please verify and try again.' });
  const sql = neon(intakeUrl);
  const hash = clientHash(request);
  if (hash) {
    try {
      const result =
        await sql`SELECT pondroot_network.throttle_inquiry(${hash},'contact') AS allowed`;
      if (result[0]?.allowed !== true)
        return reply(429, { error: 'Too many messages. Please try again in about an hour.' });
    } catch {
      return reply(503, { error: 'Contact inquiry is temporarily unavailable.' });
    }
  }
  const reference = crypto.randomUUID();
  try {
    const delivered = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `pondroot-contact-${reference}`,
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL,
        to: [process.env.CONTACT_TO_EMAIL],
        ...(data.email ? { reply_to: data.email } : {}),
        subject: `Pondroot contact: ${data.category}`,
        text: `Name: ${data.name || 'Not provided'}\nEmail: ${data.email || 'No reply requested'}\nSubject: ${data.category}\n\n${data.message}`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!delivered.ok)
      return reply(503, { error: 'Email delivery was not accepted. Please try again.' });
  } catch {
    return reply(503, { error: 'Email delivery is temporarily unavailable.' });
  }
  return reply(202, { received: true, reference, notificationDelivered: true });
}
