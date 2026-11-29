import Link from 'next/link';
import {auth} from '@clerk/nextjs/server';
import {adminAccess} from '../access';
import {decisions} from '../data';
export const dynamic='force-dynamic';
export default async function ActivityPage(){
 if(await adminAccess()!=='ready')return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
 const subject=(await auth()).userId;if(!subject)return null;
 let rows;try{rows=await decisions(subject);}catch{return <main id="main" className="admin-shell"><h1>Decision history</h1><p role="alert">Private history is temporarily unavailable.</p></main>;}
 return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>Decision history</h1><p>Private record of staff actions. Inquiry messages and evidence bodies are not copied here.</p>{rows.length===0?<p className="admin-empty">No decisions recorded yet.</p>:<ol className="admin-record-list">{rows.map((row,index)=><li className="admin-empty" key={`${row.target_id}-${row.occurred_at}-${index}`}><strong>{row.action_code} · {row.outcome}</strong><p>Target: {row.target_type} · {row.target_id}</p><p>Reason: {row.reason_code}</p><p>Actor: {row.actor_subject} · {new Date(row.occurred_at).toLocaleString('en-US',{timeZone:'UTC'})} UTC</p></li>)}</ol>}</main>;
}
