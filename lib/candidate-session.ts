import 'server-only';
import {neonAuth,neonAuthConfigured} from './neon-auth-server';
import {candidatePool} from './candidate-db';
import {candidateAuth,candidateAuthConfigured,candidateSessionAccepted} from './candidate-auth';

export async function candidateSession(requestHeaders:Headers){
 if(!neonAuthConfigured()){
  if(!candidateAuthConfigured(process.env))return null;
  const session=await candidateAuth.api.getSession({headers:requestHeaders});
  return session?.user&&candidateSessionAccepted(session.user.emailVerified,process.env)?session:null;
 }
 const {data:session}=await neonAuth.getSession();
 if(!session?.user?.emailVerified)return null;
 const result=await candidatePool().query('SELECT "userId" FROM pondroot_candidate.account WHERE "providerId"=$1 AND "accountId"=$2',['neon-managed',session.user.id]);
 if(result.rows.length!==1)return null;
 return {...session,user:{...session.user,id:String(result.rows[0].userId)}};
}
