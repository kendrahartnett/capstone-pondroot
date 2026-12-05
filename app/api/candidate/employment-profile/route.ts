import {candidateSession} from '../../../../lib/candidate-session';
import {candidatePool} from '../../../../lib/candidate-db';
import {readBodyWithLimit} from '../../../../lib/http-body';
import {emptyEmploymentProfile,employmentProfileSchema,profileSaveSchema,privacyActionSchema} from '../../../../lib/employment-profile';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(status:number,data:object)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const profilesEnabled=()=>process.env.PONDROOT_EMPLOYMENT_PROFILE_ENABLED==='true';
export async function GET(request:Request){
 if(!profilesEnabled())return reply(503,{error:'Employment profiles are not active yet.'});
 const session=await candidateSession(request.headers);if(!session?.user)return reply(401,{error:'Sign in with a verified account.'});
 try{const result=await candidatePool().query('SELECT profile,revision,updated_at FROM pondroot_candidate.employment_profile WHERE user_id=$1',[session.user.id]);const row=result.rows[0];return reply(200,{profile:row?employmentProfileSchema.parse(row.profile):emptyEmploymentProfile(),revision:row?.revision??0,updated_at:row?.updated_at??null,deliveryEnabled:false});}
 catch{return reply(503,{error:'Your employment profile is temporarily unavailable.'});}
}
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{error:'Request not allowed.'});
 if(!profilesEnabled())return reply(503,{error:'Employment profiles are not active yet.'});
 const session=await candidateSession(request.headers);if(!session?.user)return reply(401,{error:'Sign in with a verified account.'});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'Use JSON.'});
 const raw=await readBodyWithLimit(request,24000);if(!raw.ok)return reply(413,{error:'Too much information.'});
 let parsed;try{parsed=profileSaveSchema.or(privacyActionSchema).safeParse(JSON.parse(new TextDecoder().decode(raw.bytes)));}catch{return reply(400,{error:'Check your profile.'});}
 if(!parsed.success)return reply(400,{error:'Check your profile.'});
 const data=parsed.data,user=session.user.id;
 let client;try{client=await candidatePool().connect();}catch{return reply(503,{error:'Could not save. Your entries are still here.'});}
 try{
  await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[user]);
  const rate=await client.query(`INSERT INTO pondroot_candidate.employment_profile_limit(user_id,window_start,count) VALUES($1,date_trunc('minute',now()),1)
   ON CONFLICT(user_id) DO UPDATE SET window_start=date_trunc('minute',now()),count=CASE WHEN employment_profile_limit.window_start=date_trunc('minute',now()) THEN employment_profile_limit.count+1 ELSE 1 END
   WHERE employment_profile_limit.window_start<>date_trunc('minute',now()) OR employment_profile_limit.count<20 RETURNING user_id`,[user]);
  const finish=async(status:number,data:object)=>{await client.query('COMMIT');return reply(status,data);};
  if(!rate.rowCount)return await finish(429,{error:'Please wait a moment before saving again.'});
  if('action' in data){
   // Revocation never depends on a stale résumé/profile version. The same owner
   // lock makes an older concurrent save conflict instead of restoring consent.
   const updated=await client.query("UPDATE pondroot_candidate.employment_profile SET profile=jsonb_set(profile,'{sharing}',to_jsonb($1::text)),revision=revision+1,updated_at=now() WHERE user_id=$2 RETURNING revision",[data.sharing,user]);
   if(!updated.rowCount)return await finish(404,{error:'Save a private profile first.'});
   await client.query('INSERT INTO pondroot_candidate.employment_profile_event(id,user_id,profile_revision,event) VALUES($1,$2,$3,$4)',[crypto.randomUUID(),user,updated.rows[0].revision,data.sharing]);
   return await finish(200,{revision:updated.rows[0].revision,deliveryEnabled:false});
  }
  const {profile,revision}=data;
  if(profile.resumeId){const owned=await client.query('SELECT revision FROM pondroot_candidate.candidate_resume WHERE id=$1 AND user_id=$2 FOR SHARE',[profile.resumeId,user]);if(!owned.rowCount)return await finish(400,{error:'Choose one of your own saved résumés.'});if(owned.rows[0].revision!==profile.resumeRevision)return await finish(409,{error:'Your résumé changed. Review it and select its current version.'});}
  const saved=await client.query(`INSERT INTO pondroot_candidate.employment_profile(user_id,profile,revision) SELECT $1,$2::jsonb,1 WHERE $3::integer=0
   ON CONFLICT(user_id) DO NOTHING RETURNING revision`,[user,JSON.stringify(profile),revision]);
  const updated=revision===0?saved:await client.query('UPDATE pondroot_candidate.employment_profile SET profile=$1::jsonb,revision=revision+1,updated_at=now() WHERE user_id=$2 AND revision=$3 RETURNING revision',[JSON.stringify(profile),user,revision]);
  if(!updated.rowCount)return await finish(409,{error:'A newer profile exists. Reload before saving. Your entries are still here.'});
  await client.query('INSERT INTO pondroot_candidate.employment_profile_event(id,user_id,profile_revision,event) VALUES($1,$2,$3,$4)',[crypto.randomUUID(),user,updated.rows[0].revision,profile.sharing]);
  return await finish(200,{revision:updated.rows[0].revision,deliveryEnabled:false});
 }catch{await client.query('ROLLBACK').catch(()=>{});return reply(503,{error:'Could not save. Your entries are still here.'});}finally{client.release();}
}
