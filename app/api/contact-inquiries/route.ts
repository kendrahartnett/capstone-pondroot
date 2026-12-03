import 'server-only';
import { neon } from '@neondatabase/serverless';
import { z } from 'zod';
import { inquiryIntakeConfigured } from '../../../lib/rn5-release';
import { contactNotificationConfigured } from '../../../lib/rn5-release';
import { processNextContactNotification } from '../../../lib/contact-notification';
import { clientHash, verifyTurnstile } from '../../../lib/inquiry-abuse';
export const runtime = 'nodejs';
const schema = z
  .strictObject({
    name: z.string().trim().max(120),
    email: z.union([z.literal(''), z.email().max(254)]),
    responseRequested: z.boolean(),
    category: z.enum(['general', 'feedback', 'technical', 'partnership', 'other']),
    message: z.string().trim().min(10).max(1500),
    website_confirm: z.string().max(200).optional(),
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
  const raw = await request.text();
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
  let reference: string;
  try {
    const rows =
      await sql`SELECT pondroot_network.submit_general_contact_with_notification(${data.name},${data.email},${data.responseRequested},${data.category},${data.message}) AS reference`;
    reference = String(rows[0].reference);
  } catch {
    return reply(503, { error: 'Contact inquiry is temporarily unavailable.' });
  }
  let notificationDelivered = false;
  try {
    notificationDelivered = (await processNextContactNotification(request.url, process.env))
      .delivered;
  } catch {}
  return reply(202, { received: true, reference, notificationDelivered });
}
