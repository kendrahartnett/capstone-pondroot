import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { notFound } from 'next/navigation';
import { adminAccess } from '../../access';
import { organization, representatives, verificationEvidence, verificationReviews } from '../../data';
import { OrganizationActions } from '../organization-actions';

export const dynamic = 'force-dynamic';

const formatDate = (value: Date | string | null) => value ? new Date(value).toLocaleDateString('en-US', { timeZone: 'UTC' }) : 'Not scheduled';
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrganizationRecord({ params }: { params: Promise<{ id: string }> }) {
  if (await adminAccess() !== 'ready') return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
  const subject = (await auth()).userId;
  const { id } = await params;
  if (!subject || !idPattern.test(id)) notFound();
  let record;
  let people;
  let evidence;
  let reviews;
  try { [record, people, evidence, reviews] = await Promise.all([
    organization(subject, id), representatives(subject, id), verificationEvidence(subject, id), verificationReviews(subject, id),
  ]); }
  catch { return <main id="main" className="admin-shell"><h1>Organization record</h1><p role="alert">Private records are temporarily unavailable.</p><Link href="/admin/organizations">Back to organizations</Link></main>; }
  if (!record) notFound();
  return <main id="main" className="admin-shell"><Link href="/admin/organizations">← Organizations</Link><p className="admin-eyebrow">Private organization record</p><h1>{record.display_name}</h1><p>Review the recorded evidence before making a decision. This organization is not published to the Rooted Network.</p>
    <section className="admin-empty" aria-labelledby="record-status"><h2 id="record-status">Current status</h2><p>Legal name: {record.legal_name}</p><p>Identity: {record.identity_status} · Partnership: {record.partnership_status} · Suspension: {record.suspension_status}</p><p>Verification review due: {formatDate(record.review_due_at)}</p><p>Relationship review due: {formatDate(record.relationship_review_due_at)}</p></section>
    <section aria-labelledby="representatives"><h2 id="representatives">Representatives</h2>{people.length === 0 ? <p className="admin-empty">No representative recorded.</p> : <ol className="admin-record-list">{people.map(person => <li className="admin-empty" key={person.id}><strong>{person.name}</strong><p>{person.role} · {person.status}</p><p>Work email: {person.work_email}</p><p>Authority source: {person.authority_source}</p><p>Authority confirmed: {formatDate(person.authority_confirmed_at)}</p></li>)}</ol>}</section>
    <section aria-labelledby="evidence"><h2 id="evidence">Verification evidence</h2>{evidence.length === 0 ? <p className="admin-empty">No evidence recorded.</p> : <ol className="admin-record-list">{evidence.map(item => <li className="admin-empty" key={item.id}><strong>{item.kind.replaceAll('_', ' ')}</strong><p>Source: {item.source_reference}</p><p>Observed: {formatDate(item.observed_at)} · Next review: {formatDate(item.next_review_at)}</p>{item.independent_confirmation && <p>Independent confirmation: {item.independent_confirmation}</p>}{item.limitations && <p>Limitations: {item.limitations}</p>}</li>)}</ol>}</section>
    <section aria-labelledby="verification-history"><h2 id="verification-history">Verification history</h2>{reviews.length === 0 ? <p className="admin-empty">No review decision recorded.</p> : <ol className="admin-record-list">{reviews.map(review => <li className="admin-empty" key={review.id}><strong>{review.decision.replaceAll('_', ' ')}</strong><p>Trigger: {review.trigger.replaceAll('_', ' ')} · Reviewed: {formatDate(review.reviewed_at)}</p><p>Findings: {review.findings}</p>{review.limitations && <p>Limitations: {review.limitations}</p>}<p>Next review: {formatDate(review.next_review_at)}</p></li>)}</ol>}</section>
    <section aria-labelledby="record-actions"><h2 id="record-actions">Record or decide</h2><OrganizationActions id={record.id}/></section>
  </main>;
}
