import Link from 'next/link';
import {auth} from '@clerk/nextjs/server';
import {adminAccess} from '../access';
import {PublicationForm} from './publication-form';
import {networkQuery} from '../data';
import {opportunities} from '../data';
import {AdminActionForm} from '../action-form';
async function PublicationReview({subject,id}:{subject:string;id:string}){
 if(process.env.PONDROOT_NETWORK_PUBLICATION_ENABLED!=='true')return null;
 let rows;
 try{
  rows=await networkQuery<{title:string;organization:string;location:string;compensation:string;duties:string;requirements:string;background_policy:string;application_process:string;publication_status:string;application_url:string|null}>('select * from pondroot_network.publication_review($1,$2)',[subject,id]);
 }catch{return <p role="alert">Publication review is unavailable. Check the migration and restricted role setup.</p>;}
 const r=rows[0];if(!r)return null;
  return <section><h3>Public listing review: {r.publication_status}</h3><dl>{Object.entries({Role:r.title,Employer:r.organization,Location:r.location,Pay:r.compensation,Duties:r.duties,Requirements:r.requirements,'Background check information':r.background_policy,'How to apply':r.application_process,'Application link':r.application_url??'Not provided'}).map(([label,value])=><div key={label}><dt><strong>{label}</strong></dt><dd>{value}</dd></div>)}</dl><PublicationForm id={id}/></section>;
}
export const dynamic='force-dynamic';
export default async function OpportunitiesPage(){
 if(await adminAccess()!=='ready')return <main id="main" className="admin-shell"><h1>Administrator access required</h1><Link href="/admin/login">Go to sign in</Link></main>;
 const subject=(await auth()).userId;if(!subject)return null;
 let rows;try{rows=await opportunities(subject);}catch{return <main id="main" className="admin-shell"><h1>Opportunities</h1><p role="alert">Private records are temporarily unavailable.</p></main>;}
 return <main id="main" className="admin-shell"><Link href="/admin">← Dashboard</Link><h1>Private opportunities</h1><p>Check the employer and opening first. Publishing is a separate review; confirming a private record does not publish it.</p>{rows.length===0?<p className="admin-empty">No opportunities recorded yet.</p>:<ol className="admin-record-list">{rows.map(row=><li className="admin-empty" id={`record-${row.id}`} key={row.id}><h2>{row.title}</h2><p>{row.organization_name} · {row.status}</p><p>Reconfirm by: {row.reconfirm_due_at?new Date(row.reconfirm_due_at).toLocaleDateString('en-US',{timeZone:'UTC'}):'Not confirmed'}</p><AdminActionForm title="Reconfirm or change status" action="decideOpportunity" fixed={{opportunityId:row.id}} fields={[{name:'decision',label:'Decision',kind:'select',required:true,options:[{value:'confirmed',label:'Confirmed for 30 days'},{value:'suspended',label:'Suspend'},{value:'withdrawn',label:'Withdraw'}]},{name:'reason',label:'Reason for decision',required:true,minLength:5,maxLength:300}]}/><PublicationReview subject={subject} id={row.id}/></li>)}</ol>}</main>;
}
