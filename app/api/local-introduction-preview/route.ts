import {z} from 'zod';
import {changePreview,previewIntroductions,previewPaused,readPreviewRecipient} from '../../../lib/introduction-preview-store';
import {readBodyWithLimit} from '../../../lib/http-body';
import {introductionFields} from '../../../lib/introduction';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const local=(request:Request)=>process.env.NODE_ENV==='development'&&['localhost','127.0.0.1'].includes(new URL(request.url).hostname);
const reply=(status:number,value:object)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
export async function GET(request:Request){if(!local(request))return reply(404,{});try{return reply(200,{introductions:previewIntroductions(),paused:previewPaused()});}catch{return reply(503,{error:'Local storage unavailable.'});}}
export async function POST(request:Request){
 if(!local(request))return reply(404,{});
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{});
 try{
  const body=await readBodyWithLimit(request,2000);if(!body.ok)return reply(413,{});const raw=new TextDecoder().decode(body.bytes);
  const schema=z.discriminatedUnion('action',[
   z.strictObject({action:z.enum(['pause_all','resume']),confirmed:z.literal(true)}),
   z.strictObject({action:z.literal('approve'),requestId:z.uuid(),fields:z.array(z.enum(introductionFields)).min(1).max(4),confirmed:z.literal(true)}),
   z.strictObject({action:z.enum(['cancel','revoke','check_queue','issue_access']),id:z.uuid()}),
   z.strictObject({action:z.literal('recipient'),token:z.string().regex(/^[A-Za-z0-9_-]{43}$/),recipient:z.enum(['approved','different'])}),
  ]);const input=schema.parse(JSON.parse(raw));
  if(input.action==='recipient'){const result=readPreviewRecipient(input.token,input.recipient);return result?reply(200,result):reply(404,{error:'Access unavailable.'});}
  return reply(200,changePreview(input));
 }catch{return reply(409,{error:'Could not complete this local change. Reload and try again.'});}
}
