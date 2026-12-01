import 'server-only';
import {neon} from '@neondatabase/serverless';

type ContactNotice = { reference: string; category: string; responseRequested: boolean; createdAt: Date };

export async function sendContactNotification(notice: ContactNotice, requestUrl: string, env: NodeJS.ProcessEnv, fetcher: typeof fetch = fetch) {
  const key=env.RESEND_API_KEY,from=env.CONTACT_FROM_EMAIL,to=env.CONTACT_TO_EMAIL;
  if(!key||!from||!to)return false;
  const body={from,to:[to],subject:`Pondroot contact: ${notice.category}`,text:`New general contact inquiry\nCategory: ${notice.category}\nReference: ${notice.reference}\nReceived: ${notice.createdAt.toISOString()}\nReply requested: ${notice.responseRequested?'Yes':'No'}\nOpen the protected Pondroot Admin Portal: ${new URL('/admin/inquiries/contact',requestUrl).toString()}`};
  try{const response=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':`pondroot-contact-${notice.reference}`},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});return response.ok;}catch{return false;}
}

export async function processNextContactNotification(requestUrl:string,env:NodeJS.ProcessEnv){
  const url=env.NETWORK_NOTIFICATION_DATABASE_URL||(env.NODE_ENV!=='production'?env.NETWORK_DATABASE_URL:undefined);
  if(!url)return {processed:0,delivered:false};
  const sql=neon(url);const rows=await sql`SELECT * FROM pondroot_network.claim_contact_notification()`;
  if(!rows.length)return {processed:0,delivered:false};
  const item=rows[0],reference=String(item.inquiry_id);
  const delivered=await sendContactNotification({reference,category:String(item.category),responseRequested:Boolean(item.response_requested),createdAt:new Date(String(item.created_at))},requestUrl,env);
  await sql`SELECT pondroot_network.finish_contact_notification(${reference}::uuid,${delivered})`;
  return {processed:1,delivered};
}
