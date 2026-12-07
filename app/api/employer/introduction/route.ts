import {z} from 'zod';
import {neonAuth,neonAuthConfigured} from '../../../../lib/neon-auth-server';
import {readBodyWithLimit} from '../../../../lib/http-body';
import {readEmployerIntroduction,introductionsEnabled} from '../../../../lib/introduction-store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(status:number,value:object)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
export async function POST(request:Request){
 if(!introductionsEnabled()||process.env.PONDROOT_EMPLOYER_ACCESS_ENABLED!=='true')return reply(404,{error:'This introduction is unavailable.'});
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{error:'Request not allowed.'});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'Use JSON.'});
 try{
  if(!neonAuthConfigured())return reply(404,{error:'This introduction is unavailable.'});
  const {data:session}=await neonAuth.getSession();if(!session?.user?.emailVerified)return reply(401,{error:'Sign in with your verified work email.'});
  const raw=await readBodyWithLimit(request,500);if(!raw.ok)return reply(413,{error:'Request too large.'});
  const parsed=z.strictObject({token:z.string().regex(/^[A-Za-z0-9_-]{43}$/)}).safeParse(JSON.parse(new TextDecoder().decode(raw.bytes)));if(!parsed.success)return reply(404,{error:'This introduction is unavailable.'});
  return reply(200,await readEmployerIntroduction(parsed.data.token,session.user.email));
 }catch{return reply(404,{error:'This introduction is unavailable.'});}
}
