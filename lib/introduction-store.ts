import 'server-only';
import {createHash,randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {Pool,type PoolClient} from 'pg';
import {z} from 'zod';
import {candidatePool} from './candidate-db';
import {employmentProfileSchema} from './employment-profile';
import {introductionFields,selectedIntroduction} from './introduction';

// Deliberately not configurable: this release cannot dispatch email or mint access.
export const realIntroductionDeliveryEnabled=false;
export const introductionsEnabled=()=>process.env.PONDROOT_INTRODUCTIONS_ENABLED==='true';
export const introCommand=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('prepare'),requestId:z.uuid(),opportunityId:z.uuid(),profileRevision:z.number().int().positive(),fields:z.array(z.enum(introductionFields)).min(1).max(4).refine(values=>new Set(values).size===values.length)}),
 z.strictObject({action:z.literal('approve'),id:z.uuid(),confirmed:z.literal(true)}),
 z.strictObject({action:z.enum(['cancel','revoke','check_queue','delete']),id:z.uuid()}),
 z.strictObject({action:z.literal('pause_all'),confirmed:z.literal(true)}),
]);
type TargetRow={opportunity_id:string;title:string;organization:string;recipient_id:string;recipient_name:string;recipient_role:string;recipient_email:string;fingerprint:string};
export type StoredIntroduction={id:string;opportunity_id:string;target:Record<string,string>;snapshot:Record<string,string|string[]>;profile_revision:number;state:string;created_at:string;approve_before:string;approved_at:string|null;expires_at:string;queue_state:string|null;queue_reason:string|null};
const safeColumns=`i.id,i.opportunity_id,i.target,i.snapshot,i.profile_revision,CASE WHEN i.expires_at<=now() OR (i.state='prepared' AND i.approve_before<=now()) THEN 'expired' ELSE i.state END AS state,i.created_at,i.approve_before,i.approved_at,i.expires_at,q.state AS queue_state,q.reason AS queue_reason`;
export class IntroductionError extends Error{constructor(public status:number,message:string){super(message);}}
const reject=(status:number,message:string):never=>{throw new IntroductionError(status,message);};
export const emailHash=(email:string)=>createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
let networkPool:Pool|undefined;
async function networkTarget(id:string){
 const url=process.env.NETWORK_INTRODUCTION_DATABASE_URL;if(!url)reject(503,'Introductions are not configured yet.');
 const client=await (networkPool??=new Pool({connectionString:url,max:2,connectionTimeoutMillis:3000,idleTimeoutMillis:10000})).connect();
 try{await client.query('BEGIN');await client.query("SET LOCAL statement_timeout='5s'");await client.query("SET LOCAL lock_timeout='3s'");await client.query("SET LOCAL idle_in_transaction_session_timeout='15s'");const result=await client.query<TargetRow>('SELECT * FROM pondroot_network.lock_introduction_target($1)',[id]);return {client,target:result.rows[0]??null};}
 catch(error){await client.query('ROLLBACK').catch(()=>{});client.release();throw error;}
}
async function rate(client:Pick<PoolClient,'query'>,subject:string,privacy=false){
 const result=await client.query(`INSERT INTO pondroot_candidate.introduction_limit(subject) VALUES($1)
 ON CONFLICT(subject) DO UPDATE SET minute_start=date_trunc('minute',now()),day_start=(now() AT TIME ZONE 'UTC')::date,
 minute_count=CASE WHEN introduction_limit.minute_start=date_trunc('minute',now()) THEN introduction_limit.minute_count+1 ELSE 1 END,
 day_count=CASE WHEN introduction_limit.day_start=(now() AT TIME ZONE 'UTC')::date THEN introduction_limit.day_count+1 ELSE 1 END
 WHERE (introduction_limit.minute_start<>date_trunc('minute',now()) OR introduction_limit.minute_count<$2)
 AND (introduction_limit.day_start<>(now() AT TIME ZONE 'UTC')::date OR introduction_limit.day_count<$3) RETURNING subject`,[subject,privacy?100:10,privacy?1000:100]);
 if(!result.rowCount)reject(429,'Please wait before trying again.');
}
async function profile(client:PoolClient,user:string){
 const result=await client.query('SELECT profile,revision FROM pondroot_candidate.employment_profile WHERE user_id=$1 FOR SHARE',[user]);
 const row=result.rows[0];if(!row)reject(409,'Save your private employment profile first.');
 const data=employmentProfileSchema.parse(row.profile);
 if(data.sharing!=='interested')reject(409,'Your introduction preference is paused or off. Review your profile first.');
 if(data.resumeId){const resume=await client.query('SELECT revision FROM pondroot_candidate.candidate_resume WHERE id=$1 AND user_id=$2 FOR SHARE',[data.resumeId,user]);if(resume.rows[0]?.revision!==data.resumeRevision)reject(409,'Your résumé changed. Review your profile first.');}
 return {data,revision:Number(row.revision)};
}
export async function listIntroductions(user:string){
 const result=await candidatePool().query<StoredIntroduction>(`SELECT ${safeColumns} FROM pondroot_candidate.introduction i LEFT JOIN pondroot_candidate.introduction_outbox q ON q.introduction_id=i.id WHERE i.user_id=$1 ORDER BY i.created_at DESC LIMIT 100`,[user]);return result.rows;
}
export async function changeIntroduction(user:string,input:z.infer<typeof introCommand>){
 // Rate query completes before a transaction connection is checked out. Three
 // concurrent requests must not each hold one pool slot while waiting for another.
 const privacy=['cancel','revoke','delete','pause_all'].includes(input.action);
 await rate(candidatePool(),(privacy?'privacy:':'candidate:')+user,privacy);
 const client=await candidatePool().connect();let network:Awaited<ReturnType<typeof networkTarget>>|undefined;
 try{
  await client.query('BEGIN');await client.query("SET LOCAL statement_timeout='10s'");await client.query("SET LOCAL idle_in_transaction_session_timeout='20s'");await client.query("SET LOCAL lock_timeout='3s'");await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[user]);
  if(input.action==='pause_all'){
   const changed=await client.query("UPDATE pondroot_candidate.employment_profile SET profile=jsonb_set(profile,'{sharing}','\"paused\"'::jsonb),revision=revision+1,updated_at=now() WHERE user_id=$1 AND profile->>'sharing' IS DISTINCT FROM 'paused' RETURNING revision",[user]);
   if(changed.rows[0])await client.query("INSERT INTO pondroot_candidate.employment_profile_event(id,user_id,profile_revision,event) VALUES($1,$2,$3,'paused')",[randomUUID(),user,changed.rows[0].revision]);
   await client.query("UPDATE pondroot_candidate.introduction SET state=CASE WHEN state='prepared' THEN 'cancelled' ELSE 'revoked' END WHERE user_id=$1 AND state IN ('prepared','approved')",[user]);
   await client.query("UPDATE pondroot_candidate.introduction_outbox q SET state='cancelled',reason='cancelled' FROM pondroot_candidate.introduction i WHERE q.introduction_id=i.id AND i.user_id=$1",[user]);
   await client.query('COMMIT');return {paused:true,deliveryEnabled:false};
  }
  if(input.action==='prepare'){
   const current=await profile(client,user);if(current.revision!==input.profileRevision)reject(409,'Your profile changed. Review the current copy.');
   if(input.fields.some(field=>!current.data.scope.includes(field)))reject(400,'Choose only fields allowed in your profile.');
   const snapshot=selectedIntroduction({name:current.data.name,summary:current.data.summary,skills:current.data.skills.map(skill=>skill.name),experience:current.data.experience},input.fields);
   network=await networkTarget(input.opportunityId);const target=network.target;if(!target)reject(409,'This opening or contact is no longer available.');
   const safeTarget={opportunityId:target.opportunity_id,title:target.title,organization:target.organization,recipientId:target.recipient_id,recipientName:target.recipient_name,recipientRole:target.recipient_role};
   const existing=await client.query('SELECT id,snapshot,target_fingerprint,profile_revision FROM pondroot_candidate.introduction WHERE user_id=$1 AND request_id=$2',[user,input.requestId]);
   if(existing.rows[0]){const row=existing.rows[0];if(row.target_fingerprint!==target.fingerprint||row.profile_revision!==current.revision||!isDeepStrictEqual(row.snapshot,snapshot))reject(409,'This request changed. Start a new review.');await network.client.query('SELECT 1');await client.query('COMMIT');return {id:row.id,deliveryEnabled:false};}
   const count=await client.query('SELECT count(*)::int AS count FROM pondroot_candidate.introduction WHERE user_id=$1',[user]);if(count.rows[0].count>=100)reject(409,'Please remove older introductions before adding more.');
   const id=randomUUID();await client.query(`INSERT INTO pondroot_candidate.introduction(id,user_id,request_id,opportunity_id,target,target_fingerprint,recipient_email_hash,snapshot,profile_revision) VALUES($1,$2,$3,$4,$5::jsonb,$6,$7,$8::jsonb,$9)`,[id,user,input.requestId,input.opportunityId,JSON.stringify(safeTarget),target.fingerprint,emailHash(target.recipient_email),JSON.stringify(snapshot),current.revision]);
   await network.client.query('SELECT 1');await client.query('COMMIT');return {id,deliveryEnabled:false};
  }
  const result=await client.query('SELECT * FROM pondroot_candidate.introduction WHERE id=$1 AND user_id=$2 FOR UPDATE',[input.id,user]);const record=result.rows[0];if(!record)reject(404,'Introduction not found.');
  if(input.action==='delete'){await client.query('DELETE FROM pondroot_candidate.introduction WHERE id=$1 AND user_id=$2',[input.id,user]);await client.query('COMMIT');return {id:input.id,deleted:true,deliveryEnabled:false};}
  if(input.action==='cancel'||input.action==='revoke'){
   if(['prepared','approved'].includes(record.state)){await client.query('UPDATE pondroot_candidate.introduction SET state=$1 WHERE id=$2 AND user_id=$3',[input.action==='cancel'?'cancelled':'revoked',input.id,user]);await client.query("UPDATE pondroot_candidate.introduction_outbox SET state='cancelled',reason='cancelled' WHERE introduction_id=$1",[input.id]);}
  }else{
   if(input.action==='approve'&&record.state==='approved'){await client.query('COMMIT');return {id:record.id,deliveryEnabled:false};}
   if(input.action==='approve'&&(record.state!=='prepared'||new Date(record.approve_before).getTime()<=Date.now()))reject(409,'This review expired or was stopped. Start a new review.');
   let current:Awaited<ReturnType<typeof profile>>|null=null;
   try{current=await profile(client,user);}catch(error){if(input.action!=='check_queue'||!(error instanceof IntroductionError))throw error;}
   network=await networkTarget(record.opportunity_id);
   const valid=current?.revision===record.profile_revision&&network.target?.fingerprint===record.target_fingerprint&&new Date(record.expires_at).getTime()>Date.now()&&['prepared','approved'].includes(record.state);
   if(input.action==='approve'){
    if(!valid)reject(409,'The profile, opening or contact changed. Start a new review.');
    await client.query("UPDATE pondroot_candidate.introduction SET state='approved',approved_at=now() WHERE id=$1 AND user_id=$2",[input.id,user]);
    await client.query("INSERT INTO pondroot_candidate.introduction_outbox(introduction_id) VALUES($1) ON CONFLICT DO NOTHING",[input.id]);
   }else{
    // Safe retry: a blocked queue item is never revived. No network side effect.
    await client.query(`UPDATE pondroot_candidate.introduction_outbox SET state=CASE WHEN state='held' AND $2 THEN 'held' WHEN state='held' THEN 'blocked' ELSE state END,
     reason=CASE WHEN state='held' AND $2 THEN 'delivery_disabled' WHEN state='held' THEN 'approval_invalid' ELSE reason END,checks=checks+1,checked_at=now() WHERE introduction_id=$1`,[input.id,valid]);
   }
  }
  if(network)await network.client.query('SELECT 1');
  await client.query('COMMIT');return {id:input.id,deliveryEnabled:false};
 }catch(error){await client.query('ROLLBACK').catch(()=>{});throw error;}finally{if(network){await network.client.query('ROLLBACK').catch(()=>{});network.client.release();}client.release();}
}

