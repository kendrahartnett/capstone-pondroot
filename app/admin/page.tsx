import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { adminAccess } from './access';
import { overview } from './data';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const access = await adminAccess();
  if (access !== 'ready') return <main id="main" className="admin-shell"><p className="admin-eyebrow">Private workspace</p><h1>Administrator access</h1><p className="admin-notice" role="status">{access === 'sign-in' ? 'Please sign in with your administrator account.' : access === 'mfa' ? 'Finish your second verification step to continue.' : access === 'not-authorized' ? 'This account does not have Pondroot administrator access.' : 'Administrator access is not configured in this environment.'}</p><Link href="/admin/login">Go to sign in</Link></main>;
  const subject=(await auth()).userId;
  if (!subject) return null;
  let counts;
  try { counts=await overview(subject); } catch { return <main id="main" className="admin-shell"><h1>Your private workspace</h1><p role="alert">Private records are temporarily unavailable. Try again later.</p></main>; }
  return <main id="main" className="admin-shell"><p className="admin-eyebrow">Pondroot admin</p><h1>Your private workspace</h1><p>Review private inquiries and partnership work. Nothing here is published to the Rooted Network.</p><div className="admin-grid"><Link className="admin-tile" href="/admin/inquiries/partnership"><h2>Partnership inquiries</h2><strong>{counts.partnership_inquiries}</strong><span>{counts.partnership_inquiries===0?'Nothing to review yet.':'Open private queue'}</span></Link><Link className="admin-tile" href="/admin/inquiries/support"><h2>Candidate support</h2><strong>{counts.candidate_support_inquiries}</strong><span>{counts.candidate_support_inquiries===0?'No requests yet.':'Open private queue'}</span></Link><Link className="admin-tile" href="/admin/inquiries/contact"><h2>General contact</h2><strong>{counts.general_contact_inquiries}</strong><span>{counts.general_contact_inquiries===0?'No messages yet.':'Open private queue'}</span></Link><Link className="admin-tile" href="/admin/organizations"><h2>Organizations</h2><strong>{counts.organizations}</strong><span>{counts.organizations===0?'No organizations recorded.':'Open private records'}</span></Link><Link className="admin-tile" href="/admin/opportunities"><h2>Opportunities</h2><strong>{counts.opportunities}</strong><span>{counts.opportunities===0?'No opportunities recorded.':'Open private records'}</span></Link><Link className="admin-tile" href="/admin/reviews"><h2>Reviews due</h2><strong>{counts.reviews_due}</strong><span>{counts.reviews_due===0?'Nothing due today.':'Review deadlines'}</span></Link><Link className="admin-tile" href="/admin/retention"><h2>Retention and cleanup</h2><span>Review deletion deadlines and cleanup health</span></Link><Link className="admin-tile" href="/admin/activity"><h2>Decision history</h2><span>Review private actions</span></Link></div></main>;
}
