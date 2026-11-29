import 'server-only';
import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import { adminAccess } from '../../../admin/access';
import { networkQuery } from '../../../admin/data';

export const runtime='nodejs';
const input=z.strictObject({id:z.uuid(),status:z.enum(['in_review','active_discussion','declined','closed']),reason:z.string().trim().min(5).max(300)});
const response=(status:number)=>Response.json({ok:status===204},{status:status===204?200:status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
  if(await adminAccess()!=='ready')return response(403);
  if(request.headers.get('origin')!==new URL(request.url).origin)return response(403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return response(415);
  const subject=(await auth()).userId;if(!subject)return response(403);
  try{const raw=await request.text();if(raw.length>1024)return response(413);const parsed=input.safeParse(JSON.parse(raw));if(!parsed.success)return response(400);await networkQuery('select pondroot_network.update_partnership_inquiry($1,$2,$3,$4)',[subject,parsed.data.id,parsed.data.status,parsed.data.reason]);return response(204);}catch{return response(503);}
}