// Token is accepted in POST body only, never in URL/log/referrer. A token alone
// is insufficient: verified managed identity must match the approved recipient.
// This release has no token issuer. Use synthetic token fixtures for checks only.
export async function readEmployerIntroduction(token:string,verifiedEmail:string){
 await rate(candidatePool(),'recipient:'+emailHash(verifiedEmail));
 const digest=createHash('sha256').update(token).digest('hex');const client=await candidatePool().connect();let network:Awaited<ReturnType<typeof networkTarget>>|undefined;
 try{
  await client.query('BEGIN');await client.query("SET LOCAL statement_timeout='10s'");await client.query("SET LOCAL idle_in_transaction_session_timeout='20s'");await client.query("SET LOCAL lock_timeout='3s'");
  const lookup=await client.query('SELECT user_id FROM pondroot_candidate.introduction WHERE access_hash=$1',[digest]);const user=lookup.rows[0]?.user_id;if(!user)reject(404,'This introduction is unavailable.');
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[user]);
  const result=await client.query("SELECT * FROM pondroot_candidate.introduction WHERE access_hash=$1 AND recipient_email_hash=$2 AND state='approved' AND access_expires_at>now() AND expires_at>now() FOR SHARE",[digest,emailHash(verifiedEmail)]);const record=result.rows[0];if(!record)reject(404,'This introduction is unavailable.');
  const current=await profile(client,user);if(current.revision!==record.profile_revision)reject(404,'This introduction is unavailable.');
  network=await networkTarget(record.opportunity_id);if(network.target?.fingerprint!==record.target_fingerprint)reject(404,'This introduction is unavailable.');
  await network.client.query('SELECT 1');await client.query('COMMIT');return {target:record.target,snapshot:record.snapshot,expiresAt:record.access_expires_at};
 }catch(error){await client.query('ROLLBACK').catch(()=>{});throw error;}finally{if(network){await network.client.query('ROLLBACK').catch(()=>{});network.client.release();}client.release();}
}
