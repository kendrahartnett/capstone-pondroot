import { PartnerInquiryForm } from './partner-inquiry-form';
import { PartnerIntroduction } from './partner-introduction';
import './partner.css';

export const metadata = { title: 'Partner With Pondroot' };
export const dynamic = 'force-dynamic';

export default function PartnerWithPondrootPage() {
  const enabled = process.env.PONDROOT_PARTNER_INQUIRY_ENABLED === 'true'
    && (process.env.NODE_ENV !== 'production' || process.env.PONDROOT_INTAKE_PRODUCTION_ENABLED === 'true')
    && Boolean(process.env.NETWORK_INTAKE_DATABASE_URL)
    && Boolean(process.env.NETWORK_NOTIFICATION_DATABASE_URL)
    && (process.env.NODE_ENV !== 'production' || Boolean(process.env.AI_CLIENT_HASH_SECRET && process.env.CRON_SECRET))
    && Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_FROM_EMAIL && process.env.CONTACT_TO_EMAIL);
  const turnstileSiteKey=process.env.TURNSTILE_SITE_KEY&&process.env.TURNSTILE_SECRET_KEY?process.env.TURNSTILE_SITE_KEY:undefined;
  return <main id="main" className="partner-page"><PartnerIntroduction /><section className="partner-content"><PartnerInquiryForm enabled={enabled} turnstileSiteKey={turnstileSiteKey} /></section></main>;
}
