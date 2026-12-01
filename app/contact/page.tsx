import {PublicInquiryForm,PublicInquiryAside} from '../public-inquiry-form';
import {contactNotificationConfigured,inquiryIntakeConfigured} from '../../lib/rn5-release';
import '../public-inquiry.css';
export const metadata={title:'Contact Us | Pondroot'};
export default function ContactPage(){const enabled=inquiryIntakeConfigured(process.env,'CONTACT')&&contactNotificationConfigured(process.env);return <main id="main" className="public-inquiry-page"><PublicInquiryForm kind="contact" enabled={enabled}/><PublicInquiryAside kind="contact"/></main>;}
