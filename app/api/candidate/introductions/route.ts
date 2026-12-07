import {candidateSession} from '../../../../lib/candidate-session';
import {readBodyWithLimit} from '../../../../lib/http-body';
import {changeIntroduction,listIntroductions,introCommand,introductionsEnabled,IntroductionError} from '../../../../lib/introduction-store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(status:number,value:object)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
export async function GET(request:Request){
 if(!introductionsEnabled())return reply(503,{error:'Introductions are not active yet.'});
 try{const session=await candidateSession(request.headers);if(!session?.user)return reply(401,{error:'Sign in with a verified account.'});return reply(200,{introductions:await listIntroductions(session.user.id),deliveryEnabled:false});}catch{return reply(503,{error:'Introductions are temporarily unavailable.'});}
}
export async function POST(request:Request){
 if(!introductionsEnabled())return reply(503,{error:'Introductions are not active yet.'});
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{error:'Request not allowed.'});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'Use JSON.'});
 try{
  const session=await candidateSession(request.headers);if(!session?.user)return reply(401,{error:'Sign in with a verified account.'});
  const raw=await readBodyWithLimit(request,4000);if(!raw.ok)return reply(413,{error:'Too much information.'});
  let value;try{value=JSON.parse(new TextDecoder().decode(raw.bytes));}catch{return reply(400,{error:'Check your choices.'});}
  const parsed=introCommand.safeParse(value);if(!parsed.success)return reply(400,{error:'Check your choices and confirm the exact copy.'});
  return reply(200,await changeIntroduction(session.user.id,parsed.data));
 }catch(error){return error instanceof IntroductionError?reply(error.status,{error:error.message}):reply(503,{error:'Could not confirm this change. Reload your introductions before trying again.'});}
}
