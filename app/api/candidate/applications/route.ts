import {candidateSession} from '../../../../lib/candidate-session';
import {candidatePool} from '../../../../lib/candidate-db';
import {readBodyWithLimit} from '../../../../lib/http-body';
import {applicationInput} from '../../../../lib/candidate-application-schema';
import {getInventory} from '../../../opportunities/data';
import {z} from 'zod';
import type {PoolClient} from 'pg';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(status:number,value:object)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const columns='id,title,company,url,applied_on::text,status,notes,follow_up_on::text,resume_id,opportunity_id,revision,updated_at';
export async function GET(request:Request){
 const session=await candidateSession(request.headers);if(!session?.user)return reply(401,{error:'Sign in with a verified account.'});
 try{const result=await candidatePool().query(`SELECT ${columns} FROM pondroot_candidate.candidate_application WHERE user_id=$1 ORDER BY updated_at DESC LIMIT 100`,[session.user.id]);return reply(200,{applications:result.rows});}
 catch{return reply(503,{error:'Application tracking is not available yet. Your other saved work is unchanged.'});}
}
async function mutate(request:Request,deleting=false){
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{error:'Request not allowed.'});
 const session=await candidateSession(request.headers);if(!session?.user)return reply(401,{error:'Sign in with a verified account.'});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'Use JSON.'});
 const raw=await readBodyWithLimit(request,12000);if(!raw.ok)return reply(413,{error:'Too much information.'});
 let input;try{input=JSON.parse(new TextDecoder().decode(raw.bytes));}catch{return reply(400,{error:'Check your information.'});}
 const parsed=deleting?z.strictObject({id:z.uuid(),revision:z.number().int().positive()}).safeParse(input):applicationInput.safeParse(input);
 if(!parsed.success)return reply(400,{error:'Check your information.'});
 if(!deleting&&input.id&&!input.revision)return reply(400,{error:'A saved version is required.'});
 const user=session.user.id;
 let client:PoolClient;try{client=await candidatePool().connect();}catch{return reply(503,{error:'Application tracking is unavailable.'});}
 try{
  await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[user]);
  const allowed=await client.query(`INSERT INTO pondroot_candidate.candidate_application_limit(user_id,minute_count,day_count) VALUES($1,1,1)
   ON CONFLICT(user_id) DO UPDATE SET minute_window=date_trunc('minute',now()),day_window=(now() AT TIME ZONE 'UTC')::date,
   minute_count=CASE WHEN candidate_application_limit.minute_window=date_trunc('minute',now()) THEN candidate_application_limit.minute_count+1 ELSE 1 END,
   day_count=CASE WHEN candidate_application_limit.day_window=(now() AT TIME ZONE 'UTC')::date THEN candidate_application_limit.day_count+1 ELSE 1 END
   WHERE (candidate_application_limit.minute_window<>date_trunc('minute',now()) OR candidate_application_limit.minute_count<30)
   AND (candidate_application_limit.day_window<>(now() AT TIME ZONE 'UTC')::date OR candidate_application_limit.day_count<500) RETURNING user_id`,[user]);
  if(!allowed.rowCount){await client.query('COMMIT');return reply(429,{error:'Please wait before making more changes.'});}
  const finish=async(status:number,value:object)=>{await client.query('COMMIT');return reply(status,value);};
  if(deleting){const result=await client.query('DELETE FROM pondroot_candidate.candidate_application WHERE id=$1 AND user_id=$2 AND revision=$3 RETURNING id',[input.id,user,input.revision]);return await finish(result.rowCount?200:409,result.rowCount?{deleted:true}:{error:'This saved item changed or is no longer available. Reload before deleting.'});}
  const data=applicationInput.parse(input);
  if(data.resume_id){const owned=await client.query('SELECT id FROM pondroot_candidate.candidate_resume WHERE id=$1 AND user_id=$2',[data.resume_id,user]);if(!owned.rowCount)return await finish(400,{error:'Choose one of your own saved résumés.'});}
  if(data.opportunity_id){
   // Demo fixtures are never saved as real opportunities. Revalidate on each save.
   const inventory=await getInventory();const opening=inventory.state==='ready'?inventory.items.find(item=>item.id===data.opportunity_id&&!item.demo&&new Date(item.expires_at).getTime()>Date.now()):null;
   if(!opening)return await finish(409,{error:'This opening is not currently published. Save your own application without linking a network opening.'});
   if(!data.id){const existing=await client.query(`SELECT ${columns} FROM pondroot_candidate.candidate_application WHERE user_id=$1 AND opportunity_id=$2`,[user,data.opportunity_id]);if(existing.rows[0])return await finish(200,{application:existing.rows[0]});}
   data.title=opening.title;data.company=opening.organization;data.url=opening.application_url??'';
  }
  const values=[data.title,data.company,data.url,data.applied_on,data.status,data.notes,data.follow_up_on,data.resume_id,data.opportunity_id];
  if(data.id){const result=await client.query(`UPDATE pondroot_candidate.candidate_application SET title=$1,company=$2,url=$3,applied_on=$4,status=$5,notes=$6,follow_up_on=$7,resume_id=$8,opportunity_id=$9,revision=revision+1,updated_at=now() WHERE id=$10 AND user_id=$11 AND revision=$12 RETURNING ${columns}`,[...values,data.id,user,data.revision]);return await finish(result.rowCount?200:409,result.rowCount?{application:result.rows[0]}:{error:'A newer version exists or the item is no longer available. Your entries are still here.'});}
  const count=await client.query('SELECT count(*)::int AS count FROM pondroot_candidate.candidate_application WHERE user_id=$1',[user]);if(count.rows[0].count>=100)return await finish(409,{error:'You can keep up to 100 tracked applications. Remove an older item first.'});
  const result=await client.query(`INSERT INTO pondroot_candidate.candidate_application(title,company,url,applied_on,status,notes,follow_up_on,resume_id,opportunity_id,id,user_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING ${columns}`,[...values,crypto.randomUUID(),user]);return await finish(201,{application:result.rows[0]});
 }catch{await client.query('ROLLBACK').catch(()=>{});return reply(503,{error:'Could not save your application. Your entries are still here.'});}
 finally{client.release();}
}
export const POST=(request:Request)=>mutate(request);
export const DELETE=(request:Request)=>mutate(request,true);
