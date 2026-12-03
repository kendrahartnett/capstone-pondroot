import { PartnerInquiryForm } from './partner-inquiry-form';
import { PartnerIntroduction } from './partner-introduction';
import './partner.css';

export const metadata = { title: 'Partner With Pondroot' };

export default function PartnerWithPondrootPage() {
  const enabled = process.env.NODE_ENV !== 'production' && process.env.PONDROOT_PARTNER_INQUIRY_ENABLED === 'true' && Boolean(process.env.NETWORK_INTAKE_DATABASE_URL);
  const turnstileSiteKey=process.env.TURNSTILE_SITE_KEY&&process.env.TURNSTILE_SECRET_KEY?process.env.TURNSTILE_SITE_KEY:undefined;
  return <main id="main" className="partner-page"><PartnerIntroduction /><section className="partner-content"><PartnerInquiryForm enabled={enabled} turnstileSiteKey={turnstileSiteKey} /></section></main>;
}
