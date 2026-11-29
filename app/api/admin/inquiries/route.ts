import 'server-only';
import {auth} from '@clerk/nextjs/server';
import {z} from 'zod';
import {adminAccess} from '../../../admin/access';
import {networkQuery} from '../../../admin/data';
export const runtime='nodejs';
const input=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('decideSupport'),id:z.uuid(),status:z.enum(['in_review','closed']),reason:z.string().trim().min(5).max(300)}),
 z.strictObject({action:z.literal('decideContact'),id:z.uuid(),status:z.enum(['in_review','closed']),reason:z.string().trim().min(5).max(300)}),
 z.strictObject({action:z.literal('recordContact'),id:z.uuid(),reason:z.string().trim().min(5).max(300)})
]);
const reply=(status:number,body:object)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 if(await adminAccess()!=='ready')return reply(403,{error:'Not authorized.'});
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{error:'Not authorized.'});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'Use JSON.'});
 const subject=(await auth()).userId;if(!subject)return reply(403,{error:'Not authorized.'});
 try{const raw=await request.text();if(raw.length>1024)return reply(413,{error:'Request too large.'});const parsed=input.safeParse(JSON.parse(raw));if(!parsed.success)return reply(400,{error:'Check the fields.'});const data=parsed.data;
  if(data.action==='decideSupport')await networkQuery('select pondroot_network.decide_candidate_support($1,$2,$3,$4)',[subject,data.id,data.status,data.reason]);
  else if(data.action==='decideContact')await networkQuery('select pondroot_network.decide_general_contact($1,$2,$3,$4)',[subject,data.id,data.status,data.reason]);
  else await networkQuery('select pondroot_network.record_general_contact($1,$2,$3)',[subject,data.id,data.reason]);
  return reply(200,{saved:true});
 }catch{return reply(503,{error:'Private inquiry could not be saved.'});}
}
