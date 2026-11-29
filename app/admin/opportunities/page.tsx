import Link from 'next/link';
import {auth} from '@clerk/nextjs/server';
import {adminAccess} from '../access';
import {opportunities} from '../data';
import {AdminActionForm} from '../action-form';
export const dynamic='force-dynamic';
export default async function OpportunitiesPage(){
 if(await adminAccess()!=='ready')return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
 const subject=(await auth()).userId;if(!subject)return null;
 let rows;try{rows=await opportunities(subject);}catch{return <main id="main" className="admin-shell"><h1>Opportunities</h1><p role="alert">Private records are temporarily unavailable.</p></main>;}
 return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>Private opportunities</h1><p>These records are for review only. RN5 does not publish jobs.</p>{rows.length===0?<p className="admin-empty">No opportunities recorded yet.</p>:<ol className="admin-record-list">{rows.map(row=><li className="admin-empty" id={`record-${row.id}`} key={row.id}><h2>{row.title}</h2><p>{row.organization_name} · {row.status}</p><p>Reconfirm by: {row.reconfirm_due_at?new Date(row.reconfirm_due_at).toLocaleDateString('en-US',{timeZone:'UTC'}):'Not confirmed'}</p><AdminActionForm title="Reconfirm or change status" action="decideOpportunity" fixed={{opportunityId:row.id}} fields={[{name:'decision',label:'Decision',kind:'select',required:true,options:[{value:'confirmed',label:'Confirmed for 30 days'},{value:'suspended',label:'Suspend'},{value:'withdrawn',label:'Withdraw'}]},{name:'reason',label:'Reason for decision',required:true,minLength:5,maxLength:300}]}/></li>)}</ol>}</main>;
}
