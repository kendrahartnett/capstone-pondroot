import 'server-only';
import {auth} from '@clerk/nextjs/server';
import {adminAccess} from '../../../admin/access';
import {networkQuery} from '../../../admin/data';
import {publicationDecision} from '../../../../lib/network-publication';

export const runtime='nodejs';
const reply=(status:number,body:object)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 if(process.env.PONDROOT_NETWORK_PUBLICATION_ENABLED!=='true')return reply(503,{error:'Publication is not enabled.'});
 if(await adminAccess()!=='ready')return reply(403,{error:'Not authorized.'});
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{error:'Not authorized.'});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'Use JSON.'});
 const subject=(await auth()).userId;if(!subject)return reply(403,{error:'Not authorized.'});
 try{
  const reader=request.body?.getReader();if(!reader)return reply(400,{error:'Check the fields.'});
  const chunks:Uint8Array[]=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return reply(413,{error:'Request too large.'});}chunks.push(value);}
  const parsed=publicationDecision.safeParse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  if(!parsed.success)return reply(400,{error:'Check the fields and confirm the review.'});
  const d=parsed.data;
  await networkQuery('select pondroot_network.decide_publication($1,$2,$3,$4,$5)',[subject,d.opportunityId,d.decision,d.applicationUrl||null,d.reason]);
  return reply(200,{saved:true});
 }catch{return reply(503,{error:'Not saved. Check the current employer and opening reviews, then try again.'});}
}
