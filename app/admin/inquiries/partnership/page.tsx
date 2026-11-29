import Link from 'next/link';
import { auth } from '@clerk/nextjs/server';
import { adminAccess } from '../../access';
import { inquiries } from '../../data';
import { InquiryDecision } from './inquiry-decision';
import {AdminActionForm} from '../../action-form';

export const dynamic='force-dynamic';
export default async function PartnershipInquiriesPage(){
  if(await adminAccess()!=='ready')return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
  const subject=(await auth()).userId;
  if(!subject)return null;
  let rows;
  try{rows=await inquiries(subject);}catch{return <main id="main" className="admin-shell"><h1>Partnership inquiries</h1><p role="alert">Private inquiries are temporarily unavailable.</p></main>;}
  return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>Partnership inquiries</h1><p>Private submissions. An inquiry does not approve an organization.</p>{rows.length===0?<p className="admin-empty">No partnership inquiries yet.</p>:<ol className="admin-record-list">{rows.map(row=><li className="admin-empty" key={row.id}><h2>{row.organization_name}</h2><p><strong>Status:</strong> {row.status}</p><p><strong>Contact:</strong> {row.contact_name} · {row.contact_role} · <a href={`mailto:${row.work_email}`}>{row.work_email}</a></p>{row.website&&<p><strong>Website:</strong> {row.website}</p>}<p><strong>Interest:</strong> {row.partnership_interest}</p><p><strong>Message:</strong> {row.message}</p><p><strong>Received:</strong> {new Date(row.created_at).toLocaleDateString('en-US',{timeZone:'UTC'})}</p>{row.status!=='closed'&&row.status!=='declined'&&<AdminActionForm title="Record meaningful staff contact" action="recordContact" fixed={{inquiryId:row.id}} fields={[{name:'reason',label:'Substantive contact summary',required:true,minLength:5,maxLength:300}]}/>}<InquiryDecision id={row.id} status={row.status}/></li>)}</ol>}</main>;
}
