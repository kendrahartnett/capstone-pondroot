import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { adminAccess } from '../access';
import { dueReviews, type DueReview } from '../data';

export const dynamic = 'force-dynamic';

const category: Record<DueReview['kind'], { title: string; href: (id: string) => string }> = {
  employer_verification: { title: 'Employer verification', href: id => `/admin/organizations/${id}` },
  partnership_relationship: { title: 'Partnership relationship', href: id => `/admin/organizations/${id}` },
  opportunity: { title: 'Opportunity reconfirmation', href: id => `/admin/opportunities#record-${id}` },
  candidate_support: { title: 'Candidate support', href: id => `/admin/inquiries/support#record-${id}` },
};

export default async function ReviewsPage() {
  if (await adminAccess() !== 'ready') return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
  const subject = (await auth()).userId;
  if (!subject) return null;
  let rows: DueReview[];
  try { rows = await dueReviews(subject); }
  catch { return <main id="main" className="admin-shell"><h1>Reviews due</h1><p role="alert">Review dates are temporarily unavailable.</p></main>; }
  return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>Reviews due</h1><p>These private records need attention. Reviewing them does not publish an organization or opportunity.</p>
    {rows.length === 0 ? <p className="admin-empty">Nothing is due today.</p> : <ol className="admin-record-list">{rows.map(row => {
      const item = category[row.kind];
      return <li className="admin-empty" key={`${row.kind}-${row.record_id}`}><h2>{item.title}</h2><p>{row.label}</p><p>Due: {new Date(row.due_at).toLocaleDateString('en-US', { timeZone: 'UTC' })}</p><Link href={item.href(row.record_id)}>Open private record</Link></li>;
    })}</ol>}
  </main>;
}
