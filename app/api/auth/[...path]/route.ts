import {neonAuth,neonAuthConfigured} from '../../../../lib/neon-auth-server';
import {candidatePool} from '../../../../lib/candidate-db';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const handlers=neonAuth.handler();
const unavailable=()=>Response.json({error:'Managed authentication is not configured.'},{status:503});
export const GET=neonAuthConfigured()?handlers.GET:(request:Request)=>new URL(request.url).pathname.endsWith('/get-session')
 ?Response.json(null,{headers:{'Cache-Control':'no-store'}}):unavailable();
export async function POST(request:Request,context:Parameters<typeof handlers.POST>[1]){
 if(!neonAuthConfigured())return unavailable();
 const deleting=new URL(request.url).pathname.endsWith('/delete-user');
 if(!deleting)return handlers.POST(request,context);
 if(request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'Request not allowed.'},{status:403});
 const {data:session}=await neonAuth.getSession();
 if(!session?.user?.emailVerified)return Response.json({error:'Sign in first.'},{status:401});
 const owner=await candidatePool().query('SELECT "userId" FROM pondroot_candidate.account WHERE "providerId"=$1 AND "accountId"=$2',['neon-managed',session.user.id]);
 const response=await handlers.POST(request,context);
 const result=await response.clone().json().catch(()=>null);
 if(response.ok&&result?.success===true&&owner.rows.length===1){
  try{await candidatePool().query('DELETE FROM pondroot_candidate."user" WHERE id=$1',[owner.rows[0].userId]);}
  catch{return Response.json({error:'Authentication was deleted but saved-data cleanup needs support.'},{status:503});}
 }
 return response;
}
export const PUT=neonAuthConfigured()?handlers.PUT:unavailable;
export const PATCH=neonAuthConfigured()?handlers.PATCH:unavailable;
export const DELETE=neonAuthConfigured()?handlers.DELETE:unavailable;
