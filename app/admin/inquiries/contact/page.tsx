import Link from 'next/link';
import {auth} from '@clerk/nextjs/server';
import {adminAccess} from '../../access';
import {generalContact} from '../../data';
import {InquiryAction} from '../inquiry-action';
export const dynamic='force-dynamic';
export default async function ContactQueue(){
 if(await adminAccess()!=='ready')return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
 const subject=(await auth()).userId;if(!subject)return null;
 let rows;try{rows=await generalContact(subject);}catch{return <main id="main" className="admin-shell"><h1>General contact</h1><p role="alert">Private inquiries are temporarily unavailable.</p></main>;}
 return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>General contact</h1><p>Private messages from the public contact page.</p>{rows.length===0?<p className="admin-empty">No general messages yet.</p>:<ol className="admin-record-list">{rows.map(row=><li className="admin-empty" key={row.id}><h2>{row.category}</h2><p>Status: {row.status} · Received: {new Date(row.created_at).toLocaleDateString('en-US',{timeZone:'UTC'})}</p><p>Delete after: {new Date(row.delete_after).toLocaleDateString('en-US',{timeZone:'UTC'})}</p>{row.name&&<p>Name: {row.name}</p>}{row.reply_email&&<p>Reply: <a href={`mailto:${row.reply_email}`}>{row.reply_email}</a></p>}<p>Message: {row.message}</p>{row.status!=='closed'&&<InquiryAction kind="contact" id={row.id}/>}</li>)}</ol>}</main>;
}
