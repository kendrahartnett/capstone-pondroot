import 'server-only';
import { contactNotificationConfigured } from '../../../../lib/rn5-release';
import { processNextContactNotification } from '../../../../lib/contact-notification';
import { processNextPartnerNotification } from '../../../../lib/partner-notification';

export const runtime = 'nodejs';

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`)
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (!contactNotificationConfigured(process.env))
    return Response.json({ error: 'Not configured' }, { status: 503 });

  let contact: { processed: number; delivered: boolean } | null = null;
  let partner: { processed: number; delivered: boolean } | null = null;
  try { contact = await processNextContactNotification(request.url, process.env); } catch { /* Continue with partner retry. */ }
  if (process.env.PONDROOT_PARTNER_INQUIRY_ENABLED === 'true' && process.env.NETWORK_NOTIFICATION_DATABASE_URL) {
    try { partner = await processNextPartnerNotification(process.env); } catch { /* Contact retry still counts. */ }
  }
  const failed = !contact || (contact.processed > 0 && !contact.delivered) ||
    (process.env.PONDROOT_PARTNER_INQUIRY_ENABLED === 'true' && (!partner || (partner.processed > 0 && !partner.delivered)));
  return Response.json({ contact, partner }, { status: failed ? 503 : 200 });
}

export const GET = handle;
export const POST = handle;
