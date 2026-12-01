import 'server-only';
import {neon} from '@neondatabase/serverless';
export const runtime='nodejs';
export async function POST(request:Request){
 const secret=process.env.CONTACT_NOTIFICATION_CRON_SECRET;
 const url=process.env.NETWORK_NOTIFICATION_DATABASE_URL;
 const key=process.env.RESEND_API_KEY;
 const from=process.env.CONTACT_FROM_EMAIL;
 const to=process.env.CONTACT_TO_EMAIL;
 if(!secret||request.headers.get('authorization')!==`Bearer ${secret}`)return Response.json({error:'Unauthorized'},{status:401});
 if(!url||!key||!from||!to)return Response.json({error:'Not configured'},{status:503});
 const sql=neon(url);
 try{
  const rows=await sql`SELECT * FROM pondroot_network.claim_contact_notification()`;
  if(!rows.length)return Response.json({processed:0});
  const item=rows[0];const reference=String(item.inquiry_id);
  const body={from,to:[to],subject:`Pondroot contact: ${item.category}`,text:`New general contact inquiry\nCategory: ${item.category}\nReference: ${reference}\nReceived: ${new Date(item.created_at).toISOString()}\nReply requested: ${item.response_requested?'Yes':'No'}\nOpen the protected Pondroot Admin Portal: ${new URL('/admin/inquiries/contact',request.url).toString()}`};
  let sent=false;
  try{const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':`pondroot-contact-${reference}`},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});sent=response.ok;}catch{}
  await sql`SELECT pondroot_network.finish_contact_notification(${reference}::uuid,${sent})`;
  return Response.json({processed:1,delivered:sent},{status:sent?200:503});
 }catch{return Response.json({error:'Notification processing unavailable'},{status:503});}
}
