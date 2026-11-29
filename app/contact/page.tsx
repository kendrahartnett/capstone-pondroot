import {PublicInquiryForm,PublicInquiryAside} from '../public-inquiry-form';
import '../public-inquiry.css';
export const metadata={title:'Contact Us | Pondroot'};
export default function ContactPage(){const enabled=process.env.NODE_ENV!=='production'&&process.env.PONDROOT_CONTACT_INQUIRY_ENABLED==='true'&&Boolean(process.env.NETWORK_INTAKE_DATABASE_URL);return <main id="main" className="public-inquiry-page"><PublicInquiryForm kind="contact" enabled={enabled}/><PublicInquiryAside kind="contact"/></main>;}
