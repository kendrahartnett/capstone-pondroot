import { toNextJsHandler } from 'better-auth/next-js';
import { candidateAuth, candidateAuthConfigured } from '../../../../lib/candidate-auth';
import {candidateEmailDispatch} from '../../../../lib/candidate-email-dispatch';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const handler = toNextJsHandler(candidateAuth);
const unavailable = () => Response.json({ error: 'Candidate accounts are unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
export const GET = candidateAuthConfigured(process.env) ? handler.GET : unavailable;
export async function POST(request:Request){
 if(!candidateAuthConfigured(process.env))return unavailable();
 return candidateEmailDispatch.run({attempted:false,accepted:false},async()=>{
  const response=await handler.POST(request);
  const dispatch=candidateEmailDispatch.getStore()!;
  const registration=new URL(request.url).pathname.endsWith('/sign-up/email');
  if(process.env.NODE_ENV==='production'&&((dispatch.attempted&&!dispatch.accepted)||(registration&&response.ok&&!dispatch.accepted)))
   return Response.json({code:'VERIFICATION_EMAIL_NOT_SENT',message:'Email dispatch could not be confirmed. Request a verification email from Sign In.'},{status:503,headers:{'Cache-Control':'no-store'}});
  return response;
 });
}
