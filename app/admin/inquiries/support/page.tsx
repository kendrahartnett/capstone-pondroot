import Link from 'next/link';
import {auth} from '@clerk/nextjs/server';
import {adminAccess} from '../../access';
import {candidateSupport} from '../../data';
import {InquiryAction} from '../inquiry-action';
export const dynamic='force-dynamic';
export default async function SupportQueue(){
 if(await adminAccess()!=='ready')return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
 const subject=(await auth()).userId;if(!subject)return null;
 let rows;try{rows=await candidateSupport(subject);}catch{return <main id="main" className="admin-shell"><h1>Candidate support</h1><p role="alert">Private inquiries are temporarily unavailable.</p></main>;}
 return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>Candidate support</h1><p>Private requests for help. Employers cannot access these records.</p>{rows.length===0?<p className="admin-empty">No candidate support requests yet.</p>:<ol className="admin-record-list">{rows.map(row=><li className="admin-empty" id={`record-${row.id}`} key={row.id}><h2>{row.help_type.replaceAll('_',' ')}</h2><p>Status: {row.status} · Received: {new Date(row.created_at).toLocaleDateString('en-US',{timeZone:'UTC'})}</p><p>Review by: {new Date(row.next_review_at).toLocaleDateString('en-US',{timeZone:'UTC'})}</p>{row.name&&<p>Name: {row.name}</p>}{row.reply_email&&<p>Reply: <a href={`mailto:${row.reply_email}`}>{row.reply_email}</a></p>}{row.preferred_contact_method&&<p>Preferred contact: {row.preferred_contact_method}</p>}<p>Message: {row.message}</p>{row.status!=='closed'&&<InquiryAction kind="support" id={row.id}/>}</li>)}</ol>}</main>;
}
