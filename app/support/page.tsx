import {PublicInquiryForm,PublicInquiryAside} from '../public-inquiry-form';
import '../public-inquiry.css';
export const metadata={title:'Get Support | Pondroot'};
export default function SupportPage(){const enabled=process.env.NODE_ENV!=='production'&&process.env.PONDROOT_SUPPORT_INQUIRY_ENABLED==='true'&&Boolean(process.env.NETWORK_INTAKE_DATABASE_URL);const turnstileSiteKey=process.env.TURNSTILE_SITE_KEY&&process.env.TURNSTILE_SECRET_KEY?process.env.TURNSTILE_SITE_KEY:undefined;return <main id="main" className="public-inquiry-page"><PublicInquiryForm kind="support" enabled={enabled} turnstileSiteKey={turnstileSiteKey}/><PublicInquiryAside kind="support"/></main>;}
