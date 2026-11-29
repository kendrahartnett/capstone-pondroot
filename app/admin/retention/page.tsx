import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { adminAccess } from '../access';
import { retentionStatus } from '../data';

export const dynamic = 'force-dynamic';

export default async function RetentionPage() {
  if (await adminAccess() !== 'ready') return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
  const subject = (await auth()).userId;
  if (!subject) return null;
  let status;
  try { status = await retentionStatus(subject); }
  catch { return <main id="main" className="admin-shell"><h1>Retention and cleanup</h1><p role="alert">Retention status is temporarily unavailable.</p></main>; }
  if (!status) return <main id="main" className="admin-shell"><h1>Retention and cleanup</h1><p role="alert">Cleanup has not completed. Public inquiry intake must remain closed.</p></main>;
  const lastRun = new Date(status.last_success);
  const counts = [
    { title: 'Partnership inquiries', due: status.partnership_due, policy: 'Delete 12 months after the last meaningful staff contact or closure.', href: '/admin/inquiries/partnership' },
    { title: 'Candidate support', due: status.candidate_due, policy: 'Delete 90 days after closure. Unresolved requests are not auto-deleted.', href: '/admin/inquiries/support' },
    { title: 'General contact', due: status.general_due, policy: 'Delete 12 months after the last meaningful staff contact.', href: '/admin/inquiries/contact' },
    { title: 'Closed approved organizations', due: status.organization_due, policy: 'Retain for 24 months after closure, then remove under the approved policy.', href: '/admin/organizations' },
  ];
  return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>Retention and cleanup</h1><p>Private records follow different schedules. Closing an inquiry or recording meaningful contact changes its deadline; a new submission or automated reminder does not.</p>
    <section className="admin-empty" aria-labelledby="cleanup-status"><h2 id="cleanup-status">Cleanup status</h2><p role="status">{status.healthy ? 'Recent cleanup completed.' : 'Cleanup is overdue. Public intake must remain closed.'}</p><p>Last completed: {lastRun.toLocaleString('en-US', { timeZone: 'UTC' })} UTC</p></section>
    <div className="admin-grid">{counts.map(item => <section className="admin-tile" key={item.title}><h2>{item.title}</h2><strong>{item.due}</strong><p>Records past their deletion date</p><p>{item.policy}</p><Link href={item.href}>Manage private records</Link></section>)}</div>
    <section className="admin-empty" aria-labelledby="support-reviews"><h2 id="support-reviews">Unresolved support reviews due</h2><p>{status.unresolved_support_due} request{Number(status.unresolved_support_due) === 1 ? '' : 's'} due for human review. These are not automatically deleted.</p><Link href="/admin/reviews">Open reviews due</Link></section>
  </main>;
}
