import Link from 'next/link';
import {auth} from '@clerk/nextjs/server';
import {adminAccess} from '../access';
import {organizations} from '../data';
import {NewOrganization} from './organization-actions';
export const dynamic='force-dynamic';
export default async function OrganizationsPage(){
 if(await adminAccess()!=='ready')return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
 const subject=(await auth()).userId;if(!subject)return null;
 let rows;try{rows=await organizations(subject);}catch{return <main id="main" className="admin-shell"><h1>Organizations</h1><p role="alert">Private records are temporarily unavailable.</p></main>;}
 return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>Organizations</h1><p>Verification, partnership approval, and future Rooted Network activation are separate decisions. No organization listed here is public.</p><NewOrganization/>{rows.length===0?<p className="admin-empty">No organizations recorded yet.</p>:<ol className="admin-record-list">{rows.map(row=><li className="admin-empty" key={row.id}><h2>{row.display_name}</h2><p>Legal name: {row.legal_name}</p><p>Identity: {row.identity_status} · Partnership: {row.partnership_status} · Suspension: {row.suspension_status}</p><p>Verification review: {row.review_due_at?new Date(row.review_due_at).toLocaleDateString('en-US',{timeZone:'UTC'}):'Not scheduled'}</p><p>Relationship review: {row.relationship_review_due_at?new Date(row.relationship_review_due_at).toLocaleDateString('en-US',{timeZone:'UTC'}):'Not scheduled'}</p><Link href={`/admin/organizations/${row.id}`}>Review private record</Link></li>)}</ol>}</main>;
}
