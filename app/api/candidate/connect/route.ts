import {verifyPassword} from 'better-auth/crypto';
import {z} from 'zod';
import {neonAuth,neonAuthConfigured} from '../../../../lib/neon-auth-server';
import {candidatePool} from '../../../../lib/candidate-db';
import {readBodyWithLimit} from '../../../../lib/http-body';
export const runtime='nodejs';
const reply=(status:number,value:object)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{error:'Request not allowed.'});
 if(!neonAuthConfigured())return reply(503,{error:'Accounts unavailable.'});
 const {data:session}=await neonAuth.getSession();
 if(!session?.user?.emailVerified)return reply(401,{error:'Verify your email first.'});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'Use JSON.'});
 const body=await readBodyWithLimit(request,1024);if(!body.ok)return reply(413,{error:'Request too large.'});
 const raw=new TextDecoder().decode(body.bytes);
 let input;try{input=z.strictObject({password:z.string().max(128).optional()}).parse(JSON.parse(raw));}catch{return reply(400,{error:'Check your details.'});}
 const db=await candidatePool().connect();
 try{
  await db.query('BEGIN');
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',['pondroot-neon:'+session.user.id]);
  const linked=await db.query('SELECT "userId" FROM pondroot_candidate.account WHERE "providerId"=$1 AND "accountId"=$2',['neon-managed',session.user.id]);
  if(linked.rows.length){await db.query('COMMIT');return reply(200,{connected:true});}
  const old=await db.query('SELECT id FROM pondroot_candidate."user" WHERE lower(email)=lower($1)',[session.user.email]);
  if(old.rows.length>1){await db.query('ROLLBACK');return reply(409,{error:'Account connection needs support.'});}
  let owner:string;
  if(old.rows.length){
   if(!input.password){await db.query('ROLLBACK');return reply(409,{needsExistingPassword:true});}
   const key='neon-connect:'+session.user.id;
   const limit=await db.query('SELECT id,count,"lastRequest" FROM pondroot_candidate."rateLimit" WHERE key=$1 FOR UPDATE',[key]);
   const previous=limit.rows[0],now=Date.now(),count=previous&&now-Number(previous.lastRequest)<900000?Number(previous.count)+1:1;
   if(count>5){await db.query('ROLLBACK');return reply(429,{error:'Please wait before trying again.'});}
   if(previous)await db.query('UPDATE pondroot_candidate."rateLimit" SET count=$1,"lastRequest"=$2 WHERE id=$3',[count,now,previous.id]);
   else await db.query('INSERT INTO pondroot_candidate."rateLimit" (id,key,count,"lastRequest") VALUES ($1,$2,$3,$4)',[crypto.randomUUID(),key,count,now]);
   const credential=await db.query('SELECT password FROM pondroot_candidate.account WHERE "userId"=$1 AND "providerId"=$2',[old.rows[0].id,'credential']);
   const hash=credential.rows[0]?.password;
   if(!hash||!await verifyPassword({hash,password:input.password})){await db.query('COMMIT');return reply(403,{error:'Existing password not accepted.'});}
   owner=String(old.rows[0].id);
  }else{
   owner='neon:'+session.user.id;
   await db.query('INSERT INTO pondroot_candidate."user" (id,name,email,"emailVerified","createdAt","updatedAt") VALUES ($1,$2,$3,true,now(),now())',[owner,session.user.name,session.user.email]);
  }
  await db.query('INSERT INTO pondroot_candidate.account (id,"accountId","providerId","userId","createdAt","updatedAt") VALUES ($1,$2,$3,$4,now(),now())',[crypto.randomUUID(),session.user.id,'neon-managed',owner]);
  await db.query('COMMIT');return reply(200,{connected:true});
 }catch{await db.query('ROLLBACK');return reply(503,{error:'Could not connect your saved work. Nothing was removed.'});}finally{db.release();}
}
