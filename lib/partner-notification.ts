import 'server-only';
import { neon } from '@neondatabase/serverless';
import { contactNotificationConfigured } from './rn5-release';

type PartnerNotice = {
  inquiry_id: string; organization_name: string; contact_name: string; work_email: string;
  website: string | null; contact_role: string; partnership_interest: string; message: string;
};

export async function processNextPartnerNotification(env: NodeJS.ProcessEnv, target?: string, fetcher: typeof fetch = fetch) {
  if (!contactNotificationConfigured(env)) return { processed: 0, delivered: false };
  const sql = neon(env.NETWORK_NOTIFICATION_DATABASE_URL!);
  const rows = await sql`SELECT * FROM pondroot_network.claim_partner_notification(${target ?? null}::uuid)`;
  if (!rows.length) return { processed: 0, delivered: false };
  const notice = rows[0] as PartnerNotice;
  const text = [
    'New Pondroot employer partnership inquiry',
    `Organization: ${notice.organization_name}`,
    `Contact: ${notice.contact_name}`,
    `Role: ${notice.contact_role}`,
    `Work email: ${notice.work_email}`,
    `Website: ${notice.website || 'Not provided'}`,
    `Interest: ${notice.partnership_interest}`,
    `Message: ${notice.message}`,
    `Reference: ${notice.inquiry_id}`,
  ].join('\n');
  let delivered = false;
  try {
    const response = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `pondroot-partner-${notice.inquiry_id}`,
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL,
        to: [env.CONTACT_TO_EMAIL],
        reply_to: notice.work_email,
        subject: 'Pondroot: new employer partnership inquiry',
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    delivered = response.ok;
  } catch { /* The outbox retains the inquiry for retry. */ }
  await sql`SELECT pondroot_network.finish_partner_notification(${notice.inquiry_id}::uuid,${delivered})`;
  return { processed: 1, delivered };
}
